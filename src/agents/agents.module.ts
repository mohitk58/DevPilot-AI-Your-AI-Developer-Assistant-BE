import { Module } from '@nestjs/common';

import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';
import { LlmModule } from '../llm/llm.module.js';
import { IssueAnalysisService } from './issue-analysis.service.js';

@Module({
  imports: [LlmModule],
  controllers: [AgentsController],
  providers: [AgentsService, IssueAnalysisService],
})
export class AgentsModule {}
