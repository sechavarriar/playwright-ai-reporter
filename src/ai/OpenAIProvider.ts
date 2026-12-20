import OpenAI from 'openai';
import { AIProvider } from './AIProvider.interface';
import { INSTRUCTIONS, MAX_RETRIES, MAX_TOKENS, modelOr, required } from './prompt';

export class OpenAIProvider implements AIProvider {
  private client = new OpenAI({ apiKey: required('OPENAI_API_KEY'), maxRetries: MAX_RETRIES });

  async analyze(errorContext: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: modelOr('gpt-4o-mini'),
      messages: [
        { role: 'system', content: INSTRUCTIONS },
        { role: 'user', content: errorContext },
      ],
      max_completion_tokens: MAX_TOKENS,
    });

    const answer = response.choices[0]?.message?.content;
    if (!answer) throw new Error('OpenAI returned an empty answer');
    return answer;
  }
}
