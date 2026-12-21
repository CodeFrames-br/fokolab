# fokolab

Gestão para fotógrafos, filmmakers e estúdios criativos: agenda, projetos (briefing, roteiro/cronograma, gravações), tarefas, equipe e mensagens. Sucessor do protótipo studio.x, com o banco baseado no FRAMES OS.

## Tecnologia
- React 18 + Vite + TypeScript, React Router, TanStack Query
- Supabase (Postgres com RLS, Auth, Realtime, Edge Function `team-auth`)
- Netlify (build `npm run build`, publica `dist/`)

## Acesso
- Dono do estúdio: e-mail e senha (cadastro cria o estúdio e o plano).
- Equipe: usuário + PIN de 4 dígitos, criado pelo dono em Configurações. O PIN nunca é a senha real (derivada no banco com chave secreta).
- Equipe não vê Orçamentos, valores de projeto nem Financeiro (regras no banco, tabela `project_private`).

## Variáveis (Netlify)
`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave publishable). Há valores padrão no código para o projeto atual.

## Banco
Migrações em `supabase/migrations`, já aplicadas no projeto Supabase `npvwdzszkucpberaebyq`.
