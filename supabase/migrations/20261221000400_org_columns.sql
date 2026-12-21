-- fokolab · 0004 · O dono só pode mudar nome e plano do estúdio; preços, limite de equipe e teste são da plataforma
revoke update on public.organizations from authenticated;
grant update (name, plan) on public.organizations to authenticated;
