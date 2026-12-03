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
