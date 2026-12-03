# EXEC — Execuções
Entrega: MVP 1.0.
## RN-EXEC-01 — Regras consolidadas
QA autorizado executa dentro ou fora de ciclo; snapshot dos passos, esperados e complexidade; resultado por passo e geral; autosave; pausar/retomar; reprovação exige resultado obtido; aviso sem evidência não bloqueia; falha permite finalizar sem demais passos mediante justificativa; edição finalizada exige justificativa e preserva original; reteste cria nova execução.
## Modelo lógico candidato
TestExecution, ExecutionSnapshot, TestStepExecution, ExecutionHistory. Entidades propostas, não schema físico aprovado.
## Interface
Fila, executor, histórico. Aplicar padrões globais de UX e autorização.
## CA-EXEC-01 — Critérios de aceite
Alterar cenário não altera execução antiga; avulsa não afeta ciclo; falha prevalece; edição registra antes/depois; reteste não sobrescreve.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Tratamento de passos ignorados e exceções de override detalhados em WORKFLOWS.
