# Configuração do Supabase

## 1. Aplicar migração do banco

Execute o arquivo [202612290001_initial_schema.sql](migrations/202612290001_initial_schema.sql) no SQL Editor do projeto Supabase ou usando o Supabase CLI:

```bash
supabase db push
```

## 2. Criar a conta inicial de administrador

Conforme as regras de negócio, a primeira conta de administrador é criada manualmente:

1. No painel do Supabase, acesse **Authentication → Users → Add user**.
2. Crie o usuário com e-mail e senha desejados (com *Auto Confirm User* marcado) e copie o `id` (UUID) gerado.
3. No **SQL Editor**, execute:

```sql
insert into public.profiles (id, full_name, email, role, active)
values ('<UUID-DO-USUARIO>', 'Administrador Casa Aliança', 'admin@exemplo.org', 'admin', true);
```

## 3. Publicar Edge Function de cadastro de professores

Para que o administrador cadastre novas contas de professores pela interface sem expor chaves privilegiadas no frontend:

```bash
supabase functions deploy create-teacher-account
```

## 4. Configurar variáveis do frontend

Copie `.env.example` para `.env.local` e preencha com a URL e a chave pública (`anon`) do projeto Supabase:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
```
