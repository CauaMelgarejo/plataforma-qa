# Etapa 04 — Cobertura das operações REST

Gerado a partir dos caminhos publicados no OpenAPI local em 04/12/2026. A lista confirma existência no contrato. Os cenários por família abaixo indicam evidência dinâmica seletiva.

| Método | Caminho | Operação | Respostas declaradas | Família |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/projects` | `listProjects` | 200, 401, 403, 404, 422 | PRJ |
| POST | `/api/v1/projects` | `createProject` | 201, 401, 403, 404, 409, 422 | PRJ |
| GET | `/api/v1/projects/options/principals` | `listProjectPrincipalOptions` | 200, 401, 403, 404, 422 | PRJ |
| GET | `/api/v1/projects/{projectId}` | `getProject` | 200, 401, 403, 404, 422 | PRJ |
| PATCH | `/api/v1/projects/{projectId}` | `updateProject` | 200, 401, 403, 404, 409, 422 | PRJ |
| POST | `/api/v1/projects/{projectId}/archive` | `archiveProject` | 200, 401, 403, 404, 409, 422 | PRJ |
| POST | `/api/v1/projects/{projectId}/reactivate` | `reactivateProject` | 200, 401, 403, 404, 409, 422 | PRJ |
| PUT | `/api/v1/projects/{projectId}/depth-limit` | `setProjectDepthLimit` | 200, 401, 403, 404, 409, 422 | PRJ |
| PUT | `/api/v1/projects/{projectId}/principal` | `transferProjectPrincipal` | 200, 401, 403, 404, 409, 422 | PRJ |
| GET | `/api/v1/projects/{projectId}/modules` | `listProjectModules` | 200, 401, 403, 404, 422 | Árvore |
| POST | `/api/v1/projects/{projectId}/modules` | `createProjectModule` | 201, 401, 403, 404, 409, 422 | Árvore |
| PUT | `/api/v1/projects/{projectId}/modules/order` | `orderProjectModules` | 200, 401, 403, 404, 409, 422 | Árvore |
| GET | `/api/v1/projects/{projectId}/modules/{moduleId}` | `getProjectModule` | 200, 401, 403, 404, 422 | Árvore |
| PATCH | `/api/v1/projects/{projectId}/modules/{moduleId}` | `updateProjectModule` | 200, 401, 403, 404, 409, 422 | Árvore |
| POST | `/api/v1/projects/{projectId}/modules/{moduleId}/move` | `moveProjectModule` | 200, 401, 403, 404, 409, 422 | Árvore |
| POST | `/api/v1/projects/{projectId}/modules/{moduleId}/archive` | `archiveProjectModule` | 200, 401, 403, 404, 409, 422 | Árvore |
| POST | `/api/v1/projects/{projectId}/modules/{moduleId}/reactivate` | `reactivateProjectModule` | 200, 401, 403, 404, 409, 422 | Árvore |
| GET | `/api/v1/projects/{projectId}/members` | `listProjectMembers` | 200, 401, 403, 404, 422 | ACL |
| POST | `/api/v1/projects/{projectId}/members` | `addProjectMember` | 201, 401, 403, 404, 409, 422 | ACL |
| POST | `/api/v1/projects/{projectId}/members/{memberId}/end` | `endProjectMembership` | 204, 401, 403, 404, 409, 422 | ACL |
| PUT | `/api/v1/projects/{projectId}/members/{memberId}/manager` | `setProjectMemberManager` | 200, 401, 403, 404, 409, 422 | ACL |
| GET | `/api/v1/projects/{projectId}/options/members` | `listProjectMemberOptions` | 200, 401, 403, 404, 422 | ACL |
| GET | `/api/v1/projects/{projectId}/teams` | `listProjectTeams` | 200, 401, 403, 404, 422 | ACL |
| POST | `/api/v1/projects/{projectId}/teams` | `linkProjectTeam` | 201, 401, 403, 404, 409, 422 | ACL |
| POST | `/api/v1/projects/{projectId}/teams/{teamLinkId}/end` | `unlinkProjectTeam` | 204, 401, 403, 404, 409, 422 | ACL |
| GET | `/api/v1/projects/{projectId}/options/teams` | `listProjectTeamOptions` | 200, 401, 403, 404, 422 | ACL |
| POST | `/api/v1/projects/{projectId}/recover` | `recoverArchivedProjectManagement` | 204, 401, 403, 404, 409, 422 | ACL |
| GET | `/api/v1/projects/{projectId}/requirements` | `listRequirements` | 200, 401, 403, 404, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements` | `createRequirement` | 201, 401, 403, 404, 409, 422 | REQ |
| GET | `/api/v1/projects/{projectId}/requirements/matrix` | `getProjectTraceabilityMatrix` | 200, 401, 403, 404, 422 | REQ |
| GET | `/api/v1/projects/{projectId}/requirements/{requirementId}` | `getRequirement` | 200, 401, 403, 404, 422 | REQ |
| PATCH | `/api/v1/projects/{projectId}/requirements/{requirementId}` | `updateRequirement` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/archive` | `archiveRequirement` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/reactivate` | `reactivateRequirement` | 200, 401, 403, 404, 409, 422 | REQ |
| GET | `/api/v1/projects/{projectId}/requirements/{requirementId}/history` | `listRequirementHistory` | 200, 401, 403, 404, 422 | REQ |
| GET | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules` | `BusinessRulesController_list_v1` | 200, 401, 403, 404, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules` | `BusinessRulesController_create_v1` | 201, 401, 403, 404, 409, 422 | REQ |
| PUT | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules/order` | `BusinessRulesController_reorder_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| PATCH | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules/{itemId}` | `BusinessRulesController_update_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules/{itemId}/archive` | `BusinessRulesController_archive_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/business-rules/{itemId}/reactivate` | `BusinessRulesController_reactivate_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| GET | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria` | `AcceptanceCriteriaController_list_v1` | 200, 401, 403, 404, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria` | `AcceptanceCriteriaController_create_v1` | 201, 401, 403, 404, 409, 422 | REQ |
| PUT | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria/order` | `AcceptanceCriteriaController_reorder_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| PATCH | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria/{itemId}` | `AcceptanceCriteriaController_update_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria/{itemId}/archive` | `AcceptanceCriteriaController_archive_v1` | 200, 401, 403, 404, 409, 422 | REQ |
| POST | `/api/v1/projects/{projectId}/requirements/{requirementId}/acceptance-criteria/{itemId}/reactivate` | `AcceptanceCriteriaController_reactivate_v1` | 200, 401, 403, 404, 409, 422 | REQ |

## Evidência por família

- PRJ e ACL têm fluxos de sessão, escopo, vigência do vínculo, estado, equipe e recuperação em `tests/projects`.
- Árvore e REQ têm fluxos de revisão, hierarquia, requisitos, itens, histórico e matriz no mesmo diretório.
- `projects-schema.integration.test.ts` verifica restrições físicas. `project-authorization.test.ts` verifica a matriz dos perfis.
- Casos especificamente executados e limites constam do [relatório de testes](PROJECT_REQUIREMENTS_TEST_REPORT.md). Os códigos acima são declarados pelo contrato.
