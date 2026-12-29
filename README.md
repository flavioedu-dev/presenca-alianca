# Frequência — Oficina de Informática | Casa Aliança

Sistema web para registrar a frequência dos alunos da oficina de informática e gerar relatórios mensais e por período.

## Tecnologias

- React + TypeScript + Vite (interface)
- Supabase (PostgreSQL e autenticação)
- Cloudflare Pages (publicação)
- GitHub (código e histórico)

## Documentação

- [Regras de negócio](docs/regras-de-negocio.md)
- [Arquitetura e padrões de implementação](docs/arquitetura.md)

## Desenvolvimento local

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

Crie `.env.local` com as variáveis definidas em `.env.example` para habilitar a conexão com Supabase. Sem configuração, a interface inicia em modo de demonstração local.

## Estado

Implementação inicial em andamento. A interface atual ainda usa dados de demonstração. Migrações locais descrevem o banco e as permissões, mas precisam ser aplicadas ao projeto Supabase; telas de cadastro e conexão de frequência ainda estão em desenvolvimento.
