# Permissões da Plataforma QA

## Política vigente no desenvolvimento local

| Operação | QA | Visualizador |
| --- | --- | --- |
| Consultar projetos, módulos, requisitos, cenários e rastreabilidade | Sim | Sim |
| Criar, editar, aprovar, arquivar, reativar e configurar os módulos disponíveis | Sim | — |
| Administrar usuários, perfis, equipes e convites | Sim | — |
| Usar preferências, senha, sessões e logout da própria conta | Sim | Sim |

Cada conta tem um perfil. A consulta funcional abrange todos os projetos. Vínculos de equipes e projetos registram organização e responsabilidade. A API valida o perfil em cada operação protegida e preserva a integridade das referências e a última conta QA ativa. Convites atribuem Visualizador por padrão. QA pode conceder explicitamente o perfil QA no convite e alterar perfis pela administração. [Política e corte](../development-control/DECISION_LOG.md#transição-local-para-dois-perfis--08122026)

## Histórico das matrizes anteriores

**Regra anterior de CASE na Etapa 05.1.** ADM tem alcance global no módulo. Os demais exigem vínculo individual vigente. ADM, LQA e QA podem gerir cenários e vínculos. LD, DEV e VIS consultam cenários e histórico. ADM e LQA administram os catálogos no escopo autorizado. A união de perfis é resolvida pelo mesmo motor do NestJS. [Consolidação](../development-control/STAGE_05_TEST_CASES_PLAN.md#consolidação-autorizada--etapa-051)

**Regra anterior de PRJ/REQ.** A aprovação de 04/12/2026 adota seis perfis cumulativos, alcance global de ADM e vínculo individual para os demais. A matriz central do NestJS é o controle efetivo. As regras de identidade e módulos futuros mantêm suas próprias políticas. As descrições anteriores de vínculo de ADM, autoridade especial e precedência de restrições de projeto foram substituídas apenas no recorte PRJ/REQ. [Matriz histórica](../development-control/PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md#política-vigente--rbac-aprovado-em-04122026)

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

## Matriz inicial aprovada para a Etapa 04

O quadro por ação aprovado pelo responsável está registrado com DEC-PRJ-07 e RT-PRJ-05. As operações ordinárias de projeto exigem vínculo individual vigente, inclusive para ADM. Associação com equipe não transmite permissões. A criação de projeto é uma ação global. A matriz complementar atribui perfis para reativação ordinária, ordem, profundidade, vínculo de equipe, transferência e gestão de itens. A recuperação excepcional exige autorização específica e ainda depende de procedimento aprovado. [Decisões oficiais](../development-control/PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Matriz granular](../development-control/PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md)
