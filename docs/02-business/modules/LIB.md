# LIB — Biblioteca e suítes
Entrega: MVP 1.0.
## RN-LIB-01 — Regras consolidadas
Biblioteca central; duplicar entre projetos como cópia independente com vínculo de origem; suítes reutilizáveis agrupam cenários sem duplicar originais.
## Modelo lógico candidato
TestCase.sourceId, TestSuite, TestSuiteCase. Entidades propostas, não schema físico aprovado.
## Interface
Biblioteca, duplicação, suítes. Aplicar padrões globais de UX e autorização.
## CA-LIB-01 — Critérios de aceite
Alteração na origem não modifica cópia; acesso à origem respeita permissões; suíte permite seleção de casos.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Escopo de acesso à biblioteca e regras de atualização de suítes a detalhar.
