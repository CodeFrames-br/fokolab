-- fokolab · 0002 · Login da equipe por usuário + PIN e cadastro de estúdio
-- O PIN nunca é a senha: o banco deriva uma senha longa com uma chave secreta (schema private).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_secrets (key text primary key, value text not null);
insert into private.app_secrets values ('pin_pepper', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

create table private.login_attempts (
  username text primary key,
  failures int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create or replace function public.pin_derive(p_user uuid, p_pin text) returns text
language sql stable security definer set search_path = public, extensions as $$
  select encode(extensions.hmac(p_user::text || ':' || p_pin,
    (select value from private.app_secrets where key = 'pin_pepper'), 'sha256'), 'hex')
$$;

create or replace function public.pin_login_check(p_username text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a private.login_attempts%rowtype; p profiles%rowtype;
begin
  select * into a from private.login_attempts where username = lower(p_username);
  if a.locked_until is not null and a.locked_until > now() then
    return jsonb_build_object('locked_until', a.locked_until);
  end if;
  select * into p from profiles where username = lower(p_username);
  if p.id is null then return jsonb_build_object('email', null); end if;
  return jsonb_build_object('email', (select email from auth.users where id = p.id), 'password', pin_derive(p.id, p_pin));
end $$;

create or replace function public.pin_login_result(p_username text, p_success boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_success then delete from private.login_attempts where username = lower(p_username); return; end if;
  insert into private.login_attempts (username, failures) values (lower(p_username), 1)
  on conflict (username) do update set failures = private.login_attempts.failures + 1, updated_at = now();
  update private.login_attempts set locked_until = now() + interval '15 minutes', failures = 0
  where username = lower(p_username) and failures >= 5;
end $$;

create or replace function public.member_admin_org(p_user uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select organization_id from organization_members
  where user_id = p_user and role = 'admin' and status = 'active' order by created_at limit 1
$$;

-- Cria o estúdio de um dono recém-cadastrado
create or replace function public.create_studio(p_owner uuid, p_name text, p_plan public.plan_kind) returns uuid
language plpgsql security definer set search_path = public as $$
declare org uuid;
begin
  if exists (select 1 from organization_members where user_id = p_owner) then
    raise exception 'Esta conta já tem um estúdio.';
  end if;
  insert into organizations (name, plan) values (p_name, p_plan) returning id into org;
  insert into organization_members (organization_id, user_id, role) values (org, p_owner, 'admin');
  return org;
end $$;

revoke all on function public.pin_derive(uuid, text) from public, anon, authenticated;
revoke all on function public.pin_login_check(text, text) from public, anon, authenticated;
revoke all on function public.pin_login_result(text, boolean) from public, anon, authenticated;
revoke all on function public.member_admin_org(uuid) from public, anon, authenticated;
revoke all on function public.create_studio(uuid, text, public.plan_kind) from public, anon, authenticated;
grant execute on function public.pin_derive(uuid, text), public.pin_login_check(text, text),
  public.pin_login_result(text, boolean), public.member_admin_org(uuid),
  public.create_studio(uuid, text, public.plan_kind) to service_role;
