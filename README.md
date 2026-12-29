# Frequência — Oficina de Informática | Casa Aliança

Sistema web para registrar a frequência dos alunos da oficina de informática e gerar relatórios mensais e por período.

## Tecnologias

- React + TypeScript + Vite (interface)
- Supabase (PostgreSQL, Row Level Security e autenticação)
- Cloudflare Pages (publicação)
- GitHub (código e histórico)

## Documentação

- [Regras de negócio](docs/regras-de-negocio.md)
- [Arquitetura e padrões de implementação](docs/arquitetura.md)
- [Configuração do Supabase](supabase/README.md)

## Desenvolvimento local

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

Crie `.env.local` com as variáveis definidas em `.env.example` para habilitar a conexão com Supabase. Sem configuração, a interface inicia em **modo de demonstração local** (dados salvos em `localStorage`, com alternância entre perfis de administrador e professores).

### Scripts úteis

- `npm run dev` — servidor de desenvolvimento
- `npm run typecheck` — checagem de tipos TypeScript
- `npm test` — testes unitários das regras de negócio e relatórios
- `npm run build` — build de produção para Cloudflare Pages (`dist/`)

## Funcionalidades implementadas

- Registro e alteração de frequência por turma e data, com os 9 motivos padronizados de falta e detalhes opcionais (inclusive para “Outro”).
- Auditoria automática de autoria e data/hora de alterações de frequência, com histórico por registro.
- Cadastro e gestão de períodos, professores (criação segura de contas via Edge Function), turmas e alunos (validação de 9 a 17 anos).
- Relatórios com seleção livre de meses, taxa de presença, totais de presenças/faltas e ranking de principais motivos por turma e por aluno.
- Migração SQL completa com constraints, triggers de auditoria e políticas RLS em `supabase/migrations/`.
