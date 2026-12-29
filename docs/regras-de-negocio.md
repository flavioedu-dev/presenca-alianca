# Regras de negócio — Frequência da oficina de informática

## Contexto

A Casa Aliança oferece cursos no formato de oficinas. A oficina de informática tem três professores, cada um com seu grupo de alunos em um dia diferente da semana. Cada grupo tem uma aula semanal de uma hora.

## Períodos e alunos

1. Um período de curso costuma durar três meses e pode ser prorrogado.
2. O sistema deve permitir cadastrar e gerenciar professores, alunos e turmas.
3. No início de cada período, os alunos são cadastrados com nome e idade.
4. Cada turma pertence a um professor e a um período; cada aluno fica vinculado a uma turma durante o período.
5. Os alunos têm entre 9 e 17 anos e dependem de responsáveis. Cadastro de dados de responsáveis ainda não foi definido.

## Aulas e frequência

1. A frequência é registrada para cada aluno em cada aula, associada à data da aula.
2. O estado de frequência é presente ou falta.
3. Para uma falta, deve ser selecionado um motivo padronizado. O texto livre para detalhes é opcional, inclusive quando o motivo selecionado é “Outro”.
4. Motivos propostos: doença ou consulta médica; falta de transporte; compromisso familiar; responsável indisponível para levar ou buscar; conflito com escola ou outra atividade; problema de horário; viagem ou mudança temporária; sem justificativa informada; outro.
5. Uma frequência já registrada pode ser alterada posteriormente.
6. O sistema registra quem alterou a frequência e quando.

## Perfis e acesso

1. O administrador pode cadastrar e gerenciar turmas, professores, alunos, períodos, frequências e relatórios.
2. O professor pode cadastrar turmas e alunos sob sua responsabilidade e acessar suas frequências.
3. Somente o administrador pode cadastrar contas de professores pelo sistema. A conta inicial de administrador será criada manualmente no Supabase.

## Relatórios

1. Relatórios apresentam presenças, faltas e principais motivos das faltas.
2. O usuário pode escolher os meses que deseja incluir no relatório, sem exigir uma regra adicional de encerramento ou prorrogação do período.
3. O conteúdo apresentado nas aulas não será registrado no sistema.

## Decisões para depois

- Definir formatos de exportação dos relatórios.
