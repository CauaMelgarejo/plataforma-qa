# DATA — Massas de teste
Entrega: MVP 1.0.
## RN-DATA-01 — Regras consolidadas
Cadastro centralizado reutilizável, vinculado a cenários; não armazenar credenciais reais em texto comum.
## Modelo lógico candidato
TestData, TestCaseData. Entidades propostas, não schema físico aprovado.
## Interface
Massas, vínculo no cenário. Aplicar padrões globais de UX e autorização.
## CA-DATA-01 — Critérios de aceite
Massa pode ser reutilizada; usuário sem acesso não consulta dados privados.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Campos, classificação e política de dados sensíveis a validar.
