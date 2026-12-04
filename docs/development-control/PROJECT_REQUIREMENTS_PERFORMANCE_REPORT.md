# Etapa 04 — Performance local

Em 04/12/2026, 20 contas sintéticas com perfil Visualizador e vínculo vigente consultaram um projeto com um módulo e 48 requisitos. Execução no Windows, PostgreSQL descartável 17.12, Node.js 24.22.3, Next.js compilado e NestJS em loopback. O host informou Intel Core i5-12400F e 12,7 GB de RAM. Após aquecimento de 20 chamadas por operação, cada operação teve cinco rodadas de 20 chamadas simultâneas com sessão já estabelecida. As latências incluem autorização contextual, BFF, NestJS e PostgreSQL.

| Consulta | Amostras | P50 (ms) | P95 (ms) | P99 (ms) | Erros |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lista de projetos | 100 | 53 | 70 | 71 | 0 |
| Detalhe do projeto | 100 | 52 | 63 | 64 | 0 |
| Lista de módulos | 100 | 53 | 68 | 68 | 0 |
| Lista de requisitos | 100 | 47 | 64 | 65 | 0 |
| Detalhe de requisito | 100 | 43 | 57 | 57 | 0 |
| Matriz de rastreabilidade | 100 | 48 | 64 | 65 | 0 |

O cenário medido passou, com maior P95 de 70 ms para a meta de 500 ms. As seis séries somaram 600 amostras úteis. A [suíte](../../tests/projects/projects.perf.ts) emite o JSON `QA_PROJECTS_BENCH` e verifica latência e erros por rota. O [executor](../../tests/projects/run-local.ps1) usa a opção `-Performance` e descarta a base ao terminar.

CA-PRJ-17 permanece parcialmente verificado. Faltam séries dedicadas a membros, histórico, custo isolado da autorização, matriz vazia, consulta seletiva, página profunda e alta cardinalidade. O cenário medido também carece de perfil de CPU/memória por serviço, plano de consulta sob carga, escrita concorrente e carga sustentada. A execução ampliada exigia nova permissão de loopback, que foi recusada. HOM-12 permanece aberto.
