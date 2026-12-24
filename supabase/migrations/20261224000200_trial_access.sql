-- Teste grátis de 3 dias e acesso por assinatura.
-- access_status: trial (teste), active (assinatura paga), past_due (pagamento atrasado, ainda com acesso),
-- suspended / canceled (sem acesso). Só o service role (webhook do Asaas) muda esse campo.
alter table public.organizations
  add column if not exists access_status text not null default 'trial'
    check (access_status in ('trial', 'active', 'past_due', 'suspended', 'canceled'));
alter table public.organizations alter column trial_ends_at set default (now() + interval '3 days');

-- Estúdio do fundador (Frames) não passa pelo teste.
update public.organizations set access_status = 'active' where name = 'Frames';

create or replace function public.org_has_access(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organizations o where o.id = org and (
    o.access_status in ('active', 'past_due') or (o.access_status = 'trial' and o.trial_ends_at > now())))
$$;

-- Pertencer ao estúdio (sem olhar a assinatura): usado para ler o próprio estúdio e a equipe,
-- assim a tela de assinatura continua funcionando quando o teste acaba.
create or replace function public.is_org_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organization_members m where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active')
$$;

-- Todos os dados do estúdio passam a exigir teste válido ou assinatura ativa.
create or replace function public.is_member(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_org_member(org) and public.org_has_access(org)
$$;
create or replace function public.is_admin(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organization_members m where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active' and m.role = 'admin')
    and public.org_has_access(org)
$$;

drop policy org_read on public.organizations;
create policy org_read on public.organizations for select using (is_org_member(id));
drop policy members_read on public.organization_members;
create policy members_read on public.organization_members for select using (is_org_member(organization_id));

revoke all on function public.org_has_access(uuid), public.is_org_member(uuid) from public, anon;
grant execute on function public.org_has_access(uuid), public.is_org_member(uuid) to authenticated;
