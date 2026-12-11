import { Module } from '@nestjs/common';
import Joi from 'joi';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthModule } from './health/health.module.js';
import { AgentsModule } from './agents/agents.module.js';
import { DatabaseModule } from './database/database.module.js';
import { GithubModule } from './github/github.module.js';
import { LlmModule } from './llm/llm.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),

        PORT: Joi.number().port().default(3000),

        LLM_PROVIDER: Joi.string().valid('openai', 'ollama').default('ollama'),

        OPENAI_API_KEY: Joi.when('LLM_PROVIDER', {
          is: 'openai',
          then: Joi.string().trim().min(1).required(),
          otherwise: Joi.optional(),
        }),

        OPENAI_MODEL: Joi.string().trim().min(1).default('gpt-4.1-mini'),
      }),
    }),

    HealthModule,
    AgentsModule,
    DatabaseModule,
    GithubModule,
    LlmModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
