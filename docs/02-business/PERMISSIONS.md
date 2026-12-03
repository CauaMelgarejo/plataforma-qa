# Matriz inicial aprovada como ponto de partida
Legenda: ADM administrador; LQA líder QA; QA; DEV; LD líder Dev; VIS visualizador. A lista indica concessões padrão, sempre condicionadas ao projeto e restrições explícitas.
- Consultar projetos e indicadores: todos os seis perfis autorizados.
- Criar projetos: ADM, LQA. Arquivar: ADM, LQA, LD autorizados.
- Criar/editar cenários, executar testes, criar/encerrar ciclos: LQA, QA.
- Registrar bugs: LQA, QA, DEV, LD.
- Informar correção: DEV, LD. Validar correção: LQA, QA.
- Solicitar cancelamento: LQA, QA, DEV, LD. Validar cancelamento: LQA, QA.
- Emitir homologação: LQA, QA, LD autorizados.
- Consultar auditoria: ADM, LQA, LD autorizados.
- Gerenciar usuários e permissões: ADM.
Precedência aprovada: usuário ativo, projeto autorizado, restrição explícita vence, concessão por perfil/individual, negar por padrão. Administrador não recebe automaticamente autoridade QA. Múltiplos perfis permitidos; proibição de Dev se aplica ao papel Dev, conflito com papel QA no mesmo projeto deve ser esclarecido antes da implementação. Permissões granulares de cada ação não listada permanecem pendentes; não conceder por inferência. Backend valida cada operação, inclusive busca, anexos e exportação.
