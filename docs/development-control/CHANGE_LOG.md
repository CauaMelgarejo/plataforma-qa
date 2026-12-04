# Registro de alterações

## 04/12/2026 — Gate inicial da Etapa 03

- Registrada a aprovação das 40 decisões e a autorização de implementação condicionada. TASK-SEC-00 permanece bloqueada pelas três decisões específicas documentadas.
- Atualizados o modelo documental Prisma/SQL, contratos REST, matriz, fluxos, plano de testes e inventário de telas para refletir unicidade de equipes ativas, proteção da última administração e privacidade da validação pública do convite.
- Validado um rascunho Prisma e gerado um diff de DDL sem aplicar migrations. Realizado microteste local de Argon2id. Suítes e auditoria de aplicação permanecem pendentes.
- A alteração deste gate é documental. Após decisão humana, fechar GATE-SEC-01 a 03 e reavaliar o pré-requisito de início. [Evidências e responsáveis](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

## 04/12/2026 — Reteste e lote de dados

- Registradas as três decisões complementares, fechado o gate inicial e iniciada a implementação.
- Criadas e validadas a migration de identidade com 13 entidades, a restrição parcial de nomes ativos e a suíte de integração de esquema. PostgreSQL descartável e 3 de 3 testes aprovados. A segunda aplicação não encontrou migrations pendentes.

## 04/12/2026 — Integração, remediação e entrega local

- Integrados 40 contratos, 12 rotas web, identidade, autorização central, administração, auditoria, BFF e tema global.
- Corrigidos o fuso da conexão PostgreSQL, atestação de contrato CSRF, correlação de auditoria e tratamento de identidade em requisições sem corpo.
- Verificados 115 testes e publicados somente no workspace os relatórios de implementação, testes, auditoria, remediação e matriz. Aceite humano pendente.

## 04/12/2026 — Consolidação documental da Etapa 04

- Consolidado DEC-PRJ-01 a DEC-PRJ-30 e registrado o detalhamento de arquitetura, dados, autorização, API, UX, auditoria, testes e aceite.
- Atualizados os documentos oficiais, os registros de aprovação, rastreabilidade, riscos e progresso. O estado continua aguardando aprovação técnica e autorização de implementação.

## 04/12/2026 — Autorização condicionada e gate inicial da Etapa 04

- Registradas RT-PRJ-01 a RT-PRJ-26, a matriz complementar e os 25 critérios aprovados. Conciliados autorização, ciclos de vida, hierarquia e contrato documental com o anexo.
- Validada a compilação do schema candidato em arquivo temporário e gerado DDL sem aplicação. O gate foi classificado como bloqueado. Sem alteração executável da Etapa 04.

## 04/12/2026 — Aprovação complementar e reteste da Etapa 04

- Registrados GATE-PRJ-01 a GATE-PRJ-04, detalhada a prova excepcional de recuperação e atualizado o candidato para 51 operações REST e 11 entidades novas.
- Validados schema temporário com 24 modelos e oito casos sintéticos de prova Ed25519. Gate mantido bloqueado exclusivamente quanto à fonte das concessões especiais de GATE-PRJ-03. Parecer anterior preservado.

## 04/12/2026 — Projetos e Requisitos sob RBAC

Registrada a aprovação do RBAC e liberado o gate técnico para implementação. Acrescentados nove modelos, 47 operações, rotas de projeto e requisitos, testes e trilhas locais. A migration e o código parcial de autoridade anteriores foram preservados como evidência. [Relatório](PROJECT_REQUIREMENTS_IMPLEMENTATION_REPORT.md)
