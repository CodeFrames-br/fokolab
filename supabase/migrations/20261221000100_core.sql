-- fokolab · 0001 · Núcleo multi-estúdio, produção, agenda, tarefas, mensagens
-- Padrões herdados do FRAMES OS: tudo ligado a organization_id, RLS por is_member/is_admin.
create extension if not exists pgcrypto with schema extensions;

create type public.member_role as enum ('admin', 'employee');
create type public.member_status as enum ('active', 'disabled');
create type public.plan_kind as enum ('conteudo', 'casamento', 'completo');
create type public.project_type as enum ('empresarial', 'casamento', 'outros');

-- ── Estúdios ────────────────────────────────────────────────
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  plan public.plan_kind not null default 'completo',
  plan_prices jsonb not null default '{"conteudo":14900,"casamento":14900,"completo":17900}',
  seat_price_cents bigint not null default 2900 check (seat_price_cents >= 0),
  max_staff int not null default 2 check (max_staff between 0 and 50),
  trial_ends_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  username text unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  theme text not null default 'noite' check (theme in ('noite', 'claro', 'auto')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'employee',
  status public.member_status not null default 'active',
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index on public.organization_members (user_id) where status = 'active';

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.is_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organization_members m
    where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active')
$$;
create or replace function public.is_admin(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organization_members m
    where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active' and m.role = 'admin')
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email, username)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
          lower(new.email), nullif(lower(new.raw_user_meta_data ->> 'username'), ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Clientes ────────────────────────────────────────────────
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (length(name) between 1 and 160),
  contact_name text, phone text, email text, instagram text, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.clients (organization_id);

-- ── Projetos (Produção) ─────────────────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (length(name) between 1 and 160),
  client_name text not null default '',
  client_id uuid references public.clients (id) on delete set null,
  type public.project_type not null,
  status text not null default 'Planejamento'
    check (status in ('Planejamento', 'Pré-produção', 'Gravado', 'Em edição', 'Entregue')),
  budget_origin text not null default 'avulso' check (budget_origin in ('avulso', 'crm')),
  budget_ref text,
  due_on date,
  notes text,
  briefing_done boolean not null default false,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.projects (organization_id, created_at desc);

-- Valor do orçamento: só o dono vê
create table public.project_private (
  project_id uuid primary key references public.projects (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  budget_value_cents bigint check (budget_value_cents >= 0),
  updated_at timestamptz not null default now()
);

create table public.briefing_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  question text not null,
  answer text not null default '',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.briefing_items (project_id, position);

create table public.scripts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  format text not null default 'Reels',
  body text not null default '',
  status text not null default 'Rascunho' check (status in ('Rascunho', 'Em revisão', 'Aprovado', 'Gravado')),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.scripts (project_id);

create table public.timeline_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  at_time time not null,
  title text not null,
  place text,
  created_at timestamptz not null default now()
);
create index on public.timeline_items (project_id, at_time);

-- ── Agenda (gravações são eventos ligados a um projeto) ─────
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  type text not null default 'Outro' check (type in
    ('Captação business', 'Reunião com cliente', 'Captação casamento', 'Fotografia em estúdio', 'Outro')),
  starts_on date not null,
  start_time time,
  end_time time,
  place text,
  notes text,
  project_id uuid references public.projects (id) on delete cascade,
  team uuid[] not null default '{}',
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.calendar_events (organization_id, starts_on);
create index on public.calendar_events (project_id);

-- ── Tarefas ─────────────────────────────────────────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  due_on date,
  assignee_id uuid references auth.users (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tasks (organization_id, done, due_on);

-- ── Mensagens e notificações ────────────────────────────────
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.messages (organization_id, created_at);

create table public.message_reads (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  last_read_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- Avisa o estúdio todo (ou uma pessoa), sempre dentro do estúdio de quem chama
create or replace function public.notify(p_org uuid, p_body text, p_user uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_org) then raise exception 'Sem acesso.' using errcode = '42501'; end if;
  insert into notifications (organization_id, user_id, body)
  select p_org, m.user_id, left(p_body, 300) from organization_members m
  where m.organization_id = p_org and m.status = 'active'
    and (p_user is null or m.user_id = p_user) and m.user_id <> auth.uid();
end $$;
revoke all on function public.notify(uuid, text, uuid) from public, anon;
grant execute on function public.notify(uuid, text, uuid) to authenticated;

-- ── updated_at ──────────────────────────────────────────────
do $$ declare t text; begin
  foreach t in array array['organizations','profiles','clients','projects','project_private','briefing_items','scripts','calendar_events','tasks'] loop
    execute format('create trigger %I_updated before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ── Segurança (RLS) ─────────────────────────────────────────
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.project_private enable row level security;
alter table public.message_reads enable row level security;
alter table public.notifications enable row level security;

create policy org_read on public.organizations for select using (is_member(id));
create policy org_update on public.organizations for update using (is_admin(id)) with check (is_admin(id));

create policy profile_read on public.profiles for select using (
  id = auth.uid() or exists (
    select 1 from organization_members a join organization_members b on a.organization_id = b.organization_id
    where a.user_id = auth.uid() and a.status = 'active' and b.user_id = profiles.id));
create policy profile_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, theme) on public.profiles to authenticated;

create policy members_read on public.organization_members for select using (is_member(organization_id));

create policy private_admin on public.project_private for all
  using (is_admin(organization_id)) with check (is_admin(organization_id));

create policy reads_own on public.message_reads for all
  using (user_id = auth.uid() and is_member(organization_id))
  with check (user_id = auth.uid() and is_member(organization_id));

create policy notif_own_read on public.notifications for select using (user_id = auth.uid());
create policy notif_own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_own_delete on public.notifications for delete using (user_id = auth.uid());

-- Tabelas do dia a dia: qualquer membro ativo do estúdio lê e escreve
do $$ declare t text; begin
  foreach t in array array['clients','projects','briefing_items','scripts','timeline_items','calendar_events','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I_member on public.%I for all using (is_member(organization_id)) with check (is_member(organization_id))', t, t);
  end loop;
end $$;

alter table public.messages enable row level security;
create policy messages_read on public.messages for select using (is_member(organization_id));
create policy messages_write on public.messages for insert with check (is_member(organization_id) and author_id = auth.uid());
create policy messages_delete on public.messages for delete using (author_id = auth.uid());

-- Tempo real para mensagens e notificações
alter publication supabase_realtime add table public.messages, public.notifications;
