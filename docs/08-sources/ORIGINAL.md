# Documento original — referência histórica
As decisões posteriores prevalecem.

1. CONTEXTO DO PROJETO

Desenvolva uma aplicação web, uma plataforma de gerenciamento de qualidade de software (Software Testing Management Platform).

O objetivo é centralizar o trabalho de profissionais de QA (Quality Assurance), permitindo organizar projetos, documentar cenários de teste, executar testes, registrar evidências, gerenciar bugs e acompanhar indicadores de qualidade.

O projeto deve ser desenvolvido com visão de produto comercial, arquitetura escalável e código organizado, permitindo futuras expansões, incluindo integração com inteligência artificial.

Importante: O foco inicial é entregar um MVP realmente funcional. Não desenvolver funcionalidades futuras antes de concluir e validar os módulos essenciais.

2. OBJETIVOS DO MVP

O sistema deve permitir que um profissional de QA consiga:

- Criar e gerenciar projetos.
- Organizar projetos por módulos e funcionalidades.
- Criar, editar e excluir cenários de teste.
- Criar passos de execução para cada cenário.
- Criar ciclos de testes.
- Associar cenários aos ciclos.
- Executar testes e registrar resultados.
- Anexar evidências.
- Registrar e acompanhar bugs.
- Criar cards de atividades.
- Visualizar métricas e indicadores.
- Consultar o histórico de execuções.

3. TECNOLOGIAS

Utilize preferencialmente:

Frontend

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Biblioteca de componentes moderna e consistente.
- Lucide Icons.

Backend

- API própria utilizando Next.js ou arquitetura backend separada, conforme a necessidade.
- TypeScript.
- Validação de dados com Zod.

Banco de dados

- PostgreSQL.
- Prisma ORM.

Autenticação

- Login com e-mail e senha.
- Senhas armazenadas com hash seguro.
- Controle de sessão.
- Proteção de rotas autenticadas.

Armazenamento

- Estrutura preparada para armazenamento externo de imagens e arquivos.
- No desenvolvimento, utilizar armazenamento local ou solução compatível com o ambiente.

4. IDENTIDADE VISUAL E EXPERIÊNCIA

O sistema deve possuir uma interface moderna, profissional, minimalista e intuitiva.

Referências visuais:

- Linear.
- Jira.
- TestRail.
- Azure DevOps.

Diretrizes:

- Layout com sidebar lateral.
- Navegação intuitiva.
- Dashboard com indicadores.
- Tabelas organizadas.
- Cards com informações relevantes.
- Modais para criação e edição.
- Formulários bem estruturados.
- Feedback visual para ações realizadas.
- Estados de carregamento.
- Mensagens de erro e sucesso.
- Interface responsiva para desktop, tablet e celular.

Evitar excesso de informações na mesma tela.

Utilizar uma identidade visual própria, com tipografia consistente, ícones padronizados, espaçamentos equilibrados e componentes reutilizáveis.

5. MÓDULOS DA PLATAFORMA

5.1 Dashboard

Criar uma tela inicial contendo:

- Total de projetos.
- Total de cenários cadastrados.
- Total de execuções.
- Testes aprovados.
- Testes reprovados.
- Testes bloqueados.
- Bugs abertos.
- Bugs resolvidos.
- Taxa de aprovação.
- Gráfico de execução dos testes.
- Atividades recentes.

Os indicadores devem utilizar dados reais do banco de dados, não valores estáticos.

5.2 Gerenciamento de projetos

Permitir:

- Criar projetos.
- Editar projetos.
- Arquivar projetos.
- Consultar detalhes.
- Definir descrição.
- Definir responsável.
- Definir status.
- Criar módulos dentro dos projetos.

Cada projeto deve possuir seus próprios cenários, ciclos, execuções e bugs.

5.3 Cenários de teste

Criar um módulo completo de gerenciamento de casos de teste.

Cada cenário deve possuir:

- ID automático.
- Título.
- Descrição.
- Projeto relacionado.
- Módulo relacionado.
- Tipo de teste.
- Prioridade.
- Pré-condições.
- Massa de dados, quando aplicável.
- Responsável.
- Status.
- Data de criação.
- Data de atualização.

Tipos de teste iniciais:

- Funcional.
- Regressão.
- Smoke.
- Exploratório.
- Integração.
- API.
- Segurança.
- Usabilidade.

Cada cenário deverá possuir passos individuais.

Estrutura de cada passo:

- Número sequencial.
- Ação a executar.
- Resultado esperado.

Permitir adicionar, editar, remover e reordenar passos.

5.4 Ciclos de teste

Permitir criar ciclos de execução vinculados a um projeto.

Cada ciclo deve conter:

- Nome.
- Descrição.
- Projeto.
- Responsável.
- Data de início.
- Data de encerramento.
- Status.

Permitir adicionar cenários existentes ao ciclo, sem duplicar os registros originais.

5.5 Execução de testes

Criar uma interface específica para execução dos cenários.

Cada execução deverá registrar:

- Cenário relacionado.
- Ciclo relacionado.
- Responsável pela execução.
- Data e horário.
- Ambiente utilizado.
- Resultado esperado.
- Resultado obtido.
- Status da execução.

Status disponíveis:

- Não executado.
- Aprovado.
- Reprovado.
- Bloqueado.
- Ignorado.

Cada passo deverá permitir registrar seu resultado individual.

Quando um cenário for reprovado, permitir registrar um defeito ou vincular um bug existente.

As execuções devem manter histórico. Uma nova execução nunca deverá sobrescrever os resultados anteriores.

5.6 Evidências

Criar um módulo de evidências integrado aos cenários, passos, execuções e bugs.

Permitir:

- Upload de imagens.
- Upload de vídeos.
- Upload de documentos.
- Visualização dos arquivos.
- Download.
- Descrição da evidência.
- Data de envio.
- Responsável pelo envio.

Formatos iniciais:

- PNG.
- JPG.
- JPEG.
- WEBP.
- PDF.
- MP4.

Cada evidência deve estar associada a uma entidade do sistema, com controle de acesso e rastreabilidade.

5.7 Gestão de bugs

Criar um módulo de gerenciamento de defeitos.

Cada bug deve conter:

- ID automático.
- Título.
- Descrição.
- Projeto.
- Módulo.
- Cenário relacionado.
- Execução relacionada.
- Passos para reprodução.
- Resultado obtido.
- Resultado esperado.
- Severidade.
- Prioridade.
- Responsável.
- Evidências.
- Data de criação.
- Histórico de alterações.

Severidades:

- Crítica.
- Alta.
- Média.
- Baixa.

Status:

- Aberto.
- Em análise.
- Em desenvolvimento.
- Corrigido.
- Em reteste.
- Reaberto.
- Resolvido.
- Cancelado.

5.8 Cards de atividades

Criar um módulo simples de gerenciamento de tarefas.

Cada card deverá conter:

- Título.
- Descrição.
- Projeto.
- Responsável.
- Prioridade.
- Status.
- Data de criação.
- Prazo.

Disponibilizar visualização em formato Kanban.

Colunas iniciais:

- A fazer.
- Em andamento.
- Em revisão.
- Concluído.

5.9 Métricas e relatórios

Criar uma página de indicadores com dados consolidados.

Indicadores obrigatórios:

- Total de cenários.
- Total de execuções.
- Taxa de aprovação.
- Taxa de reprovação.
- Testes bloqueados.
- Cobertura de execução dos cenários.
- Bugs encontrados por ciclo.
- Bugs por severidade.
- Bugs resolvidos.
- Bugs reabertos.

Permitir filtrar os indicadores por:

- Projeto.
- Ciclo.
- Período.

Utilizar gráficos para facilitar a interpretação dos dados.

Definições:

Taxa de aprovação = testes aprovados / testes executados × 100.

Taxa de reprovação = testes reprovados / testes executados × 100.

Cobertura de execução = cenários executados / cenários planejados × 100.

Desconsiderar execuções não realizadas dos cálculos de aprovação e reprovação.

6. MODELO DE DADOS

Estruturar o banco de dados com as seguintes entidades principais:

- User
- Project
- ProjectModule
- TestCase
- TestStep
- TestCycle
- TestCycleCase
- TestExecution
- TestStepExecution
- Evidence
- Bug
- BugHistory
- TaskCard

Definir corretamente:

- Chaves primárias.
- Chaves estrangeiras.
- Relacionamentos.
- Restrições de integridade.
- Datas de criação e atualização.
- Índices necessários.

Um cenário poderá participar de vários ciclos.

Um cenário poderá possuir diversas execuções.

Uma execução deverá preservar seu histórico.

Um bug poderá estar associado a uma ou mais execuções, quando aplicável.

As evidências deverão possuir relacionamentos claros com os registros aos quais pertencem.

Preparar o modelo para permitir múltiplos usuários e futuras organizações.

7. REGRAS DE NEGÓCIO IMPORTANTES

1. Não permitir execução de cenário inexistente ou arquivado.
2. Não sobrescrever execuções anteriores.
3. Não permitir que um usuário acesse dados de projetos sem autorização.
4. Não excluir definitivamente registros históricos importantes sem regras explícitas.
5. Ao reprovar uma execução, permitir registrar um bug.
6. Ao corrigir um bug, permitir que o QA execute novamente o cenário.
7. Manter rastreabilidade entre projeto, cenário, ciclo, execução, evidência e bug.
8. Atualizar os indicadores conforme os dados reais.
9. Validar todos os campos obrigatórios.
10. Exibir mensagens claras quando uma operação não puder ser realizada.

8. INTELIGÊNCIA ARTIFICIAL — PREPARAÇÃO FUTURA

Não implementar a inteligência artificial nesta primeira versão.

Entretanto, organizar a arquitetura para permitir futuramente:

- Geração automática de cenários.
- Análise de histórias de usuário.
- Sugestão de cenários negativos.
- Identificação de lacunas de cobertura.
- Sugestão de testes de regressão.
- Apoio na documentação de bugs.

A integração deverá ser independente dos módulos principais.

9. SEGURANÇA E QUALIDADE

Implementar:

- Validação no frontend e backend.
- Autorização no servidor.
- Proteção de rotas.
- Proteção contra acesso indevido a dados de outros projetos.
- Hash seguro de senhas.
- Validação de arquivos enviados.
- Limitação de tamanho de upload.
- Tratamento centralizado de erros.
- Logs de operações importantes.
- Proteção contra vulnerabilidades comuns de aplicações web.

Não confiar exclusivamente nas validações realizadas pelo navegador.

10. ORGANIZAÇÃO DO DESENVOLVIMENTO

Antes de implementar:

1. Analise a estrutura existente do repositório.
2. Identifique tecnologias e dependências existentes.
3. Apresente uma proposta de arquitetura.
4. Defina os relacionamentos do banco.
5. Apresente a estrutura de pastas.
6. Identifique possíveis riscos técnicos.

Não sobrescreva arquivos existentes sem verificar seu conteúdo.

Desenvolva por módulos, garantindo que cada módulo funcione antes de avançar.

11. CRITÉRIOS DE ACEITE DO MVP

O MVP somente será considerado funcional quando for possível:

1. Criar uma conta e realizar login.
2. Criar um projeto.
3. Criar módulos.
4. Cadastrar cenários com múltiplos passos.
5. Criar um ciclo de teste.
6. Adicionar cenários ao ciclo.
7. Executar os cenários.
8. Registrar resultados por passo.
9. Anexar evidências.
10. Criar bugs relacionados às execuções.
11. Criar e movimentar cards Kanban.
12. Consultar métricas calculadas a partir do banco.
13. Consultar o histórico das execuções.
14. Garantir isolamento e autorização dos dados.

12. DIRETRIZ FINAL

O objetivo não é produzir somente uma interface visual demonstrativa.

Desenvolva um produto funcional, com operações reais de cadastro, consulta, edição e exclusão controlada, persistência no banco de dados, validações, relacionamentos e fluxos completos.

Priorize organização, facilidade de manutenção, experiência do usuário e confiabilidade dos dados.

Não implemente tudo de uma vez. Primeiro apresente a arquitetura e o planejamento técnico. Aguarde a validação antes de iniciar o desenvolvimento.

O resultado deve ser uma primeira versão sólida, preparada para evoluir para uma plataforma completa de gestão de qualidade de software.
