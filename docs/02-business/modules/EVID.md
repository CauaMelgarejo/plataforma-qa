# EVID — Evidências
Entrega: MVP 1.0.
## RN-EVID-01 — Regras consolidadas
Upload, descrição, autor, data, visualização e download; vínculos a cenário, passo, execução e bug; Ctrl+V e arrastar; acesso por projeto; verificação de arquivos maliciosos; limites configuráveis.
## Modelo lógico candidato
Evidence, EvidenceLink. Entidades propostas, não schema físico aprovado.
## Interface
Anexos integrados, visualizador. Aplicar padrões globais de UX e autorização.
## CA-EVID-01 — Critérios de aceite
Arquivo não autorizado não é acessível; formato/tamanho inválido rejeitado; reprovação sem evidência gera aviso não impeditivo.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Retenção e armazenamento definitivo pendentes.
