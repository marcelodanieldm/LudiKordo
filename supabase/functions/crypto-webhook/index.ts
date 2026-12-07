/**
 * POST /crypto-webhook — avisos (IPN) de NOWPayments. Cuando un pago queda
 * «finished», da Premium por 6 o 12 meses (prepago) sumados a lo que quede.
 * Si después se devuelve («refunded»), esos meses dejan de contar; un «finished»
 * que llegue tarde, después de la devolución, no vuelve a dar acceso.
 * Se publica sin verificación de JWT: la firma x-nowpayments-sig la reemplaza.
 */
import { cryptoPaid, cryptoReversal, parseCryptoOrderId, verifyNowPayments } from '../_shared/billing.ts';
import { admin, env, json, recordPayment, reversePayment } from '../_shared/server.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const raw = await req.text();
  const ok = await verifyNowPayments(raw, req.headers.get('x-nowpayments-sig'), env('NOWPAYMENTS_IPN_SECRET'));
  if (!ok) return json({ error: 'signature' }, 401);
  const body = JSON.parse(raw);
  const orderId = String(body.order_id ?? '');
  const order = parseCryptoOrderId(orderId);
  if (!order) return json({ error: 'order' }, 400);

  const db = admin();
  const { data: sub } = await db.from('web_subscriptions').select('*').eq('channel', 'crypto').eq('external_id', orderId).maybeSingle();
  if (!sub || sub.user_id !== order.userId) return json({ error: 'unknown_order' }, 404);

  const status = String(body.payment_status ?? '');
  const paymentId = String(body.payment_id ?? orderId);
  const now = new Date();
  const reversal = cryptoReversal(status);
  if (reversal) {
    const result = await reversePayment(db, { channel: 'crypto', paymentId, kind: reversal, now });
    if (!result.found) {
      // La devolución llegó antes que el «finished» (o el pago es anterior al registro):
      // el pedido queda devuelto y un «finished» tardío ya no da acceso.
      const { error } = await db.from('web_subscriptions').update({ status: reversal, updated_at: now.toISOString() }).eq('id', sub.id);
      if (error) throw error;
    }
    return json({ ok: true, ...result, until: result.until?.toISOString() ?? null });
  }
  if (sub.status === 'refunded') return json({ ok: true, ignored: 'refunded' });
  if (!cryptoPaid(status)) {
    if (sub.status !== 'paid') {
      const { error } = await db.from('web_subscriptions').update({ status, updated_at: now.toISOString() }).eq('id', sub.id);
      if (error) throw error;
    }
    return json({ ok: true, status });
  }
  // NOWPayments reintenta los avisos: un pedido se paga una sola vez.
  if (sub.status === 'paid') return json({ ok: true, duplicate: true });

  const { until } = await recordPayment(db, {
    app: order.app,
    plan: order.plan,
    userId: order.userId,
    paidAt: now,
    channel: 'crypto',
    paymentId,
    subscriptionId: sub.id,
    amount: Number(body.price_amount ?? NaN) || null,
    currency: sub.currency,
  });
  // Solo el aviso que pasa el pedido a «paid» sigue (dos avisos juntos canjean la promo una vez).
  const { data: claimed, error } = await db
    .from('web_subscriptions')
    .update({
      status: 'paid',
      cycles_paid: 1,
      last_payment_id: paymentId,
      access_until: until?.toISOString() ?? null,
      updated_at: now.toISOString(),
    })
    .eq('id', sub.id)
    .not('status', 'in', '(paid,refunded)')
    .select('id');
  if (error) throw error;
  if (!claimed || claimed.length === 0) {
    // Otro aviso ganó. Si fue una devolución que llegó mientras se anotaba el cobro,
    // no lo encontró: se deshace acá.
    const { data: now2, error: e2 } = await db.from('web_subscriptions').select('status').eq('id', sub.id).maybeSingle();
    if (e2) throw e2;
    if (now2?.status === 'refunded') {
      const result = await reversePayment(db, { channel: 'crypto', paymentId, kind: 'refunded', now: new Date() });
      return json({ ok: true, reversed: true, until: result.until?.toISOString() ?? null });
    }
    return json({ ok: true, duplicate: true, until: until?.toISOString() ?? null });
  }
  if (sub.promo_code) {
    const { error: e3 } = await db.rpc('redeem_promo', { p_code: sub.promo_code });
    if (e3) console.error(`No se pudo contar el canje de ${sub.promo_code}:`, e3.message);
  }
  return json({ ok: true, until: until?.toISOString() ?? null });
});
