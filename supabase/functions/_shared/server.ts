/**
 * Ayudas de servidor para las funciones de Supabase (Deno). La lógica de negocio
 * está en billing.ts, que es pura y tiene pruebas; acá solo hay red y entorno.
 * Este archivo queda fuera del chequeo de tipos del repo (usa Deno).
 */
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { accessFromPayments, ENTITLEMENT_ID, premiumSync, type App, type LedgerPayment, type PaymentStatus, type Plan } from './billing.ts';

export function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Falta la variable ${name}`);
  return v;
}

const ALLOWED_ORIGIN = Deno.env.get('SITE_ORIGIN') ?? '*';

export const cors = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** Cliente con la clave de servicio: salta las reglas de RLS, solo para el servidor. */
export function admin(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
}

/** Usuario que llama, a partir de su token de sesión. */
export async function caller(req: Request): Promise<{ id: string; email: string } | null> {
  const auth = req.headers.get('Authorization');
  if (!auth) return null;
  const client = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data } = await client.auth.getUser();
  return data.user?.email ? { id: data.user.id, email: data.user.email } : null;
}

/** Clave secreta de RevenueCat de cada app (cada app es un proyecto o una app distinta). */
function revenueCatKey(app: App): string {
  return env(`REVENUECAT_SECRET_${app.toUpperCase()}`);
}

/** Da Premium en RevenueCat hasta `until`. La app lo ve en su próxima consulta. */
export async function grantPremium(app: App, userId: string, until: Date): Promise<void> {
  const url = `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}/entitlements/${ENTITLEMENT_ID}/promotional`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${revenueCatKey(app)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ end_time_ms: until.getTime() }),
  });
  if (!res.ok) throw new Error(`RevenueCat ${res.status}: ${await res.text()}`);
}

/** Quita todos los permisos promocionales de Premium en RevenueCat (para acortar o cortar el acceso). */
export async function revokePremium(app: App, userId: string): Promise<void> {
  const url = `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}/entitlements/${ENTITLEMENT_ID}/revoke_promotionals`;
  const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${revenueCatKey(app)}`, 'Content-Type': 'application/json' } });
  if (!res.ok) throw new Error(`RevenueCat ${res.status}: ${await res.text()}`);
}

/**
 * Recalcula el acceso de una persona en una app desde el registro de cobros
 * (`accessFromPayments`), lo guarda en `premium_access` y deja RevenueCat igual.
 * Es idempotente: se puede llamar de nuevo después de un error o de un aviso
 * repetido, y dos llamadas juntas terminan en el mismo resultado.
 */
export async function syncAccess(db: SupabaseClient, app: App, userId: string, now: Date): Promise<Date | null> {
  const [{ data: rows, error: e1 }, { data: access, error: e2 }] = await Promise.all([
    db.from('web_payments').select('paid_at, plan, status').eq('user_id', userId).eq('app', app),
    db.from('premium_access').select('access_until, legacy_until').eq('user_id', userId).eq('app', app).maybeSingle(),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const payments: LedgerPayment[] = (rows ?? []).map((r) => ({ paidAt: new Date(r.paid_at), plan: r.plan as Plan, status: r.status as PaymentStatus }));
  const legacy = access?.legacy_until ? new Date(access.legacy_until) : null;
  const next = accessFromPayments(payments, legacy);
  const previous = access?.access_until ? new Date(access.access_until) : null;
  const action = premiumSync(previous, next, now);
  if (action.revoke) await revokePremium(app, userId);
  if (action.grantUntil) await grantPremium(app, userId, action.grantUntil);
  // Se guarda al final: si RevenueCat falla, el reintento vuelve a ver la diferencia.
  const { error } = await db
    .from('premium_access')
    .upsert({ user_id: userId, app, access_until: (next ?? now).toISOString(), legacy_until: legacy?.toISOString() ?? null, updated_at: now.toISOString() });
  if (error) throw error;
  return next;
}

/**
 * Registra un cobro aprobado en `web_payments` (una sola vez por pago, aunque el
 * aviso llegue repetido) y sincroniza el acceso. `duplicate` indica que el cobro
 * ya estaba anotado: la suscripción no se vuelve a actualizar, pero el acceso se
 * sincroniza igual por si el intento anterior se cortó a mitad de camino.
 */
export async function recordPayment(
  db: SupabaseClient,
  a: { app: App; plan: Plan; userId: string; paidAt: Date; channel: 'mercadopago' | 'crypto'; paymentId: string; subscriptionId: string; amount: number | null; currency: string },
): Promise<{ until: Date | null; duplicate: boolean }> {
  const { data: inserted, error } = await db
    .from('web_payments')
    .upsert(
      {
        channel: a.channel,
        payment_id: a.paymentId,
        subscription_id: a.subscriptionId,
        user_id: a.userId,
        app: a.app,
        plan: a.plan,
        amount: a.amount,
        currency: a.currency,
        paid_at: a.paidAt.toISOString(),
      },
      { onConflict: 'channel,payment_id', ignoreDuplicates: true },
    )
    .select('payment_id');
  if (error) throw error;
  const until = await syncAccess(db, a.app, a.userId, new Date());
  return { until, duplicate: !inserted || inserted.length === 0 };
}

/** Busca un cobro del registro. */
async function ledgerRow(db: SupabaseClient, channel: string, paymentId: string) {
  const { data, error } = await db.from('web_payments').select('*').eq('channel', channel).eq('payment_id', paymentId).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Deshace un cobro devuelto (reembolso o contracargo): lo marca en
 * `web_payments` y sincroniza el acceso (deja de contar ese período). En Mercado
 * Pago además cancela la suscripción, para que no se vuelva a cobrar. Se puede
 * repetir sin efecto: si ya estaba marcado, solo vuelve a sincronizar.
 */
export async function reversePayment(
  db: SupabaseClient,
  a: { channel: 'mercadopago' | 'crypto'; paymentId: string; kind: 'refunded' | 'charged_back'; now: Date },
): Promise<{ found: boolean; until: Date | null }> {
  const pay = await ledgerRow(db, a.channel, a.paymentId);
  // Un cobro anterior al registro (o desconocido) no se puede deshacer solo: se resuelve a mano.
  if (!pay) return { found: false, until: null };
  if (pay.status === 'approved') {
    const { error } = await db
      .from('web_payments')
      .update({ status: a.kind, reversed_at: a.now.toISOString() })
      .eq('channel', a.channel)
      .eq('payment_id', a.paymentId)
      .eq('status', 'approved');
    if (error) throw error;
  }
  const until = await syncAccess(db, pay.app as App, pay.user_id, a.now);
  if (pay.subscription_id) {
    const { data: sub, error } = await db.from('web_subscriptions').select('id, external_id').eq('id', pay.subscription_id).maybeSingle();
    if (error) throw error;
    if (sub) {
      // Primero la base: si Mercado Pago falla, el reintento la encuentra ya al día.
      const status = a.channel === 'mercadopago' ? 'cancelled' : a.kind;
      const { error: e2 } = await db
        .from('web_subscriptions')
        .update({ status, access_until: (until ?? a.now).toISOString(), updated_at: a.now.toISOString() })
        .eq('id', sub.id);
      if (e2) throw e2;
      if (a.channel === 'mercadopago') await cancelPreapproval(String(sub.external_id));
    }
  }
  return { found: true, until };
}

/**
 * Cancela una suscripción de Mercado Pago para que no vuelva a cobrar. Mira el
 * estado antes: si ya está cancelada o terminada no hace nada, y un 4xx de
 * Mercado Pago (no se puede cancelar) no se reintenta para siempre.
 */
export async function cancelPreapproval(id: string): Promise<void> {
  try {
    const pre = await mp(`/preapproval/${id}`);
    if (pre.status === 'cancelled' || pre.status === 'finished') return;
    await mp(`/preapproval/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) });
  } catch (e) {
    if (e instanceof MpError && e.status >= 400 && e.status < 500) {
      console.error(`No se pudo cancelar la suscripción ${id} en Mercado Pago:`, e.message);
      return;
    }
    throw e;
  }
}

/**
 * Un cobro con contracargo que el comercio ganó (Mercado Pago lo vuelve a dar por
 * aprobado): vuelve a contar y se restituye el acceso.
 */
export async function restorePayment(db: SupabaseClient, a: { channel: 'mercadopago' | 'crypto'; paymentId: string; now: Date }): Promise<boolean> {
  const pay = await ledgerRow(db, a.channel, a.paymentId);
  if (!pay || pay.status !== 'charged_back') return false;
  const { error } = await db.from('web_payments').update({ status: 'approved', reversed_at: null }).eq('channel', a.channel).eq('payment_id', a.paymentId);
  if (error) throw error;
  const until = await syncAccess(db, pay.app as App, pay.user_id, a.now);
  if (pay.subscription_id) {
    // La suscripción sigue cancelada (no vuelve a cobrar), pero muestra el acceso restituido.
    const { error: e2 } = await db
      .from('web_subscriptions')
      .update({ access_until: (until ?? a.now).toISOString(), updated_at: a.now.toISOString() })
      .eq('id', pay.subscription_id);
    if (e2) throw e2;
  }
  return true;
}

export async function loadPromo(db: SupabaseClient, code: string) {
  const { data } = await db.from('promos').select('*').eq('code', code).maybeSingle();
  if (!data) return null;
  return {
    code: data.code as string,
    percent: data.percent as number,
    cycles: data.cycles as number,
    plans: data.plans,
    channels: data.channels,
    apps: data.apps,
    startsAt: data.starts_at as string | null,
    endsAt: data.ends_at as string | null,
    active: data.active as boolean,
    maxRedemptions: data.max_redemptions as number | null,
    redemptions: data.redemptions as number,
  };
}

export async function listPrice(db: SupabaseClient, app: App, plan: Plan, channel: string, currency: string): Promise<number | null> {
  const { data } = await db
    .from('prices')
    .select('amount')
    .eq('app', app)
    .eq('plan', plan)
    .eq('channel', channel)
    .eq('currency', currency)
    .maybeSingle();
  return data ? Number(data.amount) : null;
}

/** Mercado Pago, con el token del vendedor. */
export async function mp(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env('MP_ACCESS_TOKEN')}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new MpError(res.status, `Mercado Pago ${res.status}: ${JSON.stringify(body)}`);
  return body as Record<string, unknown>;
}

export class MpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}
