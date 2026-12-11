import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { LlmService } from './llm.service.js';
import { LLM_PROVIDER } from './llm.provider.js';

import { OpenAiProvider } from './providers/openai.provider.js';
import { OllamaProvider } from './providers/ollama.provider.js';

@Module({
  providers: [
    LlmService,
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const provider = configService
          .get<string>('LLM_PROVIDER', 'ollama')
          .toLowerCase();

        switch (provider) {
          case 'ollama':
            return new OllamaProvider(configService);

          case 'openai':
            return new OpenAiProvider(configService);

          default:
            throw new Error(`Unsupported LLM_PROVIDER: ${provider}`);
        }
      },
    },
  ],
  exports: [LlmService, LLM_PROVIDER],
})
export class LlmModule {}
