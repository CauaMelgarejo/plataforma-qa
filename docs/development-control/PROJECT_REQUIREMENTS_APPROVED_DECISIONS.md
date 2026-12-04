# Etapa 04 — Decisões aprovadas

**Data:** 04/12/2026. O responsável pelo produto aprovou as 30 definições abaixo e autorizou análise, revisão e atualização documental. A aprovação técnica do detalhamento e a autorização de implementação são decisões posteriores. Os IDs `D-PRJ-*` e `D-REQ-*` identificam perguntas do plano inicial. Os IDs `DEC-PRJ-*` abaixo identificam decisões oficiais. RN e CA existentes mantêm seus próprios identificadores. [Plano inicial](PROJECTS_REQUIREMENTS_PLAN.md) · [Aprovações](APPROVALS.md)

| Decisão | Regra aprovada | Questão do plano inicial | Rastreio oficial |
|---|---|---|---|
| DEC-PRJ-01 | Aprovar os campos propostos para cadastro de projetos. | D-PRJ-03 | RN-PRJ-01 |
| DEC-PRJ-02 | O responsável principal será obrigatório. | D-PRJ-03 | RN-PRJ-01 |
| DEC-PRJ-03 | O código do projeto será único e imutável após criação. | D-PRJ-03 | RN-PRJ-01 |
| DEC-PRJ-04 | Não permitir nomes iguais entre projetos ativos. | D-PRJ-03 | RN-PRJ-01 |
| DEC-PRJ-05 | Permitir cor e ícone personalizados. | D-PRJ-03 | RN-PRJ-01 |
| DEC-PRJ-06 | O criador receberá automaticamente vínculo de gestor do projeto. | D-PRJ-01 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-07 | Aprovar a matriz inicial de permissões por projeto. | D-PRJ-02 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-08 | Exigir vínculo vigente para acesso aos dados do projeto, inclusive para ADM. | D-PRJ-01 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-09 | Impedir que um projeto ativo fique sem gestor efetivamente autorizado. | D-PRJ-01, D-PRJ-05 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-10 | O vínculo de uma equipe não concederá acesso automaticamente aos seus integrantes. Exigir autorização individual. | D-PRJ-01, D-PRJ-02 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-11 | Permitir concessões e restrições individuais por projeto. | D-PRJ-02 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-12 | Líderes poderão delegar somente permissões dentro da autoridade expressamente autorizada. | D-PRJ-02 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-13 | Preservar histórico de vínculos encerrados. | D-PRJ-01, D-PRJ-05 | RN-PRJ-01, RN-ACL-01 |
| DEC-PRJ-14 | Limite de profundidade configurável individualmente por projeto, inicialmente em dez níveis. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-15 | Módulos raiz correspondem ao nível 1. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-16 | Permitir nomes iguais em módulos de pais diferentes, bloqueando duplicidade entre irmãos ativos. | D-PRJ-03, D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-17 | Permitir movimentação de módulos dentro do mesmo projeto. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-18 | Proibir movimentação de módulos entre projetos. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-19 | Permitir ordenação manual dos módulos. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-20 | Bloquear arquivamento de módulos com descendentes ativos até que sejam tratados. | D-PRJ-04, D-PRJ-05 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-21 | Bloquear redução do limite abaixo da profundidade existente. | D-PRJ-04 | RN-PRJ-01, CA-PRJ-01 |
| DEC-PRJ-22 | Permitir requisitos diretamente no projeto, sem módulo associado. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-23 | Cadastrar regras de negócio e critérios de aceite como itens estruturados independentes. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-24 | Exigir título e descrição para cada requisito. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-25 | Não exigir critério de aceite no cadastro inicial. Permitir preenchimento posterior. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-26 | Utilizar prioridades Baixa, Média, Alta e Crítica. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-27 | Utilizar somente estados Ativo e Arquivado nesta etapa. | D-REQ-01, D-PRJ-05 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-28 | Registrar histórico de alterações relevantes com autor, data e valores anteriores. | D-REQ-01 | RN-REQ-01, CA-REQ-01 |
| DEC-PRJ-29 | Permitir reativação de projetos, módulos e requisitos arquivados por usuário autorizado, com auditoria. | D-PRJ-05, D-REQ-01 | RN-PRJ-01, RN-REQ-01 |
| DEC-PRJ-30 | Apresentar cobertura como N/D até a implementação do módulo de cenários. Manter requisitos arquivados fora do denominador ativo. | D-REQ-02 | RN-REQ-01, CA-REQ-01 |

## Campos e autorizações aprovados

Nome, código/sigla e responsável principal são obrigatórios. Descrição, equipes, cor e ícone são opcionais. Membros são vinculados conforme necessidade. Profundidade começa em dez. Situação é ativa ou arquivada. Autoria e datas de criação/atualização são automáticas. O criador recebe vínculo de gestor. Limites de texto, normalização, paleta de ícones e validações técnicas são detalhados como candidatos. [Modelo](PROJECT_REQUIREMENTS_DATA_MODEL.md)

A criação é global para ADM e LQA. As leituras de projeto, requisitos, histórico e matriz são para os seis perfis autorizados. Editar/arquivar projeto, gerir membros/permissões, mover/arquivar módulos e arquivar requisitos admitem ADM, LQA e LD conforme vínculo e autorização. Criar/editar módulo ou requisito admite ADM, LQA, QA e LD. Gestão de permissões por líderes é limitada à autoridade expressa. Reativação, ordenação, configuração de profundidade, vínculo de equipes e operações não individualizadas mantêm a política de negação por padrão até a aprovação das respectivas capacidades. [Matriz](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md)

## Mudanças em relação ao plano inicial

- D-PRJ-01/02 agora têm vínculo individual obrigatório inclusive para ADM, gestor inicial, preservação de gestor efetivo, associação de equipe sem concessão de acesso e matriz inicial de operações aprovada. Capacidades essenciais e limites concretos de delegação seguem para deliberação técnica.
- D-PRJ-03/04 agora têm responsável principal obrigatório, código imutável, unicidade de nome ativo, metadados visuais opcionais, limite por projeto, ordenação explícita, reposicionamento intraprojeto e conflitos entre irmãos ativos.
- D-PRJ-05 agora contempla reativação autorizada e auditada de projetos, módulos e requisitos. Os casos de borda de guarda do gestor, pai arquivado e trabalho ativo têm propostas documentadas.
- D-REQ-01/02 agora têm itens estruturados, título e descrição obrigatórios, quatro prioridades, dois estados, critério de aceite opcional no cadastro e histórico com valores anteriores. A cobertura permanece N/D até CASE e o requisito arquivado fica fora do denominador ativo.

Os três critérios oficiais CA-PRJ-01, CA-REQ-01 e CA-ACL-01 permanecem com seus escopos originais. Os outros 25 critérios são complementares propostos. [Critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) · [Deliberações pendentes](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md)

## Autorização definitiva condicionada — 04/12/2026

O responsável confirmou DEC-PRJ-01 a DEC-PRJ-30 e aprovou RT-PRJ-01 a RT-PRJ-26. Aprovou também a matriz inicial e complementar especificada na seção 14 da autorização e os 25 critérios complementares, preservando CA-PRJ-01, CA-REQ-01 e CA-ACL-01. G04-01 a G04-04 estão fechados como deliberações das diretrizes expressamente publicadas. A liberação técnica dos lotes ainda exige o cumprimento da condição expressa da autorização, incluindo revisão satisfatória, dependências impeditivas resolvidas e evidência de progresso. Questões de execução sem autorização específica não foram tratadas como novas decisões do responsável.

| Definição | Regra aprovada | Grupo |
|---|---|---|
| RT-PRJ-01 | Uma mesma conta deverá possuir todas as capacidades essenciais de gestor efetivo. | G04-01 |
| RT-PRJ-02 | Exigir designação formal de gestor, além das permissões efetivas. | G04-01 |
| RT-PRJ-03 | Bloquear atomicamente a criação de projeto quando não for possível estabelecer um gestor efetivo. | G04-01 |
| RT-PRJ-04 | Restrições globais aplicáveis deverão prevalecer sobre concessões contextualizadas. | G04-01 |
| RT-PRJ-05 | A matriz complementar de permissões apresentada ao responsável está aprovada. | G04-01 |
| RT-PRJ-06 | Bloquear arquivamento de projetos com execuções ativas quando EXEC estiver disponível. | G04-02 |
| RT-PRJ-07 | Exigir transferência do responsável principal antes de sua desativação quando possuir projetos ativos. | G04-02 |
| RT-PRJ-08 | Bloquear alterações ordinárias de membros em projetos arquivados. | G04-02 |
| RT-PRJ-09 | Permitir recuperação administrativa excepcional de projeto arquivado sem gestor, mediante autorização específica e auditoria. | G04-02 |
| RT-PRJ-10 | Bloquear reativação quando houver conflito de nome. | G04-02 |
| RT-PRJ-11 | Bloquear arquivamento de módulos com requisitos ativos até que sejam movidos ou arquivados. | G04-02 |
| RT-PRJ-12 | Exigir que o módulo pai esteja ativo para reativar um submódulo. | G04-02 |
| RT-PRJ-13 | Exigir módulo ativo para reativar requisito vinculado a ele. | G04-02 |
| RT-PRJ-14 | Definir 30 níveis como teto máximo configurável, mantendo dez como padrão. | G04-03 |
| RT-PRJ-15 | Considerar módulos arquivados na validação do limite de profundidade. | G04-03 |
| RT-PRJ-16 | Normalizar nomes para comparação sem distinção de maiúsculas e minúsculas e sem espaços nas extremidades. | G04-03 |
| RT-PRJ-17 | Utilizar códigos visuais no formato exemplificado por ERP-MOD-0001 e ERP-REQ-0001, utilizando o código real do projeto. | G04-03 |
| RT-PRJ-18 | Utilizar sequências independentes por projeto e tipo de recurso, permitindo lacunas e proibindo reutilização. | G04-03 |
| RT-PRJ-19 | Utilizar revisão otimista para impedir perda silenciosa de alterações concorrentes. | G04-03 |
| RT-PRJ-20 | Manter histórico append-only, sem alteração dos registros históricos. | G04-03 |
| RT-PRJ-21 | Reutilizar o Design System sem implementar automaticamente os componentes adiados. | G04-04 |
| RT-PRJ-22 | Utilizar paginação por cursor, sem apresentar totais não calculados. | G04-04 |
| RT-PRJ-23 | Utilizar HTTP 404 para recursos invisíveis ao usuário e HTTP 403 para operações negadas sobre recursos visíveis. | G04-04 |
| RT-PRJ-24 | Aprovar os 25 critérios complementares, preservando os três oficiais. | G04-04 |
| RT-PRJ-25 | Manter critérios dependentes de CASE, EXEC e outros módulos parcialmente verificados até integração real. | G04-04 |
| RT-PRJ-26 | Exigir conclusão das verificações locais pertinentes da Etapa 03 antes de integrar a autorização contextual. | G04-04 |

Aprovação específica e auditoria são condições aprovadas da recuperação excepcional de projeto arquivado. A autorização ainda não identifica quem emite a autorização, quais atores podem usá-la ou qual é o procedimento. A guarda do último gestor, por sua vez, já tem conjunto mínimo aprovado na seção 15: conta ativa, vínculo vigente, designação formal e efetividade simultânea de consulta, edição, gestão de membros e gestão de política, sem restrições impeditivas. [Matriz operacional](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md) · [Resultado do gate técnico](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#gate-inicial--autorização-definitiva-condicionada)

## Aprovação complementar — reteste do gate inicial

O responsável aprovou as quatro deliberações abaixo. DEC-PRJ-01 a DEC-PRJ-30, RT-PRJ-01 a RT-PRJ-26 e os 28 critérios de aceite seguem registrados. A implementação continua condicionada à revisão satisfatória.

| ID | Assunto | Regra aprovada |
|---|---|---|
| GATE-PRJ-01 | Recuperação excepcional | O responsável pelo produto autoriza individualmente projeto arquivado, ADM efetivo executor, gestor destinatário, justificativa e validade. Uso único, auditoria e transação. A execução restaura a gestão e mantém o projeto arquivado. O destinatário deve ser gestor efetivo depois da ação. A reativação ordinária exige vínculo e autoridade próprios. |
| GATE-PRJ-02 | Responsável principal | Todo projeto ativo possui responsável ativo e vinculado. Bloquear desativação ou desvinculação sem transferência. Na reativação, regularização atômica é admissível com ambas as capacidades e sucessor ativo/vinculado. |
| GATE-PRJ-03 | Permissões granulares | Leitura de módulos vinculada à consulta de projeto. Designação por gestor efetivo com capacidade expressa e sem autodesignação. Seletores limitados à operação. Restrições globais por ADM efetivo com capacidade explícita. Delegação ordinária restrita a leitura e criação/edição de módulo e requisito, com capacidade correspondente e autoridade expressa. |
| GATE-PRJ-04 | Prioridade | Prioridade Média quando omitida na criação, preservando Baixa, Média, Alta e Crítica. Valor inválido explícito recebe erro de validação. Edição autorizada registra histórico. |

A autoridade expressa exigida em GATE-PRJ-03 está aprovada. O reteste distingue da regra funcional a definição de quem emite as concessões especiais que a materializam. [Reteste do gate](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Aprovação do RBAC e substituições — 04/12/2026

O responsável aprovou o modelo RBAC da seção 2, a revisão de critérios da seção 9 e as substituições da seção 7 da proposta. A autorização de implementação depende do reteste do gate e da consolidação segura da migration. A aprovação se limita ao escopo PRJ/REQ. [Proposta aprovada](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

| Decisão original | Decisão aprovada em substituição | Motivo | Requisito e critérios |
|---|---|---|---|
| DEC-PRJ-07/08 e RT-PRJ-05 | Seis perfis, união global de capacidades, ADM ativo com alcance transversal de projeto e vínculo individual vigente para não ADM | Reduz exceções e facilita administração. A ação permanece explícita na matriz. | RN-PRJ-01/RN-ACL-01, CA-PRJ-04/07/08, CA-ACL-01 |
| DEC-PRJ-09 e RT-PRJ-01/02/03 | Gestão indicada é organizacional. Projeto pode ficar sem gestor local. Preservar criação atômica com responsável ativo/vinculado e criador indicado. | ADM com alcance global mantém continuidade administrativa. | RN-PRJ-01/RN-ACL-01, CA-PRJ-02/04/05/14 |
| DEC-PRJ-11/12, RT-PRJ-04 e GATE-PRJ-03 com complemento | Retirar grants/DENY de projeto, delegação granular, restrições globais específicas de projeto e autoridades especiais. Matriz RBAC e vínculo são a política de projeto. | Encerrar exceções nominais e protocolos de concessão sem alterar identidade global. | RN-ACL-01, CA-PRJ-05/07/08, CA-ACL-01 |
| RT-PRJ-09 e GATE-PRJ-01 | ADM efetivo recupera gestão de projeto arquivado mediante justificativa, elegibilidade, revisão e auditoria atômica. Estado permanece arquivado. Reativação é ação separada. | Simplificar recuperação sem romper escopo ou histórico. | RN-PRJ-01/RN-AUD-01, CA-PRJ-09/10/14/15 |
| RN-ACL-01, CA-ACL-01 e matriz oficial | Aplicar isolamento para não ADM, com alcance explícito de ADM em PRJ/REQ. | Ajustar a regra do consumidor sem antecipar CASE, EXEC, arquivos ou exportações. | RN-ACL-01, CA-ACL-01 |
| DEC-SEC-03, RT-SEC-05, CA-SEC-13 | Manter motor central global e acrescentar ramo contextual de projeto. Preservar catálogo, ALLOW/DENY global e convites delegados. | Separar escopos sem regressão de identidade. | RN-ACL-01, CA-SEC-12 a 15, CA-PRJ-07/08 |

As regras GATE-PRJ-02 e GATE-PRJ-04 de responsabilidade e prioridade Média continuam aprovadas. PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022, CA-DS-05 e o histórico de 122 testes permanecem. Os bloqueios de emissão, concessão, revogação e consumo de autorizações especiais foram **substituídos pela mudança de escopo**. As funcionalidades removidas do desenho não integram a entrega.
