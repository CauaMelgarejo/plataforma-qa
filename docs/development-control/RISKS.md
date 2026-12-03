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
