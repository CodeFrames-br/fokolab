-- fokolab · cobrança recorrente (Asaas)
-- STATUS: PREPARADA, NÃO APLICADA. Fica em migrations_pending/ de propósito.
-- Aplicar só quando a conta Asaas (sandbox) estiver criada e o dono autorizar. Ver docs/ASAAS.md.
--
-- Princípios:
--  * status de PAGAMENTO (subscriptions.status / billing_payments.status) é separado do
--    status de ACESSO à plataforma (organizations.access_status);
--  * eventos do webhook são idempotentes (billing_events.id = id do evento no Asaas);
--  * nenhum dado de cartão é guardado aqui: o pagamento acontece na página segura do Asaas;
--  * só o service role escreve; o dono do estúdio apenas lê o próprio histórico.

alter table public.organizations
  add column if not exists access_status text not null default 'active'
    check (access_status in ('trial', 'active', 'past_due', 'suspended', 'canceled'));

create table public.billing_customers (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  env text not null check (env in ('sandbox', 'production')),
  asaas_customer_id text not null,
  created_at timestamptz not null default now(),
  unique (env, asaas_customer_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  env text not null check (env in ('sandbox', 'production')),
  asaas_subscription_id text unique,
  plan public.plan_kind not null,
  extras int not null default 0 check (extras >= 0),
  value_cents bigint not null check (value_cents >= 0), -- calculado SEMPRE no servidor
  billing_type text not null check (billing_type in ('CREDIT_CARD', 'PIX', 'BOLETO', 'UNDEFINED')),
  cycle text not null default 'MONTHLY' check (cycle in ('MONTHLY', 'YEARLY')),
  status text not null default 'pending' check (status in ('pending', 'active', 'overdue', 'canceled', 'inactive')),
  next_due_date date,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index subscriptions_one_open on public.subscriptions (organization_id) where status in ('pending', 'active', 'overdue');

create table public.billing_payments (
  asaas_payment_id text primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  value_cents bigint not null,
  status text not null,
  billing_type text,
  due_date date,
  payment_date date,
  invoice_url text,
  updated_at timestamptz not null default now()
);
create index on public.billing_payments (organization_id, due_date desc);

create table public.billing_events (
  id text primary key, -- id do evento enviado pelo Asaas (idempotência)
  env text not null,
  event text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

create trigger subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();

alter table public.billing_customers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_payments enable row level security;
alter table public.billing_events enable row level security; -- sem políticas: só o service role acessa

create policy billing_customers_admin_read on public.billing_customers for select using (is_admin(organization_id));
create policy subscriptions_admin_read on public.subscriptions for select using (is_admin(organization_id));
create policy billing_payments_admin_read on public.billing_payments for select using (is_admin(organization_id));
