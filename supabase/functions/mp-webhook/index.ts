/**
 * POST /mp-webhook — notificaciones de Mercado Pago Suscripciones.
 * - subscription_preapproval: cambió el estado de la suscripción (autorizada, pausada, cancelada).
 * - subscription_authorized_payment: hubo un cobro. Si salió aprobado, extiende el acceso
 *   y, cuando se terminan los ciclos de la promo, vuelve el monto al precio de lista.
 * - payment: cambió un pago. Si se reembolsó o tuvo un contracargo, deja de contar
 *   (el acceso se recalcula sin ese período) y la suscripción se cancela; si un
 *   contracargo se ganó y el pago vuelve a «approved», se restituye.
 * - chargebacks (o topic_chargebacks_wh): aviso propio de contracargos; se deshacen
 *   sus pagos, o se restituyen si el contracargo se ganó («reimbursed»).
 * Una devolución de un cobro reciente que todavía no está anotado responde 503,
 * así Mercado Pago la reintenta después de que llegue el aviso del cobro.
 * Se publica sin verificación de JWT (supabase/config.toml): la firma x-signature la reemplaza.
 */
import { amountForCycle, MP_CHARGEBACK_TOPICS, mpReversal, mpRestored, parseMpReference, retryUnknownReversal, verifyMpSignature, type Currency } from '../_shared/billing.ts';
import { admin, env, json, loadPromo, mp, recordPayment, restorePayment, reversePayment } from '../_shared/server.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const url = new URL(req.url);
  const raw = await req.text();
  const body = JSON.parse(raw || '{}');
  const dataId = url.searchParams.get('data.id') ?? (body?.data?.id ? String(body.data.id) : null);
  const ok = await verifyMpSignature({
    header: req.headers.get('x-signature'),
    requestId: req.headers.get('x-request-id'),
    dataId,
    secret: env('MP_WEBHOOK_SECRET'),
  });
  if (!ok) return json({ error: 'signature' }, 401);
  const type = url.searchParams.get('type') ?? body.type;
  if (!dataId) return json({ ignored: true });

  const db = admin();

  if (type === 'subscription_preapproval') {
    const pre = await mp(`/preapproval/${dataId}`);
    const { error } = await db
      .from('web_subscriptions')
      .update({ status: String(pre.status), updated_at: new Date().toISOString() })
      .eq('channel', 'mercadopago')
      .eq('external_id', String(pre.id));
    if (error) throw error;
    // Al cancelar no se quita nada: el acceso ya pagado dura hasta su fecha.
    return json({ ok: true });
  }

  if (type === 'subscription_authorized_payment') {
    const ap = await mp(`/authorized_payments/${dataId}`);
    const payment = (ap.payment ?? {}) as { id?: number | string; status?: string };
    if (payment.status !== 'approved') return json({ ok: true, status: payment.status ?? null });
    const preId = String(ap.preapproval_id);
    const { data: sub } = await db
      .from('web_subscriptions')
      .select('*')
      .eq('channel', 'mercadopago')
      .eq('external_id', preId)
      .maybeSingle();
    if (!sub) return json({ error: 'unknown_subscription' }, 404);
    // Mercado Pago puede reenviar la misma notificación: un pago se cuenta una sola vez.
    if (sub.last_payment_id === String(payment.id)) return json({ ok: true, duplicate: true });

    const pre = await mp(`/preapproval/${preId}`);
    const ref = parseMpReference(String(pre.external_reference ?? ''));
    if (!ref || ref.userId !== sub.user_id) return json({ error: 'reference' }, 409);

    // Si el cobro ya estaba anotado (un intento anterior se cortó), recordPayment solo
    // vuelve a sincronizar el acceso.
    const paymentId = String(payment.id);
    const { until } = await recordPayment(db, {
      app: ref.app,
      plan: ref.plan,
      userId: ref.userId,
      paidAt: new Date(),
      channel: 'mercadopago',
      paymentId,
      subscriptionId: sub.id,
      amount: Number((ap as { transaction_amount?: number }).transaction_amount ?? NaN) || null,
      currency: sub.currency,
    });
    // La suscripción se actualiza una sola vez por cobro, aunque lleguen dos avisos
    // a la vez: solo el que cambia last_payment_id sigue (ciclos, promo, monto).
    const cycles = sub.cycles_paid + 1;
    const { data: claimed, error } = await db
      .from('web_subscriptions')
      .update({
        status: 'authorized',
        cycles_paid: cycles,
        last_payment_id: paymentId,
        access_until: until?.toISOString() ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sub.id)
      .eq('cycles_paid', sub.cycles_paid)
      .select('id');
    if (error) throw error;
    if (!claimed || claimed.length === 0) return json({ ok: true, duplicate: true, until: until?.toISOString() ?? null });

    if (sub.promo_code) {
      if (cycles === 1) await db.rpc('redeem_promo', { p_code: sub.promo_code });
      const promo = await loadPromo(db, sub.promo_code);
      const next = amountForCycle(Number(sub.list_amount), sub.currency as Currency, cycles, promo);
      const current = Number((pre.auto_recurring as { transaction_amount?: number } | undefined)?.transaction_amount);
      if (next !== current) {
        await mp(`/preapproval/${preId}`, { method: 'PUT', body: JSON.stringify({ auto_recurring: { transaction_amount: next } }) });
      }
    }
    return json({ ok: true, until: until?.toISOString() ?? null });
  }

  if (type === 'payment') {
    // Un cobro de la suscripción que después se reembolsó o tuvo contracargo.
    const payment = await mp(`/v1/payments/${dataId}`);
    const result = await settle(db, payment, String(payment.id ?? dataId));
    return result.retry ? json({ error: 'payment_not_recorded_yet' }, 503) : json({ ok: true, ...result });
  }

  if (type && MP_CHARGEBACK_TOPICS.includes(type)) {
    // Aviso propio de contracargos: trae el id del contracargo, no el del pago.
    const cb = await mp(`/v1/chargebacks/${dataId}`);
    const ids = Array.isArray(cb.payments) ? (cb.payments as unknown[]).map((p) => String(typeof p === 'object' && p !== null ? (p as { id?: unknown }).id : p)) : [];
    const results = [];
    for (const id of ids) results.push(await settle(db, await mp(`/v1/payments/${id}`), id));
    if (results.some((r) => r.retry)) return json({ error: 'payment_not_recorded_yet' }, 503);
    return json({ ok: true, payments: ids.length, results });
  }

  return json({ ignored: type ?? null });
});

/** Aplica el estado actual de un pago de Mercado Pago al registro: lo deshace, lo restituye o no hace nada. */
async function settle(db: ReturnType<typeof admin>, payment: Record<string, unknown>, paymentId: string) {
  const status = String(payment.status ?? '');
  const detail = String(payment.status_detail ?? '');
  const kind = mpReversal(status, detail);
  if (!kind) {
    const restored = mpRestored(status, detail) ? await restorePayment(db, { channel: 'mercadopago', paymentId, now: new Date() }) : false;
    return { paymentId, status, restored, retry: false };
  }
  const now = new Date();
  const result = await reversePayment(db, { channel: 'mercadopago', paymentId, kind, now });
  const created = payment.date_created ? new Date(String(payment.date_created)) : null;
  const retry = !result.found && retryUnknownReversal(created, now);
  return { paymentId, status, found: result.found, retry, until: result.until?.toISOString() ?? null };
}
