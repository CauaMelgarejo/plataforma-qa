# Riscos da fundação

| ID | Risco | Prevenção e alternativa |
|---|---|---|
| RISK-FUND-01 | Trabalhar fora do checkout oficial | Confirmar origem antes de alterar Git. Usar o checkout oficial ou inicializar localmente caso esta seja a pasta inicial autorizada. |
| RISK-FUND-02 | Divergência entre navegador, Windows e CI Linux ou indisponibilidade de downloads | Fixar Node, pnpm, lockfile, ferramentas e navegador. Validar a instalação limpa e distinguir indisponibilidade do ambiente de falha da aplicação. |
| RISK-FUND-03 | Validação de banco incompleta ou apontada ao destino errado | Usar PostgreSQL isolado e explícito com conta de escopo mínimo e timeout. Teste de conexão somente leitura. Bloquear a verificação quando faltar destino autorizado. |
| RISK-FUND-04 | Divergência entre código e documentação OpenAPI | Gerar tipos do artefato OpenAPI a partir do Nest e verificar no CI que a geração é reproduzível. |
| RISK-FUND-05 | Exposição de configuração, stack ou segredos | URL do backend server-only, bind local, documentação interativa restrita ao desenvolvimento, CORS fechado por padrão, erros sanitizados e revisão de logs e artefatos. |
| RISK-FUND-06 | Migrations ou funcionalidades adiantadas e alteração de baseline | Schema somente técnico, revisão de escopo pelos critérios CA-FUND-018/020/021/022, governança aditiva e aprovação formal. |
| RISK-FUND-07 | Dependências incompatíveis ou avisos de segurança | Verificar engines e peer dependencies, usar patches estáveis, fixar versões e lockfile, auditar o grafo, revisar licenças e documentar o resultado. |
| RISK-FUND-08 | Confundir saúde HTTP com disponibilidade do PostgreSQL ou com homologação | Provar HTTP e banco separadamente. Medir performance e continuidade com massa representativa e infraestrutura autorizada em etapa posterior. |

## Riscos propostos da Etapa 02

| ID | Risco | Tratamento proposto |
|---|---|---|
| RISK-DS-01 | Marca e tema ainda sem decisão | Aprovar candidata provisória e validar estados nos dois temas. |
| RISK-DS-02 | Regressão de CSS global, foco ou hidratação | Isolar catálogo, preservar tokens técnicos e reexecutar os 56 casos da fundação. |
| RISK-DS-03 | Exposição do catálogo em execução produtiva | Guarda de desenvolvimento, bind local e cenário de HTTP 404. |
| RISK-DS-04 | Dependências excessivas e screenshots instáveis | Aprovação conforme necessidade, ambiente fixo e revisão humana de imagens. |
| RISK-DS-05 | Antecipação de regras funcionais | Fixtures sintéticas, escopo P0 revisado e estruturas especializadas documentais. |

[Detalhes do plano](DESIGN_SYSTEM_PLAN.md)

## Riscos da Etapa 03

| ID | Risco | Controle previsto |
|---|---|---|
| RISK-SEC-01 | Senha de fator único com mínimo aprovado de oito caracteres | Argon2id candidato, bloqueio local de comprometidas, limitação e revogação. Risco residual a avaliar em homologação. |
| RISK-SEC-02 | Perda de autoridade administrativa em operações concorrentes | Trava transacional, revalidação de autorização e prova concorrente em PostgreSQL descartável. |
| RISK-SEC-03 | Sessão indevida ou origem mal configurada | Cookie seguro, CSRF, validação de origem real e autenticação do salto interno. |
| RISK-SEC-04 | Exposição de segredo, inferência de conta ou entrega incerta | Logs por allowlist, respostas públicas uniformes, medição de latência, invalidação transacional e estado separado de entrega. |

[Modelo de ameaças](AUTH_SECURITY_THREAT_MODEL.md) · [Revisão técnica](AUTH_SECURITY_TECHNICAL_REVIEW.md)

O gate inicial confirmou que a definição de administração efetiva altera decisões de autorização, a resposta 201/409 delegada tem efeito informacional sem direito de consulta e a ausência de corpus autorizado afeta operações de senha. Esses pontos permanecem bloqueadores de TASK-SEC-00. [Evidências e opções](AUTH_SECURITY_TECHNICAL_REVIEW.md#decisões-que-bloqueiam-o-gate)

Os riscos acima receberam controles aprovados no reteste. Continuam pendentes as evidências dinâmicas de concorrência administrativa e privacidade, a aquisição do corpus integral sob autorização própria e o risco residual de autenticação de fator único.

O volume oficial do corpus ainda não foi adquirido ou medido. Sem corpus íntegro, novas credenciais ficam bloqueadas. O teste de um único processo em loopback não valida limites por rede nem deduplicação distribuída. A homologação deve verificar SMTP, TLS, autorização do proxy e privilégios físicos separadamente. [Auditoria e riscos residuais](AUTH_SECURITY_AUDIT_REPORT.md)

## Riscos residuais após o aceite humano da Etapa 03

O aceite local mantém os riscos operacionais abertos. A auditoria complementar registrou evidências adicionais de concorrência e privacidade no recorte testado. Permanecem a confirmação temporal, saturação de filas, atribuição de origem, HTTPS, proteção na topologia definitiva, corpus real, retenção de auditoria, consulta atualizada de dependências, CI remoto, capacidade sustentada e validação assistiva. O backlog central identifica prioridade, dependência e condição de encerramento. [Evidências locais](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) · [Riscos e tarefas de homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

Na Etapa 04, os riscos de planejamento são acesso entre projetos, inconsistência na árvore sob mudanças concorrentes e perda de rastreabilidade durante arquivamento. As provas esperadas e as dependências de CASE e EXEC constam do plano. [Plano](PROJECTS_REQUIREMENTS_PLAN.md)

Na revisão detalhada da Etapa 04, perda de gestor efetivo por alteração global e autorização cruzada receberam prioridade P0 no plano de controles. Concorrência de árvore, bloqueios de reativação, auditoria e cobertura sem fonte estão rastreados com seus controles e evidências propostas. O risco da fronteira HTTPS e da topologia distribuída continua no backlog operacional. [Revisão técnica](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md) · [Backlog operacional](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

**Risco impeditivo do gate da Etapa 04:** uma recuperação excepcional sem emissor, executor, prova e alcance definidos pode abrir acesso fora de projeto ou permitir mutação de arquivados. RT-PRJ-09 exige autorização específica. A implementação permanece bloqueada até deliberação e revisão do contrato e dos testes de fronteira pertinentes. [GATE-PRJ-01](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#deliberações-específicas-para-liberar-os-lotes)

### Atualização do risco impeditivo no reteste

O risco de recuperação sem comprovação foi endereçado no desenho por autorização assinada com propósito e audiência próprios, chave pública confiável e executor nominado. Teste transacional permanece no lote. O risco que impede a liberação atual é conceder poderes de designação, delegação e restrições globais por inferência de ADM ou gestor, contornando a exigência de autoridade expressa de GATE-PRJ-03. A fonte autorizada desse poder ainda precisa de decisão humana. [Deliberação](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#ponto-único-para-deliberação)

## Riscos residuais da Etapa 04 sob RBAC

| Risco | Tratamento registrado |
| --- | --- |
| Perfis globais dão as mesmas capacidades funcionais em todos os vínculos | Administrar explicitamente perfis e membresia. Segregação por projeto exigiria nova decisão. |
| Escritas concorrentes podem disputar a trava administrativa | Preservada para garantir a integridade. Medição inicial representa leituras. |
| Evidência seletiva de navegação e topologia | Acompanhar CA-PRJ-16/17 e itens da [matriz](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md). |
| Integração futura com CASE, EXEC, arquivos e exportações | Manter as pendências dos critérios consumidores e reaplicar a fronteira do backend quando integrados. |
