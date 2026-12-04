# Etapa 03 — Estratégia de testes

**Estado:** planejamento para execução após aprovação específica e implementação. A sessão documental não executou testes nem aplicou migrations. A referência atual é a execução histórica de 86 aprovados, com 56 da fundação e 30 do Design System. [Resultados históricos](TEST_RESULTS.md) · [Critérios de aceite](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md)

## Ambientes e evidências

| Camada | Escopo da execução futura | Evidência |
|---|---|---|
| Unidade · Vitest | Validação de senha, Unicode e e-mail normalizado, estados de sessão e tokens, política de autorização, privacidade de mensagens, limites e redação de logs. Usar relógio substituível e fixtures sintéticas. | Identificador do cenário, resultado, fronteiras de tempo e comportamento esperado. |
| Integração HTTP · Nest local | Contratos reais, autenticação, erros, CSRF, atributos de cookie, permissões e privacidade. Usar origem lógica única no E2E e HTTPS controlado para a evidência de Secure conforme ambiente aprovado. | Respostas sanitizadas, cabeçalhos permitidos, status, payload sem segredos e efeitos persistidos. |
| Integração · PostgreSQL descartável | Aplicar a migration aprovada a banco virgem e a uma baseline da fundação. Verificar FKs, índices, restrições, atributos de UUID, auditoria e preservação de histórico. | Versão da migration e do banco, saída das suítes e prova de isolamento e descarte após o teste. |
| Concorrência | Usar conexões independentes, barreiras de sincronização, relógio controlado quando necessário e asserções pós-commit. Testar invariantes e resultados possíveis em vez de presumir a ordem de chegada. Cobrir retomada e falha de transação. | Resultados de cada participante, estado final e confirmação de que nenhuma falha deixaria efeito parcial. |
| E-mail local | Transporte local autorizado, isolado e sem saída para destinatários reais. Testar aceitação, falha e repetição segundo os fluxos aprovados. Manter tokens fora de artefatos gravados. | Metadados sintéticos do despacho, estado observado e resultado de entrega controlado sem link utilizável. |
| E2E · Playwright/Chromium | Next e Nest reais sobre dados sintéticos. Cobrir usuários ativos, desativados, recém-cadastrados, com múltiplos perfis e autorizações diferentes. Testar os 12 fluxos de interface. | Relatório, screenshots e traces revisados para remover segredos e evitar dados em links e formulários protegidos. |
| Acessibilidade | Claro e Escuro, teclado, reflow, rótulos, foco, feedback, estados e axe nos fluxos representativos. Usar leitor de tela real quando a sessão assistiva for autorizada. | Matriz por tela e tema. Se houver execução assistiva, registrar leitor, sistema, navegador, versão, resultado e anúncios observados. |
| Evidência de regressão | Rodar as suítes existentes em ambiente compatível e separar suas contagens das novas verificações de Etapa 03. | Comparação com os 86 testes anteriores, listas de suites executadas, versões, resultados e motivo de bloqueios ou ignorados. |

Configurar ambientes locais autorizados e contas fictícias. Testes de infraestrutura remota, SMTP corporativo, produção e publicação são externos ao plano de execução local. Após implementação, medir 20 usuários simultâneos em ambiente local isolado com dados sintéticos. Exercitar login e operações de sessão representativas, separar autenticação bem-sucedida da cobertura de limites e registrar configuração, hardware, duração, carga, percentis, erros, CPU e memória. Comparar somente com metas oficiais aplicáveis, sem inferir capacidade produtiva. [Estratégia oficial](../05-quality/TEST_STRATEGY.md)

## Catálogo de testes por risco

Os IDs identificam grupos de cenários, sem quota de casos por grupo. Cada critério referencia pré-condições, cenários e evidência no documento de aceite.

| Grupo | Prioridade de validação | Cobertura prevista |
|---|---|---|
| TEST-SEC-AUTH | P0 | Fluxo oficial CA-AUTH-01 de ponta a ponta. Cadastro com convite válido, falha com convite já usado ou expirado, desativação e privacidade da recuperação. |
| TEST-SEC-01 | P0 | Bootstrap local em banco vazio, banco com ADM ativo, concorrência, ausência de credencial em argumentos e logs e registro da operação. |
| TEST-SEC-02 | P0 | Registro por convite e correspondência do e-mail normalizado. Preservação do estado quando o cadastro não é autorizado. |
| TEST-SEC-03 | P0 | Limite de 72 h, consumo e reenvio, revogação, token anterior inválido e sincronização de dois consumos. |
| TEST-SEC-04 | P0 | Login e criação de sessão, normalização, falha uniforme e conta desativada. |
| TEST-SEC-05 | P0 | Comprimento, composição, Unicode e bloqueio de senhas comuns ou comprometidas. Persistência só em hash, política para indisponibilidade da verificação e atualização de parâmetros. Testar fronteiras de 7, 8, 128 e 129 unidades da regra aprovada, além de vetores Unicode. |
| TEST-SEC-06 | P0 | Sessões simultâneas, listagem própria, cancelamento próprio, sessão atual, isolamento por identidade e acesso administrativo validado separadamente. |
| TEST-SEC-07 | P0 | Inatividade de 60 min, expiração absoluta de 12 h, atividade nos limites, logout, revogação após redefinição e desativação, limpeza e disputa com renovação. |
| TEST-SEC-08 | P0 | Recuperação em 30 min, substituição da solicitação anterior, uso único, disputa entre recuperação e outros estados de conta, falha de entrega e revogação geral. |
| TEST-SEC-09 | P0 | Equivalência de status, corpo, headers relevantes e tratamento de limite para estados de conta previstos na política de privacidade. Comparação de tempo com amostras repetidas e descrição de ruído, sem declarar tempo constante por igualdade de amostras. |
| TEST-SEC-10 | P0 | Desativação, reativação auditada, validade das sessões antigas, último ADM ativo e última administração efetiva após desativação, mudança de perfil ou restrição. |
| TEST-SEC-11 | P1 | Ciclo administrativo de equipe e vínculo, unicidade concorrente de nome normalizado, renomeação, reutilização após arquivamento, preservação de histórico e verificação de ausência de concessão implícita. |
| TEST-SEC-12 | P0 | Seis perfis, associação múltipla, combinação de concessões, associação duplicada e aplicação imediata de mudança. |
| TEST-SEC-13 | P0 | Decisões do motor no backend com operação desconhecida, capacidade ausente, conta inativa ou escopo futuro indisponível. |
| TEST-SEC-14 | P0 | Restrição explícita sobre concessão por perfil e individual. Validar também restrição com múltiplos perfis e requests que chegam após a confirmação da mudança. |
| TEST-SEC-15 | P0 | Operações administrativas no backend com ADM, perfis comuns e delegação de convite explícita. Matriz negativa de combinações não autorizadas e preservação da separação de autoridade QA. |
| TEST-SEC-16 | P0 | Eventos, autoria, resultado, horários, correlação, metadados aprovados, condição de atomicidade e ausência de consulta geral. |
| TEST-SEC-17 | P0 | Redação de segredos nas entradas, logs, auditoria, respostas, rastros e erros. Usar marcadores sintéticos e emitir só a conclusão. |
| TEST-SEC-18 | P0 | Integridade de migrations, unicidade de e-mail, convites, recuperação e vínculo de perfil/equipe. Executar casos de corrida do último ADM, mudança de permissão e revogação, observando estado final, rollback e histórico. |
| TEST-SEC-19 | P0 | Atributos e escopo do cookie na matriz de ambientes. Exercitar CSRF com presença, ausência e divergência dos elementos previstos, origem permitida e origem divergente, e ausência de mutações por GET. |
| TEST-SEC-20 | P0 | Fronteiras dos limites aprovados e independência das chaves. Login com cinco falhas por conta em 15 min e limite por origem. Recuperação e reenvio com três solicitações por conta ou destinatário em 60 min, respectivamente. Validação de tokens por origem e contexto conforme parâmetros quantificados e aprovados. Exercitar concorrência e término das janelas. |
| TEST-SEC-21 | P1 | Fluxos, dois temas, responsividade, teclado, estados sem cor, rótulos, foco e anúncios. Checar persistência e hidratação da preferência global após eventual aprovação da transição. |
| TEST-SEC-22 | P0 | Comparação OpenAPI versus API e tipos, códigos de erro, requisitos por rota e exemplos sintéticos sanitizados. |
| TEST-SEC-23 | P0 | Inventário, preservação e execução da linha de base de 86 testes. Destacar diferenças de ambiente, baseline e novas suítes. |
| TEST-SEC-24 | P0 | Inspeção estática e humana de escopo, rotas, dependências e mudanças. Preservar ressalvas e comprovar que módulos, infraestrutura e publicação permanecem nos gates próprios. |

## Ordem e comandos de qualidade após autorização

1. Revisar decisões, modelo, segurança, APIs e rastreabilidade. Conferir a autorização formal de implementação e as permissões para execução local. Criar fixtures sintéticas e provisão descartável.
2. Executar instalação com lockfile congelado quando aplicável, `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm db:validate`. Aplicar e verificar a migration aprovada somente no banco descartável. Conferir a versão do Node e do Playwright.
3. Rodar a linha de base no seu recorte original com `pnpm test`, `pnpm test:integration`, `pnpm test:postgres`, `pnpm test:e2e`, `pnpm test:design-system:unit` e `pnpm test:design-system`. Registrar a versão configurada do Chromium e usar ambiente compatível com as referências visuais. Comparar inventário e contagem da fundação e do Design System, sem inflar a baseline quando uma suíte passar a incluir novos testes. A separação pode usar configuração, projeto ou filtros versionados de descoberta.
4. Após revisão dos novos testes, executar unidade, HTTP, PostgreSQL, concorrência, E2E e acessibilidade da Etapa 03 isoladamente, com comandos definitivos registrados na implementação. Rodar `pnpm contracts:check`, `pnpm build` e revisão de dependências em ambiente autorizado. Avaliar o OpenAPI de identidade e a ausência de regressão no endpoint de saúde.
5. Consolidar por critério os resultados esperados e obtidos, versões, limitações, evidências e reexecuções. Registrar falhas, bloqueios e divergências sem converter inspeção ou ausência de infraestrutura em aprovação. Descartar dados, parar serviços e reter só evidências higienizadas segundo a política autorizada.

Os gates de homologação de segurança e publicação externa permanecem separados. CA-DS-05 segue parcialmente verificado. A execução de seus 20 cenários com leitor real permanece obrigatória antes da homologação final do MVP 1.0. [Roteiro CA-DS-05](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md) · [Plano de implementação](AUTH_SECURITY_IMPLEMENTATION_PLAN.md)

## Cobertura do reteste e implantação futura

TEST-SEC-10/14/15/18: negar mutação que divida as oito capacidades entre contas diferentes; verificar restrições, desativação, remoção de perfil e disputas concorrentes. TEST-SEC-02/09/15: comparar corpo, status e metadados para 202 de emissor delegado diante de estados distintos; verificar ausência de ID, Location e estado de envio. TEST-SEC-05: base fictícia com manifesto, integridade incorreta e ausência; conferir falha fechada em novas senhas e login independente.
