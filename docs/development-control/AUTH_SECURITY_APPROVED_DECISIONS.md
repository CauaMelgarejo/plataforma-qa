# Etapa 03 — Decisões aprovadas

**Data do registro:** 04/12/2026  
**Autoridade:** responsável pelo produto, conforme a consolidação fornecida.  
**Estado:** 30 decisões aprovadas. A revisão técnica final e a autorização de implementação seguem como decisões separadas.

DEC-SEC-01 a DEC-SEC-30 rastreiam esta aprovação e coexistem com os identificadores oficiais RN-AUTH-01, CA-AUTH-01, RN-ACL-01, CA-ACL-01, RN-AUD-01 e CA-AUD-01. Os aceites integrais de ACL por projeto e da consulta geral de auditoria permanecem em suas etapas. [Rastreabilidade oficial](../05-quality/TRACEABILITY.md)

## DEC-SEC-01

Manter o gerenciamento de equipes na Etapa 03.

[Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Modelo](AUTH_SECURITY_DATA_MODEL.md)

## DEC-SEC-02

Implementar os seis perfis aprovados e permitir múltiplos perfis por usuário.

[Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Modelo](AUTH_SECURITY_DATA_MODEL.md)

## DEC-SEC-03

Implementar o motor centralizado de autorização.

[Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Modelo](AUTH_SECURITY_DATA_MODEL.md)

## DEC-SEC-04

Administradores e usuários explicitamente autorizados poderão emitir, reenviar e revogar convites.

[Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Fluxos](AUTH_SECURITY_FLOWS.md)

## DEC-SEC-05

O primeiro administrador será criado por comando administrativo local e controlado.

[Administrador inicial](AUTH_SECURITY_FLOWS.md#administrador-inicial)

## DEC-SEC-06

Não permitir a desativação do último administrador ativo.

[Modelo](AUTH_SECURITY_DATA_MODEL.md) · [Fluxos](AUTH_SECURITY_FLOWS.md)

## DEC-SEC-07

Normalizar o e-mail para comparação sem distinção entre maiúsculas e minúsculas.

[Modelo](AUTH_SECURITY_DATA_MODEL.md) · [Fluxos](AUTH_SECURITY_FLOWS.md)

## DEC-SEC-08

Não restringir convites a domínios corporativos. O acesso será controlado por convite.

[Modelo](AUTH_SECURITY_DATA_MODEL.md) · [Fluxos](AUTH_SECURITY_FLOWS.md)

## DEC-SEC-09

Permitir reativação de usuários desativados por usuário autorizado, com auditoria.

[Modelo](AUTH_SECURITY_DATA_MODEL.md) · [Fluxos](AUTH_SECURITY_FLOWS.md)

## DEC-SEC-10

O tamanho mínimo da senha será de oito caracteres.

[Políticas](AUTH_SECURITY_POLICIES.md#senhas)

## DEC-SEC-11

O tamanho máximo da senha será de 128 caracteres. Senhas comuns ou comprometidas deverão ser bloqueadas.

[Políticas](AUTH_SECURITY_POLICIES.md#senhas)

## DEC-SEC-12

A senha deverá possuir pelo menos uma letra maiúscula, um número e um símbolo.

[Políticas](AUTH_SECURITY_POLICIES.md#senhas)

## DEC-SEC-13

Não exigir alteração periódica obrigatória de senha.

[Políticas](AUTH_SECURITY_POLICIES.md#senhas)

## DEC-SEC-14

Utilizar sessões opacas persistidas no PostgreSQL.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-15

A expiração por inatividade será de 60 minutos.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-16

A duração máxima da sessão será de 12 horas.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-17

Permitir sessões simultâneas em dispositivos diferentes.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-18

Permitir que o usuário consulte e encerre suas próprias sessões.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-19

A redefinição de senha deverá revogar todas as sessões existentes.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-20

Alterações de permissões deverão produzir efeito imediato.

[Sessões e autorização](AUTH_SECURITY_POLICIES.md#sessões-e-autorização)

## DEC-SEC-21

A validade inicial dos convites será de 72 horas.

[Convites e recuperação](AUTH_SECURITY_FLOWS.md#convites-e-recuperação)

## DEC-SEC-22

A validade dos tokens de recuperação será de 30 minutos.

[Convites e recuperação](AUTH_SECURITY_FLOWS.md#convites-e-recuperação)

## DEC-SEC-23

O reenvio de convite deverá invalidar o token anterior.

[Convites e recuperação](AUTH_SECURITY_FLOWS.md#convites-e-recuperação)

## DEC-SEC-24

Uma nova solicitação de recuperação deverá invalidar o token anterior.

[Convites e recuperação](AUTH_SECURITY_FLOWS.md#convites-e-recuperação)

## DEC-SEC-25

Utilizar transporte de e-mail local e controlado durante o desenvolvimento.

[Convites e recuperação](AUTH_SECURITY_FLOWS.md#convites-e-recuperação)

## DEC-SEC-26

Aplicar os limites iniciais propostos de tentativas e notificações, de maneira configurável:

- Login: cinco falhas por conta em 15 minutos, combinado com limitação por origem.
- Recuperação: três solicitações por conta em 60 minutos.
- Reenvio de convite: três solicitações por destinatário em 60 minutos.
- Validação de tokens: limitação configurável por origem e contexto.

Os parâmetros ainda não quantificados deverão ser apresentados no detalhamento técnico.

[Limites](AUTH_SECURITY_POLICIES.md#limitação-de-tentativas)

## DEC-SEC-27

A matriz administrativa inicial de permissões está aprovada.

[Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md)

## DEC-SEC-28

Registrar eventos de identidade sem disponibilizar ainda a consulta geral de auditoria.

[Auditoria](AUTH_SECURITY_POLICIES.md#auditoria-de-identidade)

## DEC-SEC-29

Os 24 critérios complementares de aceite estão aprovados.

[Aceite](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md)

## DEC-SEC-30

A revisão do schema físico, dos contratos de API e das políticas de segurança será obrigatória antes da implementação.

[Revisão técnica](AUTH_SECURITY_TECHNICAL_REVIEW.md)

## Conciliação com a baseline

| Ponto | Resolução |
|---|---|
| Equipes, múltiplos perfis e administração | O plano inicial limitava o recorte a AUTH e à autorização administrativa mínima. DEC-SEC-01 a 04 e DEC-SEC-27 ampliam a Etapa 03 para equipes, seis perfis, múltiplos perfis, permissões individuais, restrições explícitas e autorização centralizada. Projetos reais e sua administração permanecem na Etapa 04. |
| Senhas, sessões, convites e recuperação | As alternativas antes abertas foram substituídas pelos valores e comportamentos aprovados. As escolhas de engenharia remanescentes constam da revisão técnica. |
| Auditoria | DEC-SEC-28 confirma o registro de eventos de identidade. A consulta geral de auditoria continua em entrega posterior. |
| Política de senhas e referência externa | O mínimo de oito caracteres sem 2FA e a exigência de composição são regras aprovadas. Divergem da referência NIST para senha de fator único. A política aprovada é preservada, e o risco residual consta da análise. [Políticas](AUTH_SECURITY_POLICIES.md#senhas) |
| Administração por projeto | A precedência já aprovada permanece. O motor prepara um escopo de projeto, que nega acesso enquanto não houver fonte de autorização de projetos reais. A combinação Dev+QA no mesmo projeto segue pendente no módulo correspondente. [Permissões oficiais](../02-business/PERMISSIONS.md) |

[Plano inicial preservado](AUTH_SECURITY_PLAN.md) · [Plano técnico consolidado](AUTH_SECURITY_IMPLEMENTATION_PLAN.md)

## Aprovação técnica de diretrizes — 04/12/2026

O responsável aprovou RT-SEC-01 a RT-SEC-10, confirmou DEC-SEC-01 a DEC-SEC-30, o escopo funcional, a matriz administrativa inicial e CA-SEC-01 a CA-SEC-24. A autorização de implementação é condicionada à conclusão satisfatória da revisão da DEC-SEC-30. As diretrizes aprovadas prevalecem sobre as propostas anteriores nos pontos correspondentes. Parâmetros operacionais que não constam da aprovação ainda requerem evidência ou decisão específica, conforme o gate.

### RT-SEC-01 — Arquitetura BFF

Utilizar Next.js como Backend for Frontend e NestJS como autoridade de negócio e segurança.

Preservar as fronteiras de confiança definidas na revisão técnica.

O BFF não deverá duplicar regras de negócio nem substituir a autorização do backend.

Validar a arquitetura lógica sem decidir a infraestrutura física definitiva.

### RT-SEC-02 — Senhas e Argon2id

Utilizar a estratégia Argon2id aprovada.

Preservar a política de senha de oito a 128 caracteres, com composição obrigatória e bloqueio de senhas comuns ou comprometidas.

Validar parâmetros, compatibilidade e capacidade operacional.

Registrar o risco residual da autenticação de fator único.

### RT-SEC-03 — Integridade de dados

Garantir unicidade do e-mail normalizado.

Garantir unicidade de nomes entre equipes ativas.

Revisar schema físico, restrições, índices, relacionamentos e integridade transacional.

### RT-SEC-04 — Último administrador

Impedir qualquer operação que elimine a última administração efetiva da plataforma.

A proteção deverá contemplar as operações administrativas aplicáveis, incluindo desativação, retirada de perfil, alteração de permissões e aplicação de restrições.

Validar operações concorrentes.

### RT-SEC-05 — Permissões

Implementar autoridade granular.

Negar acesso por padrão.

Priorizar restrições explícitas.

Permitir múltiplos perfis.

Permitir autoatendimento mínimo para usuários ativos sem perfil, conforme especificação revisada.

Não conceder acesso funcional automaticamente.

### RT-SEC-06 — Sessões

Renovar a atividade somente conforme os eventos válidos definidos na política revisada.

Consultas automáticas em segundo plano não deverão prolongar indevidamente a sessão.

Preservar a expiração absoluta e as regras de revogação aprovadas.

### RT-SEC-07 — Limites e capacidade

Utilizar parâmetros configuráveis.

Validar os limites complementares e a capacidade operacional em ambiente local autorizado.

Não adotar parâmetros arbitrários sem justificativa e registro.

### RT-SEC-08 — Transporte de e-mail

Utilizar transporte local controlado.

Proteger tokens e informações sensíveis.

Documentar o tratamento de falhas de entrega.

Não enviar mensagens para destinatários reais durante os testes.

### RT-SEC-09 — Auditoria e privacidade

Registrar eventos estruturados.

Minimizar dados pessoais.

Proteger registros de auditoria.

Preservar a pendência referente à política definitiva de retenção.

### RT-SEC-10 — Interface e contratos

Implementar as 12 telas planejadas.

Evoluir a preferência de tema para utilização global.

Reutilizar o Design System.

Preservar os contratos revisados.

Não antecipar módulos funcionais futuros.

[Resultado do gate inicial](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

## Aprovação complementar — 04/12/2026

- **GATE-SEC-01:** uma mesma conta ADM ativa mantém todas as oito operações essenciais da matriz, avaliadas após cada mutação administrativa relevante, de modo transacional e com precedência de restrições. Distribuição entre contas não satisfaz a guarda.
- **GATE-SEC-02:** emissão por ator sem `admin.users.read` retorna 202 com mensagem uniforme. Nenhum identificador, estado ou confirmação de conta, convite, elegibilidade ou entrega integra a resposta. Validações HTTP, autorização e limites aplicáveis permanecem.
- **GATE-SEC-03:** Pwned Passwords oficial, local, offline e versionado ou base interna equivalente expressamente autorizada. Ausência ou corrupção impede estabelecer senha nova. Login existente independe da base. Corpus fora do Git e download integral sujeito a autorização específica pelo volume. Testes usam base fictícia controlada.
