# Etapa 03 — Relatório de performance complementar

**Data:** 04/12/2026  
**Ambiente:** Windows 11 x64, Node 24.22.3, Intel Core i5-12400F, 12 processadores lógicos disponíveis, 12.121 MiB de RAM visíveis ao Node. Next e Nest compilados, PostgreSQL 17.12 descartável em loopback, navegador disponível para E2E e cliente HTTP do Playwright para medição. Sem ambiente compartilhado, serviço de produção ou dados reais. [Configuração](../../playwright.identity.config.ts) · [Medição](../../tests/identity/complementary-performance.spec.ts)

## Metodologia

Na medição original, registrada como P95 de **1,21 s**, 20 clientes distintos lançaram o fluxo em uma rajada. Cada amostra começava antes do GET de desafio CSRF e terminava após POST de login e GET de identidade da sessão, no BFF. P95 era a 19ª posição ordenada das 20 durações. Todos os clientes retornaram 201 no login e 200 na consulta da sessão. Essa duração agrega o desafio, a autenticação, o Argon2id e a consulta. [Teste histórico](../../tests/identity/identity.spec.ts) · [Evidência original](AUTH_SECURITY_TEST_REPORT.md)

O reteste registra cada chamada e mantém a instrumentação da cadeia completa. O relógio monotônico do cliente mede o percurso até a resposta. As 20 sessões são de contas fictícias distintas. Depois, um único administrador faz 20 séries sequenciais de consulta de usuários, consulta de equipes, criação e arquivamento de uma equipe fictícia. O lote HTTP contém 143 chamadas distintas, incluindo duas emissões auxiliares de CSRF e o login administrativo. A cadeia representa 20 agregados das mesmas 60 chamadas e não é somada como tráfego adicional.

A autorização isolada chama o avaliador Nest com Prisma e a conta ADM em 20 amostras sequenciais. Argon2id é medido isoladamente em outras 20 derivações sequenciais, com nonce aleatório, tag de 32 bytes, memória de 64 MiB, três passagens e paralelismo 4. Os parâmetros da aplicação foram mantidos. P50, P95 e P99 usam posição `ceil(p × n)` na sequência ordenada. Com 20 amostras, P99 equivale ao maior valor observado.

## Resultado do reteste

| Operação | Amostras | P50 (ms) | P95 (ms) | P99 (ms) | Erros | Comparação com 500 ms |
|---|---:|---:|---:|---:|---:|---|
| Cadeia CSRF + login + sessão | 20 | 900 | 1.173 | 1.177 | 0 | Fora da comparação por requisição individual. |
| Desafio CSRF | 22 | 279 | 346 | 353 | 0 | Abaixo de 500 ms como chamada isolada no ensaio. Inclui 20 solicitações concorrentes. |
| Login completo | 20 | 575 | 817 | 832 | 0 | Acima do referencial de 500 ms nesta rajada. Caminho criptográfico pesado com fila, separado das consultas comuns. |
| Consulta da própria sessão | 20 | 24 | 46 | 72 | 0 | Abaixo de 500 ms. |
| Autorização direta com Prisma | 20 | 2 | 10 | 39 | 0 | Subcomponente local, sem transporte HTTP. |
| Consulta de usuários | 20 | 6 | 9 | 10 | 0 | Abaixo de 500 ms. |
| Consulta de equipes | 20 | 6 | 8 | 9 | 0 | Abaixo de 500 ms. |
| Criar equipe | 20 | 8 | 11 | 13 | 0 | Abaixo de 500 ms. |
| Arquivar equipe | 20 | 8 | 11 | 12 | 0 | Abaixo de 500 ms. |
| Argon2id direto | 20 | 70 | 73 | 76 | 0 | Derivação isolada, sem transporte, fila de login ou banco. |

O primeiro reteste instrumentado registrou P95 de 1.371 ms na cadeia, 983 ms no login e 58 ms na consulta de sessão. Uma segunda execução corrigiu a conversão do contador de CPU em locale pt-BR e forneceu os dados acima. A variação entre rodadas é apresentada para evitar tratar uma rajada única como capacidade constante.

## CPU e memória

Na janela HTTP medida de aproximadamente 1.880 ms, o contador de CPU aumentou 703 ms no processo Next e 8.078 ms no processo Nest. CPU acumula tempo em múltiplas threads. Em relação à disponibilidade teórica de 12 processadores lógicos, correspondem aproximadamente a 3,1% e 35,8% da janela, com leitura pontual por PID. RSS observado no fim e pico desde a inicialização do processo ficaram em **124,7 / 130,4 MiB** para Next e **176,9 / 405,6 MiB** para Nest.

As 20 derivações diretas consumiram 3.516 ms de CPU no processo cliente. O pico de RSS desse processo desde sua inicialização foi 338,1 MiB, que inclui Playwright e outras medições. CPU/RSS do PostgreSQL não foram isoladas. Os snapshots por PID não equivalem a perfil contínuo ou medição de capacidade de implantação.

## Limitações e recomendação

As consultas comuns ficaram entre 8 e 46 ms de P95 no recorte HTTP medido de massa pequena, quente após os primeiros acessos e sem rede externa. A rajada de login ultrapassou 500 ms. Os 73 ms de P95 da derivação direta não explicam sozinhos os 817 ms do login, que incluem fila concorrente, persistência, limitação de tentativas, CPU e transporte local. Não somar os P95 de componentes nem comparar a cadeia composta com a meta de uma consulta individual.

Para homologação, medir em topologia autorizada com massa representativa, execução sustentada, aquecimento explícito, comparação de cache frio e quente, contadores separados de banco e observação do backlog e da taxa de erros. Manter os parâmetros criptográficos aprovados. Se a experiência exigir menor espera em rajadas, avaliar primeiro capacidade de CPU/memória, concorrência segura e backpressure. [Metas oficiais](../04-architecture/ARCHITECTURE.md) · [Relatório complementar](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md)
