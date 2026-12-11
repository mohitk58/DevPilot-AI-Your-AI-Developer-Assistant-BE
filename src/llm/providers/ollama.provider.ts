import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  LlmGenerationOptions,
  LlmGenerationResult,
  LlmMessage,
  LlmProvider,
} from '../llm.provider.js';

interface OllamaChatResponse {
  model: string;
  message?: {
    content?: string;
  };
  prompt_eval_count?: number;
  eval_count?: number;
}

@Injectable()
export class OllamaProvider implements LlmProvider {
  private readonly logger = new Logger(OllamaProvider.name);
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService
      .get<string>('OLLAMA_BASE_URL', 'http://localhost:11434')
      .replace(/\/+$/, '');

    this.model = this.configService.get<string>('OLLAMA_MODEL', 'qwen2.5:3b');
  }

  async generate(
    messages: LlmMessage[],
    options: LlmGenerationOptions = {},
  ): Promise<LlmGenerationResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          stream: false,
          options: {
            temperature: options.temperature ?? 0.2,
            num_predict: options.maxTokens ?? 2000,
          },
        }),
        signal: AbortSignal.timeout(120_000),
      });

      if (!response.ok) {
        const errorBody = await response.text();

        this.logger.error(
          `Ollama API error: status=${response.status}, message=${errorBody.slice(0, 500)}`,
        );

        throw new ServiceUnavailableException(
          'Local AI provider request failed.',
        );
      }

      const result = (await response.json()) as OllamaChatResponse;

      const content = result.message?.content;

      if (!content?.trim()) {
        throw new ServiceUnavailableException(
          'The AI provider returned an empty response.',
        );
      }

      return {
        content,
        model: result.model,
        usage: {
          promptTokens: result.prompt_eval_count ?? 0,
          completionTokens: result.eval_count ?? 0,
          totalTokens:
            (result.prompt_eval_count ?? 0) + (result.eval_count ?? 0),
        },
      };
    } catch (error: unknown) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      this.logger.error(
        'Ollama request failed',
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : 'Unknown error',
      );

      throw new ServiceUnavailableException(
        'Local AI provider request failed. Please try again later.',
      );
    }
  }
}
