# Arquitetura e padrões de implementação

## Princípios

- Escrever código claro, com nomes que expressem intenção e funções/componentes pequenos.
- Aplicar SOLID onde ajudar a separar responsabilidades e facilitar mudanças; evitar abstrações sem necessidade.
- Evitar duplicação de regras e lógica (DRY), mantendo a solução simples (KISS).
- Separar interface, regras de aplicação, acesso a dados e integrações externas.
- Não concentrar responsabilidades em componentes, serviços ou classes grandes.

## Arquitetura proposta

Aplicação web em **monólito modular**, com frontend React + TypeScript e Supabase como serviço gerenciado de autenticação e PostgreSQL. Para o porte atual, essa arquitetura mantém publicação e operação simples sem dividir o sistema em serviços independentes.

Organização inicial sugerida dentro de `src/`:

```text
src/
  app/                 # inicialização, rotas e composição da aplicação
  features/
    attendance/        # fluxos e telas de frequência
    students/          # alunos e vínculo com professor
    teachers/          # professores
    periods/           # períodos e seleção de meses para relatórios
    reports/           # consultas e apresentação dos relatórios
  shared/
    components/        # componentes visuais reutilizáveis
    lib/               # configuração de bibliotecas e utilitários genéricos
    types/             # tipos compartilhados realmente comuns
```

Cada funcionalidade deve manter suas responsabilidades próximas e separadas, por exemplo:

- `components/` para apresentação e interação da interface.
- `application/` para casos de uso e coordenação de ações.
- `domain/` para tipos, validações e regras essenciais do negócio.
- `infrastructure/` para consultas Supabase e conversão entre dados persistidos e modelos usados pela aplicação.

Essas subpastas serão criadas dentro de uma funcionalidade quando houver código que as justifique; não é necessário criar arquivos vazios antecipadamente. Componentes React não devem conter consultas SQL ou concentrar regras de negócio. O acesso ao Supabase deve passar por módulos específicos da funcionalidade.

## Acesso e segurança

- Autenticação pelo Supabase Auth.
- Controle de autorização aplicado no banco com Row Level Security (RLS), além das verificações de interface.
- Chaves privilegiadas do Supabase nunca devem ser incluídas no frontend; somente a chave pública apropriada ao cliente.
- Validar dados na aplicação e impor integridade também no banco quando pertinente.

## Evolução

Manter módulos e dependências enxutos. Introduzir abstrações ou camadas adicionais apenas quando reduzirem acoplamento real ou apoiarem uma necessidade concreta. A implantação permanece em um único frontend no Cloudflare Pages, conectado diretamente aos recursos protegidos do Supabase.
