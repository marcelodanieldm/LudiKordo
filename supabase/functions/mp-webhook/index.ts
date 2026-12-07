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
 * Si una devolución llega antes de que el cobro quede anotado, no se pierde: el
 * aviso del cobro vuelve a mirar el estado del pago antes de dar acceso.
 * Se publica sin verificación de JWT (supabase/config.toml): la firma x-signature la reemplaza.
 */
import { amountForCycle, MP_CHARGEBACK_TOPICS, mpReversal, mpRestored, parseMpReference, verifyMpSignature, type Currency } from '../_shared/billing.ts';
import { admin, cancelPreapproval, env, json, loadPromo, mp, recordPayment, restorePayment, reversePayment } from '../_shared/server.ts';

type Db = ReturnType<typeof admin>;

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
    const payment = (ap.payment ?? {}) as { id?: number | string; status?: string; status_detail?: string };
    const preId = String(ap.preapproval_id);
    if (payment.status !== 'approved') {
      // Un cobro que ya se devolvió antes de llegar acá no da acceso; la suscripción se cancela.
      if (mpReversal(String(payment.status ?? ''), String(payment.status_detail ?? ''))) {
        await cancelSubscription(db, preId);
      }
      return json({ ok: true, status: payment.status ?? null });
    }
    const { data: sub, error: e0 } = await db
      .from('web_subscriptions')
      .select('*')
      .eq('channel', 'mercadopago')
      .eq('external_id', preId)
      .maybeSingle();
    if (e0) throw e0;
    if (!sub) return json({ error: 'unknown_subscription' }, 404);

    const pre = await mp(`/preapproval/${preId}`);
    const ref = parseMpReference(String(pre.external_reference ?? ''));
    if (!ref || ref.userId !== sub.user_id) return json({ error: 'reference' }, 409);
    const paymentId = String(payment.id);
    let cycles = sub.cycles_paid as number;
    let until: Date | null = null;
    let duplicate = sub.last_payment_id === paymentId;

    if (!duplicate) {
      // Si el cobro ya estaba anotado (un intento anterior se cortó), recordPayment solo
      // vuelve a sincronizar el acceso.
      ({ until } = await recordPayment(db, {
        app: ref.app,
        plan: ref.plan,
        userId: ref.userId,
        paidAt: new Date(),
        channel: 'mercadopago',
        paymentId,
        subscriptionId: sub.id,
        amount: Number((ap as { transaction_amount?: number }).transaction_amount ?? NaN) || null,
        currency: sub.currency,
      }));
      // La suscripción se actualiza una sola vez por cobro, aunque lleguen dos avisos
      // a la vez: solo el que suma el ciclo canjea la promo.
      const { data: claimed, error } = await db
        .from('web_subscriptions')
        .update({
          status: sub.status === 'cancelled' ? 'cancelled' : 'authorized',
          cycles_paid: cycles + 1,
          last_payment_id: paymentId,
          access_until: until?.toISOString() ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sub.id)
        .eq('cycles_paid', cycles)
        .select('id');
      if (error) throw error;
      duplicate = !claimed || claimed.length === 0;
      if (!duplicate) {
        cycles += 1;
        if (sub.promo_code && cycles === 1) {
          const { error: e3 } = await db.rpc('redeem_promo', { p_code: sub.promo_code });
          // No se reintenta: el ciclo ya está contado y otro intento no volvería a canjear.
          if (e3) console.error(`No se pudo contar el canje de ${sub.promo_code}:`, e3.message);
        }
      }
      // Si el cobro se devolvió mientras se anotaba, la devolución pudo no encontrarlo: se revisa acá.
      const live = await mp(`/v1/payments/${paymentId}`);
      const kind = mpReversal(String(live.status ?? ''), String(live.status_detail ?? ''));
      if (kind) ({ until } = await reversePayment(db, { channel: 'mercadopago', paymentId, kind, now: new Date() }));
    }

    // El monto de la próxima cuota (fin de la promo). Se repite sin daño en un aviso
    // repetido, así un PUT que falló se completa en el reintento.
    if (sub.promo_code && !(await isCancelled(db, sub.id))) {
      const { data: fresh } = await db.from('web_subscriptions').select('cycles_paid').eq('id', sub.id).maybeSingle();
      const promo = await loadPromo(db, sub.promo_code);
      const next = amountForCycle(Number(sub.list_amount), sub.currency as Currency, Number(fresh?.cycles_paid ?? cycles), promo);
      const current = Number((pre.auto_recurring as { transaction_amount?: number } | undefined)?.transaction_amount);
      if (next !== current && pre.status !== 'cancelled') {
        await mp(`/preapproval/${preId}`, { method: 'PUT', body: JSON.stringify({ auto_recurring: { transaction_amount: next } }) });
      }
    }
    return json({ ok: true, duplicate, until: until?.toISOString() ?? null });
  }

  if (type === 'payment') {
    // Un cobro de la suscripción que después se reembolsó o tuvo contracargo.
    const payment = await mp(`/v1/payments/${dataId}`);
    return json({ ok: true, ...(await settle(db, payment, String(payment.id ?? dataId))) });
  }

  if (type && MP_CHARGEBACK_TOPICS.includes(type)) {
    // Aviso propio de contracargos: trae el id del contracargo, no el del pago.
    const cb = await mp(`/v1/chargebacks/${dataId}`);
    const ids = Array.isArray(cb.payments) ? (cb.payments as unknown[]).map((p) => String(typeof p === 'object' && p !== null ? (p as { id?: unknown }).id : p)) : [];
    const results = [];
    for (const id of ids) results.push(await settle(db, await mp(`/v1/payments/${id}`), id));
    return json({ ok: true, payments: ids.length, results });
  }

  return json({ ignored: type ?? null });
});

/** Aplica el estado actual de un pago de Mercado Pago al registro: lo deshace, lo restituye o no hace nada. */
async function settle(db: Db, payment: Record<string, unknown>, paymentId: string) {
  const status = String(payment.status ?? '');
  const detail = String(payment.status_detail ?? '');
  const kind = mpReversal(status, detail);
  if (!kind) {
    const restored = mpRestored(status, detail) ? await restorePayment(db, { channel: 'mercadopago', paymentId, now: new Date() }) : false;
    return { paymentId, status, restored };
  }
  // Si el cobro todavía no está anotado, no hay nada que deshacer: el aviso del cobro
  // vuelve a mirar el estado del pago antes de dar acceso.
  const result = await reversePayment(db, { channel: 'mercadopago', paymentId, kind, now: new Date() });
  return { paymentId, status, found: result.found, until: result.until?.toISOString() ?? null };
}

async function isCancelled(db: Db, id: string): Promise<boolean> {
  const { data, error } = await db.from('web_subscriptions').select('status').eq('id', id).maybeSingle();
  if (error) throw error;
  return data?.status === 'cancelled';
}

/** Marca cancelada la suscripción de un preapproval y la cancela en Mercado Pago. */
async function cancelSubscription(db: Db, preId: string): Promise<void> {
  const { error } = await db
    .from('web_subscriptions')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('channel', 'mercadopago')
    .eq('external_id', preId);
  if (error) throw error;
  await cancelPreapproval(preId);
}
