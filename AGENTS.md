# Instruções obrigatórias aos agentes

Implemente apenas o escopo autorizado. Antes de editar, consulte os documentos pertinentes à tarefa, incluindo regras, permissões, métricas e critérios afetados. Use busca direcionada, reaproveite análises válidas e referencie requisitos e decisões pelos identificadores. Apresente novo plano quando o trabalho o exigir. Resolva lacunas de comportamento antes de prosseguir na parte afetada. Use agentes especializados quando agregarem valor.

## Validação por impacto e risco

A partir da Etapa 04, identifique os arquivos, funcionalidades, dependências diretas e indiretas relevantes e o risco antes de alterar. Selecione e execute as verificações do [nível aplicável](docs/05-quality/TEST_STRATEGY.md#níveis-de-validação). Amplie a seleção após falhas, impactos novos ou risco que não possa ser delimitado. Execute a suíte completa e os quality gates no Nível 4.

Para uma alteração comum, registre no controle existente a mudança, arquivos, testes selecionados, resultados reais, riscos ou pendências e próxima atividade. Resuma os logs e preserve detalhes locais quando necessário. Reserve relatórios completos para encerramento de etapa ou incidente relevante.

Preserve regras, critérios de aceite, testes históricos, alterações existentes, controles de segurança, autorização no backend e padrões visuais. Analise mudanças de contrato, use migrations para alterar o banco e proteja segredos. Preserve a funcionalidade aprovada e restrinja mocks às verificações em que são apropriados. Registre falhas e verificações não executadas. Exija evidências para encerrar critérios e homologação e autorização para publicar.

A política de destino de autorização é QA e Visualizador, com um perfil por conta. A política está ativa na demonstração local. Preserve a trilha histórica e aplique a [transição documentada](docs/development-control/DECISION_LOG.md#transição-local-para-dois-perfis--08122026) a outras bases somente no escopo autorizado. A adequação é Nível 3 e exige regressão completa antes do aceite.

Nos módulos da Plataforma QA, aplique a linguagem visual ELOOM pelos tokens e componentes compartilhados de `apps/web`. Preserve a marca da plataforma e valide os temas claro e escuro, responsividade, contraste, foco e movimento reduzido. [Decisão visual](docs/development-control/DECISION_LOG.md#padrão-visual-eloom--08122026)
