export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmGenerationOptions {
  temperature?: number;
  maxTokens?: number;
}

export interface LlmGenerationResult {
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface LlmProvider {
  generate(
    messages: LlmMessage[],
    options?: LlmGenerationOptions,
  ): Promise<LlmGenerationResult>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
