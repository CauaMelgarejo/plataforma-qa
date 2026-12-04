# Escopo autorizado — Etapa 02

Registro em 04/12/2026. A alternativa A, Verde-petróleo, está aprovada. A autorização inclui persistência da escolha de tema e catálogo local Next.js. A [pré-validação do protótipo](DESIGN_SYSTEM_PROTOTYPE_VALIDATION.md) liberou a execução do recorte autorizado. A matriz fecha 25 componentes P0 e oito P1. A DataTable inclui a base semântica e os controles compostos explicitamente autorizados. Ordenação independente, densidade compacta e visibilidade de colunas permanecem no backlog.

| ID | Componente | Prioridade | Critério proposto a validar | Módulos consumidores | Status inicial |
|---|---|---|---|---|---|
| DS-C01 | Button | P0 | Um acionamento com Enter ou Espaço e nenhum quando inativo | AUTH ACL PRJ CASE EXEC BUG | Aguardando validação prévia |
| DS-C02 | Input | P0 | Digitar altera valor e erro é anunciado ao focar | AUTH PRJ REQ CASE BUG | Aguardando validação prévia |
| DS-C03 | Textarea | P0 | Quebras são preservadas ao editar | REQ CASE EXEC BUG EXP | Aguardando validação prévia |
| DS-C04 | Select | P0 | A seleção por teclado chega ao consumidor uma vez | PRJ CASE EXEC BUG SLA | Aguardando validação prévia |
| DS-C05 | Checkbox | P0 | Estado misto é anunciado e muda ao acionar | ACL CASE PLAN WORK | Aguardando validação prévia |
| DS-C06 | Radio | P0 | Somente uma opção fica ativa ao usar setas | CASE EXEC IMP SLA | Aguardando validação prévia |
| DS-C08 | Badge | P0 | Texto tem leitura equivalente em ambos os temas | PRJ CASE EXEC BUG MET | Aguardando validação prévia |
| DS-C11 | Separator | P0 | Separador decorativo não é anunciado | PRJ WORK REP | Aguardando validação prévia |
| DS-C12 | Icon | P0 | Ícone sozinho tem nome quando comunica informação | Todos os módulos | Aguardando validação prévia |
| DS-C13 | Link | P0 | Enter navega e item atual é anunciado | PRJ REQ WORK REP | Aguardando validação prévia |
| DS-C14 | Card | P0 | Conteúdo longo quebra sem ocultar ações | PRJ WORK MET REP | Aguardando validação prévia |
| DS-C15 | FormField | P0 | O controle expõe descrição e erro no estado inválido | AUTH PRJ REQ CASE EXEC BUG | Aguardando validação prévia |
| DS-C16 | Label | P0 | Clique e nome acessível apontam para o mesmo campo | AUTH ACL PRJ CASE BUG | Aguardando validação prévia |
| DS-C17 | ValidationMessage | P0 | Mensagem fica vinculada ao campo e anúncio é moderado | AUTH PRJ REQ CASE EXEC BUG | Aguardando validação prévia |
| DS-C22 | Sidebar | P0 | Colapsa e expande por teclado sem perder destino ativo | PRJ REQ CASE WORK MET | Aguardando validação prévia |
| DS-C23 | Header | P1 | Ações permanecem acessíveis com zoom e reflow | PRJ REQ EXEC BUG WORK | Aguardando validação prévia |
| DS-C24 | Breadcrumb | P1 | Último item é identificado como página atual | PRJ REQ CASE PLAN EXEC | Aguardando validação prévia |
| DS-C25 | Tabs | P0 | Alternância por teclado mostra o painel correto | PRJ CASE PLAN EXEC BUG MET | Aguardando validação prévia |
| DS-C27 | Pagination | P1 | Não emite página fora do intervalo | REQ CASE BUG WORK AUD | Aguardando validação prévia |
| DS-C28 | ProjectNavigation | P1 | Voltar restaura estado da demonstração por teclado | PRJ REQ CASE PLAN EXEC BUG | Aguardando validação prévia |
| DS-C29 | DataTable | P0 | Cabeçalhos se mantêm associados e controles operam por teclado | REQ CASE BUG AUD MET | Aguardando validação prévia |
| DS-C30 | FilterPanel | P1 | Aplicar/limpar preserva agrupamento e reflete valores | WORK CASE BUG MET SLA | Aguardando validação prévia |
| DS-C33 | EmptyState | P0 | Distingue ausência de dados e busca sem resultados | PRJ REQ CASE WORK MET | Aguardando validação prévia |
| DS-C34 | StatusIndicator | P0 | Texto e tom representam mesmo estado em ambos os temas | EXEC BUG RET AUD MET | Aguardando validação prévia |
| DS-C35 | MetricCard | P1 | Mostra valor sintético, unidade e fallback sem cálculo | MET SLA REP | Aguardando validação prévia |
| DS-C36 | Dialog | P0 | Teclado abre, fecha e volta ao disparador | PRJ CASE BUG ACL | Aguardando validação prévia |
| DS-C37 | Drawer | P1 | Conteúdo do painel utilizável a 320 px por teclado | WORK MET CASE BUG | Aguardando validação prévia |
| DS-C39 | ConfirmationDialog | P1 | Escape cancela e confirmar chama callback uma vez | ACL PRJ CASE BUG | Aguardando validação prévia |
| DS-C42 | Alert | P0 | Tom e mensagem permanecem legíveis e sem duplicação | AUTH EXEC BUG IMP SLA | Aguardando validação prévia |
| DS-C43 | Skeleton | P0 | Movimento reduzido produz versão estática | PRJ CASE WORK MET | Aguardando validação prévia |
| DS-C44 | Spinner | P0 | Indicador continua compreensível sem animação | AUTH EXEC BUG WORK | Aguardando validação prévia |
| DS-C46 | ErrorState | P0 | Retentar por teclado preserva foco e mostra busy | PRJ CASE EXEC BUG WORK | Aguardando validação prévia |
| DS-C47 | LoadingState | P0 | Rótulo anunciado e layout mantém estabilidade | PRJ CASE EXEC MET | Aguardando validação prévia |

Os demais 14 P1 e sete itens especializados mantêm seu adiamento. O plano e o inventário completos seguem como referências. [Plano](DESIGN_SYSTEM_PLAN.md) · [Inventário](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)
