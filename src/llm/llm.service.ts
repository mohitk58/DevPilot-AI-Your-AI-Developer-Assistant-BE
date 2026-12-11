import { Inject, Injectable } from '@nestjs/common';

import { LLM_PROVIDER } from './llm.provider.js';

import type {
  LlmGenerationOptions,
  LlmGenerationResult,
  LlmMessage,
  LlmProvider,
} from './llm.provider.js';

@Injectable()
export class LlmService {
  constructor(
    @Inject(LLM_PROVIDER)
    private readonly provider: LlmProvider,
  ) {}

  async generate(
    messages: LlmMessage[],
    options?: LlmGenerationOptions,
  ): Promise<LlmGenerationResult> {
    return this.provider.generate(messages, options);
  }
}
