# Estratégia de testes e homologação

## Seleção por impacto e risco

A partir da Etapa 04, antes de alterar, identifique arquivos e funcionalidades afetados, dependências diretas e indiretas relevantes e risco. Selecione e execute os testes que cobrem a mudança e as regressões plausíveis. Amplie a cobertura progressivamente quando houver falhas, novos impactos ou incerteza sobre o alcance.

## Níveis de validação

| Nível | Aplicação | Verificações |
| --- | --- | --- |
| 0 — Documentação | Mudança exclusivamente documental | Consistência, links, referências e diff pertinentes. |
| 1 — Alteração isolada | Ajuste visual, componente isolado ou correção pequena | Verificações dos arquivos afetados e testes específicos. |
| 2 — Alteração funcional | Nova funcionalidade, endpoint ou regra de negócio | Unidade, integração e fluxos diretamente afetados, conforme o risco. |
| 3 — Alteração crítica | Autenticação, autorização, banco, concorrência ou componentes compartilhados | Testes do módulo e regressões relevantes das dependências. Amplie quando houver incerteza sobre o impacto. |
| 4 — Homologação | Encerramento de etapa, mudança estrutural ampla ou publicação de versão | Suíte completa, incluindo a baseline histórica, e quality gates aplicáveis. |

Em mudanças comuns, registre a alteração, arquivos, testes selecionados, resultados, riscos ou pendências e próxima atividade no controle existente. Preserve logs detalhados em artefatos locais quando necessário. Faça relatório completo no encerramento de etapa ou em incidente relevante.

Preserve controles de segurança e testes históricos. Registre falhas, bloqueios e casos não executados com seu estado real. Mantenha critérios abertos enquanto faltar evidência. As verificações obrigatórias de CI e os gates de publicação continuam aplicáveis.

## Cobertura e condições de homologação

Testes unitários de regras e métricas; integração com PostgreSQL, transações, migrations e armazenamento; E2E dos fluxos críticos; segurança de autorização e sessões; performance com 20 usuários; acessibilidade em ambos temas; restauração mensal. Ferramentas candidatas Vitest e Playwright. CI obrigatório antes de integrar à principal: tipagem, lint, testes, build, migrations, dependências, revisão e documentação. Cobertura percentual não substitui testes de regras críticas.
Casos transversais: acesso cruzado entre projetos negado inclusive download/exportação; restrição explícita vence; desativação revoga sessão; dois cronômetros concorrentes; snapshot após edição; override justificado; reprovação sem evidência permite finalizar; reteste não sobrescreve; cancelamento Dev depende QA; relatório imutável; SLA histórico; sobreposição de impedimentos; denominador zero; restauração banco+arquivos; upload inválido e arquivo não liberado antes da verificação. Usar dados sintéticos. Não declarar teste aprovado sem execução registrada.
Definition of Ready proposta: regra aprovada, dependências, critérios, contrato e dúvidas resolvidas. Definition of Done proposta: implementação revisada, testes executados com evidências, documentação atualizada, sem falha impeditiva, autorização e aceite. Homologação operacional após 1.0; homologação de segurança obrigatória antes de internet. Critérios por módulo nos arquivos modules.

## Mudança de perfis na Etapa 05.1

A adequação é Nível 3 durante as alterações e Nível 4 no fechamento. A seleção dirigida cobre os dois perfis, o perfil vigente na mesma sessão, o último QA ativo, o convite padrão e explícito, a migração transacional e os limites por recurso. Nos cenários legados, atualizar somente expectativas expressamente substituídas pela política. [Rastreabilidade](../development-control/REQUIREMENTS_TRACEABILITY.md#rastreabilidade-da-política-de-dois-perfis)
