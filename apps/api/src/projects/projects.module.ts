import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  CaseController,
  RequirementCasesController,
} from '../cases/case.controller.js';
import { CaseService } from '../cases/case.service.js';
import {
  AcceptanceCriteriaController,
  BusinessRulesController,
  RequirementsController,
} from '../requirements/requirements.controller.js';
import { RequirementItemsService } from '../requirements/requirement-items.service.js';
import { RequirementsService } from '../requirements/requirements.service.js';
import {
  ExecutionClockController,
  TestExecutionsController,
} from '../test-executions/test-executions.controller.js';
import { TestExecutionsService } from '../test-executions/test-executions.service.js';
import { TestPlansController } from '../test-plans/test-plans.controller.js';
import { TestPlansService } from '../test-plans/test-plans.service.js';
import { ProjectAclController } from './project-acl.controller.js';
import { ProjectAclService } from './project-acl.service.js';
import { ProjectAuthorizationService } from './project-authorization.service.js';
import { ProjectDomainService } from './project-domain.service.js';
import { ProjectController } from './project.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [
    ProjectController,
    ProjectAclController,
    RequirementsController,
    BusinessRulesController,
    AcceptanceCriteriaController,
    CaseController,
    RequirementCasesController,
    TestPlansController,
    TestExecutionsController,
    ExecutionClockController,
  ],
  providers: [
    ProjectAuthorizationService,
    ProjectDomainService,
    ProjectAclService,
    RequirementsService,
    RequirementItemsService,
    CaseService,
    TestPlansService,
    TestExecutionsService,
  ],
})
export class ProjectsModule {}
