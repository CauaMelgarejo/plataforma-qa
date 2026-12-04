# Etapa 04 — Correções da auditoria e retestes

| Achado da revisão independente | Alteração | Retestes e resultado |
| --- | --- | --- |
| P2 — Restrições por página no seletor e na ordem | Paginação no seletor de módulos; âncoras para ordenar módulos, regras e critérios além da página atual; atualização das listagens após mutações. | Typecheck, build Webpack e suíte PRJ/REQ passaram. A suíte percorre a árvore, itens e revisão em HTTP. O percurso de teclado entre páginas ainda precisa de prova integral. |
| P2 — Alcance ausente nas transições da trilha | Classificação reutilizável em arquivamento, reativação e transferência de principal e nos eventos de arquivar/reativar requisito. | Backend e contrato passaram. Os fluxos HTTP de arquivo e reativação passaram no reteste com PostgreSQL. O inventário de metadados por família e rollback permanece parcial em CA-PRJ-15. |
| P3 — Expectativas históricas divergentes | Inclusão de seções vigentes nos documentos de controle e do resultado por critério. | Revisão de 28 identificadores preservados e de 47 caminhos/métodos vindos do OpenAPI. |

O histórico de decisões e a evidência dos modelos anteriores permanecem disponíveis. [Auditoria](PROJECT_REQUIREMENTS_AUDIT_REPORT.md) · [Resultados](PROJECT_REQUIREMENTS_TEST_REPORT.md)
