# Questões em aberto

| ID | Questão | Proposta ou ação | Momento |
|---|---|---|---|
| PEN-FUND-01 | O gate inicial do plano existente prevê schema, contratos e permissões detalhados. O prompt atual limita a fundação. | Aprovar o pacote documental da fundação com contrato de saúde, política HTTP e Prisma sem modelo de domínio. Alternativa: revisar separadamente o detalhamento funcional antes do GATE 02. | Resolvida. GATE 01 aprovado em 03/12/2026. |
| PEN-FUND-02 | Há checkout Git oficial? | Usá-lo se existir. Em caso de pasta inicial confirmada, autorizar inicialização local como tarefa da fundação. | Antes de alterar Git |
| PEN-FUND-03 | Qual PostgreSQL isolado pode ser usado? | Instância local autorizada ou serviço efêmero em CI. Versão proposta PostgreSQL 17.12. Registrar indisponibilidade local separadamente de qualquer evidência futura de CI. | Resolvida para a Etapa 01. Prova local em banco PostgreSQL 17.12 descartável. |
| PEN-FUND-04 | Recorte e aceite dos indicadores básicos da 1.0 e origem do evento de disponibilização ao QA | Aprovar os eventos nos módulos de origem. Indicadores completos e Kanban seguem nas entregas previstas. | Antes dos módulos afetados |
| PEN-FUND-05 | O plano atual omite Design System na sequência e usa homologação tanto como marco quanto como funcionalidade. | Confirmar Design System como Etapa 02 e tratar homologação 1.0 como processo de aceite. Relatórios de homologação seguem em 1.2. | Antes das respectivas etapas |
| PEN-FUND-06 | Atividade automática de reteste na 1.0 e área de trabalho/notificações gerais na 1.1 | Especificar a fila de reteste no seu gate funcional e manter a área geral na 1.1. | Antes de RET |
| PEN-FUND-07 | Detalhes de domínio ainda propostos | Resolver antes dos respectivos módulos a combinação Dev+QA, permissões granulares, estados, coortes, calendário, SLA e identidade visual. | Antes dos módulos afetados |

PEN-001 hospedagem, PEN-002 implantação, PEN-003 separação física dos ambientes, PEN-004 armazenamento definitivo e PEN-005 retenção de evidências seguem abertas. A retenção aprovada de 30 dias é de backups. [Registro oficial](../06-development/DECISIONS.md).


## Atualização após GATE 04

O responsável confirmou a sequência da Etapa 02 — Design System em PEN-FUND-05 e autorizou seu planejamento. A distinção entre a homologação operacional e o módulo de emissão de relatórios continua para decisão no gate funcional aplicável. As decisões de tema, base visual e critérios de acessibilidade constam do [plano da Etapa 02](DESIGN_SYSTEM_PLAN.md).

## Decisões de planejamento — Etapa 02

Aprovar identidade provisória e tipografia, comportamento de tema, seleção de P1, modo de catálogo e dependências candidatas, além dos critérios CA-DS-01 a CA-DS-07. A relação detalhada está no [plano da Etapa 02](DESIGN_SYSTEM_PLAN.md).

## Revisão técnica final — Etapa 03

As 30 decisões aprovadas estão consolidadas. Permanecem para decisão técnica os tópicos de implementação da revisão DEC-SEC-30, incluindo segurança da origem lógica, parâmetros complementares, modelo concorrente, bootstrap e transporte. PEN-001 a PEN-005 continuam abertas. [Registro de decisões pendentes](AUTH_SECURITY_TECHNICAL_REVIEW.md#decisões-técnicas-para-aprovação-final)

Após a confirmação de RT-SEC-01 a RT-SEC-10, as escolhas impeditivas para início são GATE-SEC-01 (predicado de última administração efetiva), GATE-SEC-02 (resposta de convites delegados) e GATE-SEC-03 (fonte autorizada do corpus local). [Dossiê de decisão](AUTH_SECURITY_TECHNICAL_REVIEW.md#decisões-que-bloqueiam-o-gate)

O reteste resolveu GATE-SEC-01 a GATE-SEC-03 para implementação com fixtures. A aquisição integral do corpus depende de autorização específica e armazenamento dimensionado. Na avaliação, C: dispunha de 57,9 GiB. Essa capacidade não cobre com margem a combinação dos originais, staging e índice no intervalo estimado. [Estimativa e política](AUTH_SECURITY_POLICIES.md#avaliação-de-aquisição-do-corpus--04122026)

## Pendências após o aceite humano da Etapa 03

PEN-001 a PEN-005 seguem abertas. A homologação operacional possui trilha central de evidências. A seleção e a homologação da base real de senhas são obrigatórias antes da utilização operacional. O corpus integral segue sem autorização de download, e o uso de API externa depende de aprovação específica. As verificações locais autorizadas estão no quadro da Etapa 03. [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md) · [Verificações locais](TASK_BOARD.md#verificações-locais-remanescentes-da-etapa-03)

## Decisões pendentes da Etapa 04

D-PRJ-01 a D-PRJ-05 e D-REQ-01 a D-REQ-02 foram conciliadas com DEC-PRJ-01 a DEC-PRJ-30 e RT-PRJ-01 a RT-PRJ-26. O gate inicial permanece bloqueado em GATE-PRJ-01 a 04: procedimento de recuperação, elegibilidade do responsável nas transições, atribuições granulares remanescentes e tratamento de prioridade omitida. Os 25 critérios complementares e a matriz do anexo estão aprovados. PEN-001 a PEN-005 permanecem abertas. [Deliberações específicas](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#deliberações-específicas-para-liberar-os-lotes)

### Deliberação residual após a aprovação complementar

GATE-PRJ-01, GATE-PRJ-02 e GATE-PRJ-04 foram conciliados no reteste. GATE-PRJ-03 aprovou os predicados das três ações especiais. Resta decidir **quem emite e revoga as concessões expressas** para designação, delegação por ação e restrições globais de projeto. A proposta mantém o responsável pelo produto como emissor por registro assinado e nominativo, separado da recuperação. Nenhuma aprovação adicional é solicitada para as demais regras. [Decisão pendente](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#ponto-único-para-deliberação)

### Revisão de escopo proposta para PRJ/REQ

A decisão mais recente do modelo anterior aprovou o responsável pelo produto como emissor/revogador nominativo das três autoridades especiais. A revisão de escopo agora propõe retirar tais autoridades do novo domínio. As deliberações atuais são a aprovação da matriz RBAC, do alcance global de ADM em PRJ/REQ, da uniformidade de perfis entre projetos vinculados e da transição segura. Os demais assuntos mantêm sua trilha. [Proposta RBAC](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

## Etapa 04 — questões substituídas e pendências de aceite

Questões antigas sobre assinatura, autoridade concedente, delegação, revogação e consumo ficaram substituídas pelo RBAC aprovado em 04/12/2026. As entradas anteriores registram as decisões históricas. O aceite humano concedido em 04/12/2026 preserva as [lacunas técnicas](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) e as pendências transversais. As decisões específicas de escopo, autorização, ciclo de vida e rastreabilidade de CASE estão no [plano da Etapa 05](STAGE_05_TEST_CASES_PLAN.md#decisões-para-aprovação).

## Etapa 05.1 — evidências futuras

O recorte de CASE está consolidado e aguarda aceite. A cobertura validada, a captura imutável de dados do cenário e a guarda de execução continuam dependentes de EXEC. A verificação assistiva real e o desempenho no gate Nível 4 mantêm os marcos anteriores. [Entrega](STAGE_05_TEST_CASES_PLAN.md#entrega-local-do-lote-051)

## Bloqueio de migração para dois perfis

O complemento aprovou a atribuição nominal para exceções e Visualizador como perfil inicial por convite, salvo atribuição expressa de QA por usuário autorizado. A consulta nominal em modo somente leitura confirmou 19 contas fictícias pendentes. Uma tem QA + DEV, uma não tem perfil e possui ALLOW de convites e 17 não têm perfil nem exceção. A proposta foi apresentada ao responsável. A confirmação dos destinos e das desativações sugeridas precede o corte transacional. [Inventário e diferenças](DECISION_LOG.md#pré-condição-de-migração)

**Resolução local em 08/12/2026.** As 19 contas fictícias foram desativadas conforme autorização. O bloqueio local foi resolvido e a demonstração passou para a política aprovada. A análise de exceções de eventuais outras bases e as pendências operacionais permanecem fora deste corte. [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)
