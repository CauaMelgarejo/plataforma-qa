# Etapa 04 — Projetos e Requisitos

**Data:** 04/12/2026. **GATE inicial revisado:** aprovado para implementação do RBAC local. **Aceite da entrega:** aguarda decisão humana.

## Gate e decisões

A aprovação substituiu a exigência de autoridades assinadas, consumo de autorização de uso único, delegação granular, concessões/restrições individuais, restrições globais de projeto, autoridade concedente e predicado composto de gestor efetivo. Os bloqueios anteriores nessas áreas foram classificados como substituídos. As decisões históricas, o complemento anterior e as oito verificações sintéticas permanecem no registro. A matriz aprovada, a integridade de escopo, o plano de migration e a compatibilidade com a identidade liberaram o gate revisado. [Registro de substituições](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md#aprovação-do-rbac-e-substituições--04122026) · [Revisão técnica do gate](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-do-gate-revisado-para-rbac)

Foram preservados os demais requisitos de autenticação, Argon2id, consulta offline de comprometimento, convites, resposta 202 uniforme, recuperação de senha, sessões, revogação, desativação, última administração efetiva, DENY de identidade, auditoria, BFF e CSRF. A administração de identidade passou a verificar se a desativação viola a responsabilidade principal de um projeto ativo.

## Reaproveitamento e alterações

| Decisão | Estruturas |
| --- | --- |
| Reutilizar | Entidades e catálogo global de identidade, Design System, autenticação, sessões, trilha AuditLog e utilitários de transporte. |
| Adaptar | Serviços de domínio PRJ/REQ, revisões, árvore, DTOs, requisitos e itens, administração na desativação, BFF, navegação e telas do rascunho. |
| Substituir | Resolução de autorização pela matriz central de seis perfis e vínculo; recuperação excepcional por ação auditada do ADM efetivo. |
| Retirar do escopo | Tabelas, caminhos e interfaces de concessão, delegação, restrições, autoridade especial, assinatura e uso único. |
| Preservar como evidência | SQL anterior e rascunho do serviço de autoridade; decisões e gates históricos. |

A migration candidata foi consolidada antes da primeira aplicação conhecida em base descartável. O autor do rascunho confirmou que o SQL anterior só passou por validação/geração/diff. A instância anterior de identidade continuou fora da execução. O inventário se limita aos ambientes locais autorizados e ao histórico disponível. [SQL histórico](evidencias/projects/20261204000200_projects_requirements.pre-rbac.sql.txt) · [Rascunho de autoridade](evidencias/etapa04/codigo-parcial/project-authority.service.ts.txt)

O SHA-256 conferido do SQL anterior é `53BBD05FB86172D55DAA41F77280CA6EBCCDC32469BC8C9824F36F311BD1C6D6`.

## Modelo, API e interfaces

- O Prisma contém 22 entidades, 13 da identidade e nove da Etapa 04. O SQL preserva FK composta de escopo, unicidade parcial, ordem, revisões e histórico append-only. [Modelo físico](PROJECT_REQUIREMENTS_DATA_MODEL.md)
- O OpenAPI contém 47 operações de PRJ/REQ: 17 de projeto/árvore, dez de membros/equipes/recuperação e 20 de requisitos, itens, histórico e matriz. [Operações e evidência](PROJECT_REQUIREMENTS_COVERAGE_MATRIX.md)
- O NestJS resolve os seis perfis sob uma matriz central. ADM tem alcance de plataforma; os demais precisam de vínculo individual vigente. Equipes e indicação organizacional de gestor não conferem acesso. [Matriz vigente](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md#política-vigente--rbac-aprovado-em-04122026)
- A interface abrange lista e cadastro de projetos, detalhe e ciclo de vida, membros, equipes, árvore hierárquica, requisitos, regras e critérios estruturados, histórico, rastreabilidade e recuperação. A recuperação exige justificativa e revisão, mantém o arquivo e separa a reativação. [Inventário atualizado](PROJECT_REQUIREMENTS_UI_INVENTORY.md)

As principais alterações estão nos serviços e controladores de `apps/api/src/projects` e `apps/api/src/requirements`, na guarda de desativação de `apps/api/src/administration`, no schema e migration Prisma, no OpenAPI e tipos de `packages/contracts`, no BFF, nas rotas e componentes `apps/web/src/features/projects`, nas suítes locais e nos documentos de controle. A Etapa 04 reutiliza as dependências já presentes na base de trabalho, incluindo axe-core do Design System.

## Verificação e parecer

[Testes e regressões](PROJECT_REQUIREMENTS_TEST_REPORT.md) · [Matriz individual dos 28 critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) · [Auditoria independente](PROJECT_REQUIREMENTS_AUDIT_REPORT.md) · [Performance](PROJECT_REQUIREMENTS_PERFORMANCE_REPORT.md)

A matriz registra nove critérios verificados no recorte local e 19 parcialmente verificados por dependências futuras ou cobertura incompleta. O parecer técnico é favorável à implementação do RBAC local com essas ressalvas, com submissão para avaliação humana e sem encerramento automático do aceite.

O risco operacional inclui o alcance global de perfis funcionais em todos os vínculos de uma conta, a contenção de escritas concorrentes sob a trava de integridade, a evidência assistiva ainda pendente, a diferença entre loopback e topologia definitiva, e as integrações futuras. A matriz conserva as lacunas verificadas.

PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022, CA-DS-05, os 20 cenários assistivos, a homologação da base real de senhas comprometidas, as verificações remanescentes da Etapa 03 e as dependências de CASE, EXEC, arquivos e exportações permanecem em acompanhamento. A execução ocorreu no recorte local. A Etapa 05 permanece fora desta entrega.
