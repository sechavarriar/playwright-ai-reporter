import Anthropic from '@anthropic-ai/sdk';
import { AIProvider } from './AIProvider.interface';
import { INSTRUCTIONS, MAX_RETRIES, MAX_TOKENS, modelOr, required } from './prompt';

export class ClaudeProvider implements AIProvider {
  private client = new Anthropic({ apiKey: required('ANTHROPIC_API_KEY'), maxRetries: MAX_RETRIES });

  async analyze(errorContext: string): Promise<string> {
    const response = await this.client.messages.create({
      model: modelOr('claude-haiku-5-5'),
      max_tokens: MAX_TOKENS,
      system: INSTRUCTIONS,
      messages: [{ role: 'user', content: errorContext }],
    });

    // The answer can come after a thinking block, so the text is found by its type
    const text = response.content.find((block) => block.type === 'text');
    if (!text?.text) throw new Error(`Claude returned no text (stop reason: ${response.stop_reason})`);
    return text.text;
  }
}
