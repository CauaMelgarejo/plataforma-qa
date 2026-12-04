# Pré-validação do protótipo — Etapa 02

04/12/2026. Chromium existente via Playwright 1.65.2, servidor HTTP temporário vinculado a 127.0.0.1 com porta dinâmica. A alternativa A foi conferida em claro e escuro nas resoluções 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024 e 390×844. Sem erro JavaScript ou overflow global nas 12 combinações. Confirmados colapso desktop, filtro de status, busca, paginação, vazio, painel com Escape e retorno de foco, formulário, confirmação e feedback.

| Observação antes da implementação | Tratamento no catálogo |
|---|---|
| A confirmação aberta por botão da aba de componentes poderia devolver foco ao primeiro CTA da página. | Manter a origem efetiva quando abrir, confirmar ou cancelar. |
| Sidebar móvel do protótipo usa sobreposição e não oferece Escape. | Usar expansão em fluxo e fechamento por teclado com retorno. |
| Navegação contextual era estática. Alguns P0 ainda não tinham exemplos próprios. | Catálogo incorpora contexto sintético com retorno e documentação dos 33 itens. |
| O protótipo não comprovava anúncio por leitor de tela. | Validar separadamente e registrar limitações. |

O gate visual confirmou a base visual e roteiro demonstrativo. A autorização atual resolve os pontos de escolha em aberto no plano. A DataTable compõe filtragem e paginação autorizadas, sem controles de ordenação e visibilidade de coluna. Tooltip não é dependência da Sidebar neste recorte.

[Claro](evidencias/design-system/prototipo/a-claro.png) · [Escuro](evidencias/design-system/prototipo/a-escuro.png) · [Mobile](evidencias/design-system/prototipo/a-mobile.png) · [Formulário](evidencias/design-system/prototipo/a-formulario.png) · [Confirmação](evidencias/design-system/prototipo/a-confirmacao.png) · [Painel](evidencias/design-system/prototipo/a-painel-lateral.png) · [Estados](evidencias/design-system/prototipo/a-estados.png)
