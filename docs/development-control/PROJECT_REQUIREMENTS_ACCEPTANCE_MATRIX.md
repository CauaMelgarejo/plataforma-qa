# Etapa 04 — Matriz de aceite RBAC

Avaliação técnica local de 04/12/2026. O [aceite humano com ressalvas](APPROVALS.md#aceite-humano-da-etapa-04--04122026) mantém os nove critérios verificados e os 19 parcialmente verificados. Os identificadores do [registro histórico](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) foram mantidos. Consulte a [cobertura de operações](PROJECT_REQUIREMENTS_COVERAGE_MATRIX.md) e os [resultados executados](PROJECT_REQUIREMENTS_TEST_REPORT.md) para distinguir casos dinâmicos de inspeção de código.

| Critério | Situação técnica | Evidência e limite |
| --- | --- | --- |
| CA-PRJ-01 | Parcialmente verificado | Árvore, revisão, consultas e bloqueios de escrita no recorte PRJ. O bloqueio de novas execuções depende de EXEC. |
| CA-REQ-01 | Parcialmente verificado | Matriz, estado ativo/arquivado e histórico na suíte de projetos. Integração bidirecional e cardinalidade real dependem de CASE. |
| CA-ACL-01 | Parcialmente verificado | Unidade da matriz RBAC, escopo e 403/404 com sessões reais pelo BFF. Exportações, arquivos e CASE/EXEC requerem validação quando entregues. |
| CA-PRJ-02 | Parcialmente verificado | Criação HTTP e atribuição inicial verificada no fluxo de projetos. Faltou prova de navegador de todas as variantes de entrada. |
| CA-PRJ-03 | Parcialmente verificado | Unicidade/estabilidade e concorrência de nomes no PostgreSQL. Falta série concorrente dedicada à alocação de todos os códigos visuais. |
| CA-PRJ-04 | Verificado | Sessão real perde acesso após encerramento do vínculo. Histórico de vínculo é mantido e unicidade de vigente é física. |
| CA-PRJ-05 | Verificado no recorte local | Bloqueios de desativação e desligamento do principal ativo na integração, proteção histórica do último ADM e transferência após validação de vínculo. Indicação de gestor é organizacional. |
| CA-PRJ-06 | Verificado | Fluxo de equipe e integrante sem vínculo individual testa associação sem acesso derivado. |
| CA-PRJ-07 | Verificado | Tabela de perfis e união em unidade e alteração de função com a mesma sessão via BFF. Autoridade operacional não deriva da indicação de gestor. |
| CA-PRJ-08 | Parcialmente verificado | Isolamento, 404 e alcance global do ADM exercitados; não há prova dinâmica de todos os caminhos e cursores cruzados. |
| CA-PRJ-09 | Verificado | Arquivamento e recuperação preservam consulta e estado; tentativa de escrita funcional retorna 409. |
| CA-PRJ-10 | Parcialmente verificado | Recuperação e reativação separadas, com revisão e elegibilidade, em HTTP. Falta comprovação dinâmica de todas as combinações de módulo e requisito. |
| CA-PRJ-11 | Parcialmente verificado | Duplicidade entre irmãos coberta no banco e hierarquia em HTTP. Limites, arquivamento e variações de nível precisam de bateria dedicada. |
| CA-PRJ-12 | Parcialmente verificado | API usa revisão e escopo. Interface passou a selecionar âncora em página diferente. Falta prova E2E integral da ordenação entre páginas por teclado. |
| CA-PRJ-13 | Parcialmente verificado | Parentesco e ciclo por HTTP, reforçados pelo escopo físico. Falta teste dedicado de duas mudanças concorrentes que isoladas seriam válidas. |
| CA-PRJ-14 | Parcialmente verificado | Revisão vencida por HTTP e concorrência de unicidade em PostgreSQL. Combinações de corrida por arquivo/movimento ainda não verificadas individualmente. |
| CA-REQ-02 | Parcialmente verificado | Cadastro sem critério, prioridade padrão e vínculos entre projetos exercitados. Seletor paginado corrigido, com cobertura específica de navegador ainda pendente. |
| CA-REQ-03 | Parcialmente verificado | Criação de regra e histórico em HTTP. Falta prova integral de edição e identificação cruzada para a família de itens. |
| CA-REQ-04 | Parcialmente verificado | Criação posterior de critério exercitada. Ordenação usa âncora e revisão, com lacuna no reteste de teclado entre páginas. |
| CA-REQ-05 | Verificado | Histórico consultado em HTTP e UPDATE/DELETE rejeitados pela proteção append-only em PostgreSQL. Eventos recebem ator e correlação. |
| CA-REQ-06 | Parcialmente verificado | Arquivamento preserva histórico e remove linha do denominador ativo. Falta a prova integral de reativação e rejeição por perfil nas várias transições. |
| CA-REQ-07 | Parcialmente verificado | Listas, visualização de arquivados, filtros e serialização exercitados em fluxos seletivos. Falta cruzar todas as combinações de contexto, filtro e cursor em navegador. |
| CA-REQ-08 | Verificado | A matriz retorna cobertura indisponível (N/D) e usa o conjunto ativo nos filtros. Cobertura quantitativa depende de CASE. |
| CA-PRJ-15 | Parcialmente verificado | Logs e histórico transacionais, role de runtime limitada e escopo de auditoria nas transições sensíveis. Falta comprovação de todos os metadados por família e cenários de rollback. |
| CA-PRJ-16 | Parcialmente verificado | Verificação Chromium inicial de teclado, largura e axe nos temas claro e escuro. Falta cobertura integral das telas, falhas, foco e leitor real. CA-DS-05 continua parcial. |
| CA-PRJ-17 | Parcialmente verificado | Cenário inicial de leitura em loopback com 20 sessões no relatório de performance. Página profunda, seletividade e alta cardinalidade seguem pendentes. |
| CA-PRJ-18 | Verificado no recorte local | 122 casos anteriores reexecutados, com isolamento das quotas de identidade; lint, tipagem, contrato e builds descritos no relatório. |
| CA-PRJ-19 | Verificado no recorte local | Revisão de escopo, 47 operações, nove entidades novas e ausência de endpoints de concessão excepcional de PRJ/REQ, CASE/EXEC, arquivos e exportações. |
