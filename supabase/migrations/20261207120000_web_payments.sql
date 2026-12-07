-- Registro de cada cobro web (Mercado Pago y cripto), para contar cada pago una
-- sola vez y poder deshacerlo si se reembolsa o tiene un contracargo.
create table public.web_payments (
  channel text not null check (channel in ('mercadopago', 'crypto')),
  payment_id text not null,
  subscription_id uuid references public.web_subscriptions (id) on delete set null,
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null check (app in ('bass', 'guitar', 'nylon')),
  plan text not null check (plan in ('anual', 'semestral')),
  amount numeric(12, 2),
  currency text not null,
  status text not null default 'approved' check (status in ('approved', 'refunded', 'charged_back')),
  paid_at timestamptz not null,
  reversed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (channel, payment_id)
);
create index on public.web_payments (user_id);
alter table public.web_payments enable row level security;
create policy "cada uno ve sus pagos" on public.web_payments for select using (user_id = auth.uid());
create policy "admins ven todos los pagos" on public.web_payments for select using (public.is_admin());
create index on public.web_payments (subscription_id);

-- El acceso se recalcula desde web_payments. Lo que alguien ya tenía antes de
-- este registro queda como punto de partida (legacy_until): no se pierde, pero
-- tampoco se puede deshacer solo (esos reembolsos se resuelven a mano).
alter table public.premium_access add column legacy_until timestamptz;
update public.premium_access set legacy_until = access_until;
