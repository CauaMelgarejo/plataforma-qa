# CASE — Cenários

## Recorte autorizado da Etapa 05.1

A Etapa 05.1 implementa cadastro, passos ordenáveis, edição tradicional ou BDD, aprovação, arquivamento, reativação em Rascunho, histórico, configurações por projeto e vínculos bidirecionais com requisitos. O QA pode aprovar seu próprio cenário. Edições relevantes e mudanças de vínculo exigem nova aprovação. Projetos arquivados permitem consulta autorizada e bloqueiam mutações ordinárias. A cobertura mede requisitos ativos com ao menos um vínculo vigente a cenário aprovado. A captura de snapshot e a execução ficam em EXEC. [Decisões, modelo e rastreio](../../development-control/STAGE_05_TEST_CASES_PLAN.md#consolidação-autorizada--etapa-051)

Entrega: MVP 1.0.
## RN-CASE-01 — Regras consolidadas
ID, título, descrição, projeto, módulo, classificação, prioridade, pré-condições, massa, responsável, status, datas, complexidade; passos ordenáveis com ação e esperado; BDD Dado/Quando/Então; próprio QA pode aprovar; não exigir versionamento manual; snapshot na execução.
## Modelo lógico candidato
TestCase, TestStep, ComplexityLevel. Entidades propostas, não schema físico aprovado.
## Interface
Lista, editor tradicional/BDD, detalhe. Aplicar padrões globais de UX e autorização.
## CA-CASE-01 — Critérios de aceite
QA autorizado cria e reordena passos; Dev não cria; edição posterior não altera snapshot de execução; cenário arquivado não executa.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Taxonomia detalhada e estados de cenário a validar.
