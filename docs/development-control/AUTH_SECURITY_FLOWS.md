# Etapa 03 — Fluxos e máquinas de estado

## Sessões e credenciais

```mermaid
stateDiagram-v2
  [*] --> Ativa: Login válido e usuário ativo
  Ativa --> Ativa: Atividade elegível antes dos dois limites
  Ativa --> Expirada: Inatividade de 60 min ou duração de 12 h
  Ativa --> Revogada: Logout, revogação, reset ou desativação
  Expirada --> [*]
  Revogada --> [*]
```

| Operação | Sequência e integridade |
|---|---|
| Criar | Validar CSRF e limites, autenticar sem expor existência, gerar credencial opaca e, na transação, revalidar estado e versão da credencial do usuário antes de persistir digest e sessão. Entregar cookie após commit. Cada dispositivo pode ter sessão independente. |
| Validar | Localizar por digest, exigir usuário ativo, sessão sem revogação e instante estritamente anterior aos dois vencimentos. O limite efetivo é o menor entre última atividade mais 60 minutos e criação mais 12 horas. Requisições de leitura, polling, renderização SSR e recursos estáticos não renovam atividade automaticamente. |
| Renovar | Uma ação autenticada bem-sucedida ou sinal explícito de atividade com CSRF pode avançar `lastActivityAt` monotonicamente sem alterar expiração absoluta. Sinal depende de interação real e é deduplicado. Atualização condicional nunca revive sessão inválida. |
| Consultar | O usuário ativo consulta sessões próprias vigentes com identificador público, indicador da atual e datas permitidas. A lista omite segredos e motivos de revogação. A autorização é verificada de novo no encerramento. |
| Encerrar | Encerrar a atual ou uma própria pelo UUID de registro. Administrador precisa da permissão específica no alvo. Endereços inválidos ou de terceiros recebem tratamento uniforme definido no contrato. Logout limpa cookie e revoga a sessão somente após a operação confirmada. Repetições autorizadas não recriam efeitos. |
| Trocar senha | Exigir autenticação atual e senha atual válida, validar nova senha, atualizar hash e, como proposta, revogar outras sessões e rotacionar a atual atomicamente. Atualizar o cookie após commit. Quando redefinir via recuperação, revogar todas as sessões e exigir novo login. Na desativação, desabilitar usuário e revogar todas em uma transação. Reativar permite novo login e mantém antigas inválidas. |
| Descartar | Rotina proposta em lotes indexados remove apenas registros de sessão vencidos/revogados que tenham ultrapassado a janela operacional aprovada. Auditoria referencia UUID e snapshot sanitizado independente. Janela final, descarte e retenção aguardam aprovação. |

Para disputa revogação/atividade, a atualização condicional exige estado ativo e revogação prevalece após seu commit. Para disputa login/troca de senha, a criação revalida a credencial observada sob o mesmo controle transacional do usuário. Falha de persistência deve manter a sessão anterior em estado conhecido, sem resposta de sucesso. [Modelo](AUTH_SECURITY_DATA_MODEL.md)

## Convites e recuperação

A máquina representa duas finalidades separadas, com chaves e contexto próprios. Convites têm 72 horas e recuperação tem 30 minutos. O estado de entrega não renova o prazo de validade.

```mermaid
stateDiagram-v2
  [*] --> PENDING: Emissão após persistência
  PENDING --> CONSUMED: Uso válido em transação
  PENDING --> EXPIRED: Prazo alcançado
  PENDING --> REVOKED: Revogação autorizada ou invalidação administrativa
  PENDING --> SUPERSEDED: Reenvio ou nova recuperação
  CONSUMED --> [*]
  EXPIRED --> [*]
  REVOKED --> [*]
  SUPERSEDED --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> PREPARING: Token persistido sem segredo bruto
  PREPARING --> SENT: Transporte aceitou
  PREPARING --> FAILED: Falha conclusiva
  PREPARING --> UNKNOWN: Entrega incerta ou interrupção
  SENT --> [*]
  FAILED --> [*]
  UNKNOWN --> [*]
```

| Fluxo | Passos |
|---|---|
| Emissão de convite | Conferir ator e permissão no backend. Normalizar e validar destinatário sem restringir domínio. Serializar por destinatário, encerrar eventual pendência vencida, rejeitar duplicidade ativa no contexto administrativo e emitir o digest com 72 horas. Convite candidato cria conta ativa sem atribuir perfil administrativo ou outro perfil automaticamente. |
| Reenvio e revogação | Reenvio autorizável e limitado invalida a emissão anterior na mesma transação e gera outro convite. Se a entrega falhar, o token anterior permanece inválido. Revogação marca a pendência como encerrada; o histórico é preservado e o evento de auditoria só ocorre uma vez por transição. |
| Aceite | A página não altera estado por GET. POST de validação informa se o convite é utilizável sem divulgar cadastro ou detalhes do destinatário. O POST de aceite compara o digest, valida a senha e executa consumo condicional, criação do usuário e evento no mesmo commit. O login é um passo subsequente. A unicidade do e-mail garante que emissões concorrentes não criem contas duplicadas. |
| Início de recuperação | A solicitação recebe resposta pública 202 uniforme para conta existente, inexistente, inativa ou limitada internamente. Quando elegível, invalidar o token anterior e criar novo digest em transação. O transporte fica fora do tempo da resposta pública. Medir tempos repetidos sob condições equivalentes para conta ausente, inativa, elegível, limitada e com transporte indisponível. Acordar tolerância antes do teste e revisar o desenho se o desvio for material. |
| Redefinição de senha | Após validação preliminar, o POST de conclusão repete as verificações na transação. Consumir token uma vez, atualizar hash, revogar todas as sessões, invalidar pendências e persistir auditoria. JWT ou sessão automática por possuir token de recuperação ficam fora dessa transição. |
| Corridas e expiração | Reenvio e aceite competem pelo mesmo destinatário; reset, troca de senha e desativação competem pelo mesmo usuário. Após adquirir os bloqueios, revalidar prazo com horário real do PostgreSQL no primário e validar o estado atual. A primeira transição válida confirmada prevalece. Solicitação recusada por quota, CSRF ou capacidade não gera nova emissão nem invalida token vigente. Fechar expiração materializada sem reabrir emissão anterior. Repetição não tem efeito secundário novo. |

### Persistência e transporte

Commit antecede o envio. O token bruto existe em memória apenas para compor a mensagem. O estado `PREPARING` sinaliza uma tentativa ainda não concluída; `SENT` indica aceitação pelo transporte, sem garantia de leitura. `FAILED` e `UNKNOWN` permitem suporte por reenvio ou nova solicitação sujeita aos limites. Erro de transporte nunca faz rollback da rotação. A atualização de entrega usa o UUID da emissão e não reativa credenciais.

Proposta para a primeira entrega local: envio assíncrono de capacidade limitada e visibilidade do estado administrativo. A posição no limitador de capacidade é avaliada de forma equivalente no caminho público de recuperação, independentemente da existência da conta. A admissão ocorre antes da emissão e o envio, depois do commit. Em saturação, preservar a privacidade e o token vigente. A queda entre commit e envio é uma falha explícita de entrega. Registros `PREPARING` além do prazo operacional candidato passam a `UNKNOWN`, sem reenvio automático de mensagem potencialmente entregue. Reenvio explícito gera novo token. Se a homologação exigir reentrega automática durável, revisar fila, criptografia e idempotência em aprovação própria. O capturador local de e-mails fictícios é restrito e efêmero. Descartar seu conteúdo ao final e preservar provas sem o token ou link.

## Administrador inicial

1. **Execução proposta.** Um operador autorizado executa comando interativo local `pnpm --filter @qa/api auth:bootstrap-admin`, a criar após aprovação. Sem endpoint web e sem seed de usuário. O comando valida ambiente lógico e destino permitido por configuração e lista aprovada. Rejeita destino indefinido, contexto incompatível e conexão fora do alvo autorizado.
2. **Entrada segura.** Receber e-mail e senha com confirmação no terminal, senha em entrada sem eco. Exigir sessão de terminal interativa. Proibir senha padrão, argumentos de linha de comando, arquivos temporários, variáveis de senha e saída com credenciais. O comando reutiliza a política de senha e a normalização do e-mail.
3. **Integridade.** Adquirir a trava consultiva transacional de autoridade administrativa e verificar o estado dentro da transação. Se existir ADM efetivo ativo, encerrar sem criar ou alterar conta. Se houver histórico administrativo e nenhum ADM efetivo, barrar o bootstrap e encaminhar para procedimento de recuperação autorizada, ainda a definir. E-mail já existente não é promovido. Em execução paralela, apenas um commit válido cria o usuário e sua associação ADM.
4. **Auditoria e erro.** Registrar `identity.bootstrap.admin_created` no mesmo commit, com identificação auditável do operador, contexto e UUID do usuário criado. Registrar recusa em formato sanitizado e retornar código distinto de erro. Encerrar conexão ao sair.
5. **Validação futura.** Banco novo descartável, operador/ambiente autorizado, entrada insegura negada, duplicidade de e-mail, segundo bootstrap sem efeito, duas execuções concorrentes, rollback e ausência de material sensível nos logs. [CA-SEC-01 e CA-SEC-18](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md)

## Usuários, equipes e autorização

- **Usuários.** Ativo → desativado exige autorização e preservação do último ADM ativo. Desativado → ativo é ação autorizada e auditada. Preservar referências e limites de autorização. A desativação revoga sessões e invalida recuperação pendente.
- **Equipes.** Ativa → arquivada preserva histórico. Membro atual pode ser desvinculado de forma auditável. Proposta de associação sem transferência automática de permissões. Regras de operação em equipes arquivadas constam dos contratos.
- **Permissões.** Sem vínculo efetivo, negar. Restrições individuais prevalecem sobre concessões e a composição de múltiplos perfis. Consultar estado atual a cada operação no servidor. A guarda obrigatória de RT-SEC-04 inclui remoção de perfil, mudança de permissões e imposição de restrições que eliminem a última administração efetiva. O predicado mínimo segue em decisão no gate. [Matriz](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Modelo](AUTH_SECURITY_DATA_MODEL.md)

## Emissão delegada — GATE-SEC-02

O Nest diferencia capacidade de diagnóstico por `admin.users.read`, sob a transação que avalia a ação. Limites, autorização e validação do formato ocorrem antes do processamento. Para ator sem leitura de usuários, os resultados de domínio convergem para a mesma resposta 202 sem ID, `Location`, estado ou resultado do transporte. Não expor indicadores de limite individuais atrelados à elegibilidade. Medir latência em amostragens equivalentes. O identificador para reenvio e revogação só é disponibilizado por fluxo administrativo autorizado. O evento interno é sanitizado e permanece segregado.
