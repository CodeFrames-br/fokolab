-- Calendário de conteúdo: posts planejados por cliente, com canal, formato e status.
create table public.content_posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  title text not null,
  publish_on date not null,
  publish_time time,
  channel text not null default 'Instagram',
  format text not null default 'Reels',
  status text not null default 'Ideia' check (status in ('Ideia', 'Roteiro', 'Produção', 'Aprovação', 'Agendado', 'Publicado')),
  caption text,
  notes text,
  link text,
  assignee_id uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.content_posts (organization_id, publish_on);
create trigger content_posts_updated before update on public.content_posts for each row execute function public.set_updated_at();
alter table public.content_posts enable row level security;
create policy content_posts_member on public.content_posts for all using (is_member(organization_id)) with check (is_member(organization_id));
