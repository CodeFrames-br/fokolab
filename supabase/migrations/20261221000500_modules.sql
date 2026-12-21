-- fokolab · 0005 · Comercial (clientes, CRM, orçamentos, contratos), Financeiro e Flow
-- Regra de privacidade: a equipe vê a operação; valores ficam em tabelas só do dono (is_admin).

-- ── Clientes: campos extras ─────────────────────────────────
alter table public.clients
  add column if not exists whatsapp text,
  add column if not exists document text,
  add column if not exists address text,
  add column if not exists status text not null default 'ativo' check (status in ('ativo', 'pontual', 'pausado', 'encerrado'));

-- ── CRM ─────────────────────────────────────────────────────
create table public.crm_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  position int not null,
  kind text not null default 'aberta' check (kind in ('aberta', 'ganha', 'perdida'))
);
create index on public.crm_stages (organization_id, position);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  stage_id uuid not null references public.crm_stages (id) on delete restrict,
  title text not null,
  contact_name text, phone text, email text, instagram text,
  source text,
  service text,
  next_step text,
  next_on date,
  notes text,
  lost_reason text,
  client_id uuid references public.clients (id) on delete set null,
  position double precision not null default 0,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.opportunities (organization_id, stage_id);

create table public.opportunity_private (
  opportunity_id uuid primary key references public.opportunities (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  value_cents bigint check (value_cents >= 0)
);

create or replace function public.seed_crm_stages(org uuid) returns void language sql security definer set search_path = public as $$
  insert into crm_stages (organization_id, name, position, kind)
  select org, s.name, s.pos, s.kind from (values
    ('Novo contato', 1, 'aberta'), ('Primeiro atendimento', 2, 'aberta'), ('Reunião', 3, 'aberta'),
    ('Proposta enviada', 4, 'aberta'), ('Negociação', 5, 'aberta'), ('Fechado', 6, 'ganha'), ('Perdido', 7, 'perdida')
  ) as s(name, pos, kind)
  where not exists (select 1 from crm_stages where organization_id = org)
$$;
revoke all on function public.seed_crm_stages(uuid) from public, anon, authenticated;
create or replace function public.tg_org_seed() returns trigger language plpgsql security definer set search_path = public as $$
begin perform seed_crm_stages(new.id); return new; end $$;
create trigger organizations_seed after insert on public.organizations for each row execute function public.tg_org_seed();
select public.seed_crm_stages(id) from public.organizations;

-- ── Orçamentos (só o dono) ──────────────────────────────────
create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  number int not null,
  title text not null,
  client_id uuid references public.clients (id) on delete set null,
  client_name text not null default '',
  opportunity_id uuid references public.opportunities (id) on delete set null,
  project_type public.project_type,
  status text not null default 'rascunho' check (status in ('rascunho', 'enviado', 'aprovado', 'recusado')),
  intro text,
  terms text,
  valid_until date,
  discount_cents bigint not null default 0 check (discount_cents >= 0),
  public_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  accepted_name text,
  accepted_at timestamptz,
  project_id uuid references public.projects (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, number)
);
create table public.proposal_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  description text not null,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_cents bigint not null default 0 check (unit_cents >= 0),
  position int not null default 0
);
create index on public.proposal_items (proposal_id, position);

create or replace function public.tg_proposal_number() returns trigger language plpgsql set search_path = public as $$
begin
  if new.number is null or new.number = 0 then
    select coalesce(max(number), 0) + 1 into new.number from public.proposals where organization_id = new.organization_id;
  end if;
  return new;
end $$;
create trigger proposals_number before insert on public.proposals for each row execute function public.tg_proposal_number();

-- ── Contratos (equipe vê; valores ficam nas cobranças) ──────
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  client_name text not null default '',
  title text not null,
  kind text not null default 'mensal' check (kind in ('mensal', 'evento', 'projeto')),
  status text not null default 'ativo' check (status in ('rascunho', 'ativo', 'pausado', 'encerrado')),
  start_on date not null default current_date,
  end_on date,
  event_on date,
  notes text,
  proposal_id uuid references public.proposals (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.contracts (organization_id, status);

-- ── Financeiro (só o dono) ──────────────────────────────────
create table public.payment_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  pix_key text,
  receiver_name text,
  receiver_city text,
  updated_at timestamptz not null default now()
);

create table public.receivables (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  description text not null,
  client_id uuid references public.clients (id) on delete set null,
  client_name text not null default '',
  contract_id uuid references public.contracts (id) on delete set null,
  proposal_id uuid references public.proposals (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  amount_cents bigint not null check (amount_cents >= 0),
  due_on date not null,
  paid_on date,
  method text,
  notes text,
  public_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.receivables (organization_id, due_on);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  description text not null,
  category text not null default 'Outros',
  amount_cents bigint not null check (amount_cents >= 0),
  due_on date not null,
  paid_on date,
  recurring boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.expenses (organization_id, due_on);

-- ── Flow ────────────────────────────────────────────────────
create table public.edits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  project_id uuid references public.projects (id) on delete set null,
  editor_id uuid references auth.users (id) on delete set null,
  status text not null default 'Na fila' check (status in ('Na fila', 'Editando', 'Revisão', 'Pronto')),
  priority int not null default 2 check (priority between 1 and 3),
  due_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.edits (organization_id, status);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  project_id uuid references public.projects (id) on delete set null,
  client_name text not null default '',
  kind text not null default 'video' check (kind in ('video', 'fotos', 'outro')),
  url text,
  version int not null default 1,
  status text not null default 'Aguardando aprovação' check (status in ('Aguardando aprovação', 'Ajustes pedidos', 'Aprovado', 'Entregue')),
  client_comment text,
  responded_at timestamptz,
  delivered_at timestamptz,
  public_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.deliverables (organization_id, status);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  path text not null unique,
  size bigint not null default 0,
  mime text,
  project_id uuid references public.projects (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  uploaded_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.files (organization_id, created_at desc);

-- ── updated_at e RLS ────────────────────────────────────────
do $$ declare t text; begin
  foreach t in array array['opportunities','proposals','contracts','payment_settings','receivables','expenses','edits','deliverables'] loop
    execute format('create trigger %I_updated before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
  foreach t in array array['crm_stages','opportunities','contracts','edits','deliverables','files'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I_member on public.%I for all using (is_member(organization_id)) with check (is_member(organization_id))', t, t);
  end loop;
  foreach t in array array['opportunity_private','proposals','proposal_items','payment_settings','receivables','expenses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I_admin on public.%I for all using (is_admin(organization_id)) with check (is_admin(organization_id))', t, t);
  end loop;
end $$;

-- ── Links públicos (sem login) ──────────────────────────────
-- Orçamento: o cliente vê e aprova
create or replace function public.public_proposal(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', p.number, 'title', p.title, 'client_name', p.client_name, 'status', p.status,
    'intro', p.intro, 'terms', p.terms, 'valid_until', p.valid_until, 'discount_cents', p.discount_cents,
    'accepted_name', p.accepted_name, 'accepted_at', p.accepted_at, 'studio', o.name,
    'items', coalesce((select jsonb_agg(jsonb_build_object('description', i.description, 'quantity', i.quantity, 'unit_cents', i.unit_cents) order by i.position)
                       from proposal_items i where i.proposal_id = p.id), '[]'::jsonb))
  from proposals p join organizations o on o.id = p.organization_id
  where p.public_token = p_token and p.status <> 'rascunho'
$$;
create or replace function public.public_proposal_accept(p_token text, p_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare p proposals%rowtype;
begin
  if length(trim(coalesce(p_name, ''))) < 3 then raise exception 'Digite seu nome completo.'; end if;
  select * into p from proposals where public_token = p_token and status = 'enviado' for update;
  if p.id is null then return false; end if;
  update proposals set status = 'aprovado', accepted_name = left(trim(p_name), 120), accepted_at = now() where id = p.id;
  insert into notifications (organization_id, user_id, body)
  select p.organization_id, m.user_id, 'Orçamento ' || p.number || ' aprovado por ' || left(trim(p_name), 80)
  from organization_members m where m.organization_id = p.organization_id and m.role = 'admin' and m.status = 'active';
  return true;
end $$;

-- Aprovação de material: o cliente vê, aprova ou pede ajuste
create or replace function public.public_deliverable(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', d.title, 'client_name', d.client_name, 'kind', d.kind, 'url', d.url, 'version', d.version,
    'status', d.status, 'client_comment', d.client_comment, 'studio', o.name)
  from deliverables d join organizations o on o.id = d.organization_id where d.public_token = p_token
$$;
create or replace function public.public_deliverable_respond(p_token text, p_approve boolean, p_comment text) returns boolean
language plpgsql security definer set search_path = public as $$
declare d deliverables%rowtype;
begin
  select * into d from deliverables where public_token = p_token for update;
  if d.id is null or d.status not in ('Aguardando aprovação', 'Ajustes pedidos') then return false; end if;
  if not p_approve and length(trim(coalesce(p_comment, ''))) < 3 then raise exception 'Conte o que precisa ser ajustado.'; end if;
  update deliverables set status = case when p_approve then 'Aprovado' else 'Ajustes pedidos' end,
    client_comment = nullif(left(trim(coalesce(p_comment, '')), 2000), ''), responded_at = now() where id = d.id;
  insert into notifications (organization_id, user_id, body)
  select d.organization_id, m.user_id, d.title || case when p_approve then ': aprovado pelo cliente' else ': o cliente pediu ajustes' end
  from organization_members m where m.organization_id = d.organization_id and m.status = 'active';
  return true;
end $$;

-- Cobrança: o cliente vê valor e dados do Pix
create or replace function public.public_charge(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('description', r.description, 'client_name', r.client_name, 'amount_cents', r.amount_cents,
    'due_on', r.due_on, 'paid_on', r.paid_on, 'studio', o.name,
    'pix_key', s.pix_key, 'receiver_name', s.receiver_name, 'receiver_city', s.receiver_city)
  from receivables r join organizations o on o.id = r.organization_id
  left join payment_settings s on s.organization_id = r.organization_id
  where r.public_token = p_token
$$;

revoke all on function public.public_proposal(text), public.public_proposal_accept(text, text), public.public_deliverable(text),
  public.public_deliverable_respond(text, boolean, text), public.public_charge(text) from public;
grant execute on function public.public_proposal(text), public.public_proposal_accept(text, text), public.public_deliverable(text),
  public.public_deliverable_respond(text, boolean, text), public.public_charge(text) to anon, authenticated;
revoke all on function public.tg_org_seed() from public, anon, authenticated;

-- ── Arquivos (Storage) ──────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 52428800) on conflict (id) do nothing;
create policy files_member_read on storage.objects for select to authenticated
  using (bucket_id = 'files' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy files_member_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy files_member_delete on storage.objects for delete to authenticated
  using (bucket_id = 'files' and public.is_member(((storage.foldername(name))[1])::uuid));
