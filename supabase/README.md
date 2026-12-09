# Supabase — vota.

Scripts de schema, RLS e seed para o backend do **vota.**

## Pré-requisitos

1. Conta no [Supabase](https://supabase.com)
2. Projeto criado no dashboard

## Passos manuais

### 1. Criar o projeto

No dashboard: **New project** → escolha org, nome, senha do banco e região.

### 2. Ativar Auth por e-mail

1. **Authentication → Providers → Email**
2. Deixe **Email** habilitado
3. O painel não envia mais link mágico: se o e-mail estiver em `admin_emails`, o acesso é liberado

### 3. Rodar as migrations

No **SQL Editor**, execute nesta ordem:

1. [`migrations/001_init.sql`](migrations/001_init.sql) — tabelas, índices e triggers
2. [`migrations/002_rls.sql`](migrations/002_rls.sql) — Row Level Security
3. [`migrations/003_admin_login_by_email.sql`](migrations/003_admin_login_by_email.sql) — login só pela allowlist, sem abrir o e-mail
4. [`migrations/004_voting_status_follows_window.sql`](migrations/004_voting_status_follows_window.sql) — status segue o período; jurado entra com a janela aberta
5. [`migrations/005_results_realtime.sql`](migrations/005_results_realtime.sql) — resultados do admin atualizam quando chega avaliação
6. [`migrations/006_reset_voting_results.sql`](migrations/006_reset_voting_results.sql) — admin pode zerar participantes, notas e resultados

Se usar a CLI do Supabase:

```bash
supabase link --project-ref <seu-ref>
supabase db push
```

### 4. Inserir o primeiro e-mail admin

No SQL Editor (troque o e-mail):

```sql
insert into public.admin_emails (email)
values ('seu@email.com')
on conflict (email) do nothing;
```

Sem isso, o login recusa o e-mail.

### 5. Rodar o seed (opcional)

1. Edite o e-mail em [`seed.sql`](seed.sql) se quiser
2. Faça login uma vez no app (para criar o `profile`)
3. Execute [`seed.sql`](seed.sql) no SQL Editor
4. Se a votação ficou sem owner certo:

```sql
update public.votings
set owner_id = (select id from public.profiles where email = 'seu@email.com')
where slug = 'festival-de-talentos-2026';
```

### 6. Variáveis de ambiente no front

Copie [`.env.example`](../.env.example) para `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_USE_MOCKS=false
```

URL e anon key: **Project Settings → API**.

Com `VITE_USE_MOCKS=true` (ou sem URL/key), o front usa os mocks locais.

## Modelo resumido

| Tabela | Papel |
| --- | --- |
| `profiles` | Espelha `auth.users` |
| `admin_emails` | Allowlist de e-mails admin |
| `votings` | Votação (slug público) |
| `groups` | Grupos / participantes |
| `criteria` | Critérios e pesos |
| `jury_participants` | Jurado por `nome + voting_id` |
| `evaluations` | Avaliação jurado × grupo |
| `evaluation_scores` | Nota por critério |

## Segurança (RLS)

- **Admin autenticado na allowlist:** CRUD nas próprias votações e filhos
- **Anon / público:** leitura de votação em andamento, encerrada ou com o período aberto; insert/update de participante e avaliações enquanto o período está aberto
- **`admin_emails`:** só admin na allowlist lê/escreve
