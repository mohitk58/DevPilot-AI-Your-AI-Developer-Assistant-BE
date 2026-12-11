import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import {
  LlmGenerationOptions,
  LlmGenerationResult,
  LlmMessage,
  LlmProvider,
} from '../llm.provider.js';

@Injectable()
export class OpenAiProvider implements LlmProvider {
  private readonly openai: OpenAI;
  private readonly model: string;

  private readonly logger = new Logger(OpenAiProvider.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');

    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured.');
    }

    this.model = this.configService.get<string>('OPENAI_MODEL', 'gpt-4.1-mini');

    this.openai = new OpenAI({
      apiKey,
      timeout: 30_000,
      maxRetries: 2,
    });
  }

  async generate(
    messages: LlmMessage[],
    options: LlmGenerationOptions = {},
  ): Promise<LlmGenerationResult> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages,
        temperature: options.temperature ?? 0.2,
        max_completion_tokens: options.maxTokens ?? 2000,
      });

      const content = response.choices[0]?.message.content;

      if (!content) {
        throw new ServiceUnavailableException(
          'The AI provider returned an empty response.',
        );
      }

      return {
        content,
        model: response.model,
        usage: {
          promptTokens: response.usage?.prompt_tokens ?? 0,
          completionTokens: response.usage?.completion_tokens ?? 0,
          totalTokens: response.usage?.total_tokens ?? 0,
        },
      };
    } catch (error: unknown) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      if (error instanceof OpenAI.APIError) {
        this.logger.error(
          `OpenAI API error: ${JSON.stringify({
            status: error.status,
            code: error.code,
            type: error.type,
            requestId: error.requestID,
            message: error.message,
          })}`,
        );
      } else {
        this.logger.error(
          'OpenAI request failed',
          error instanceof Error
            ? `${error.name}: ${error.message}`
            : 'Unknown error',
        );
      }

      throw new ServiceUnavailableException(
        'AI provider request failed. Please try again later.',
      );
    }
  }
}
