import { AIProvider } from './AIProvider.interface';
import { GroqProvider } from './GroqProvider';
import { ClaudeProvider } from './ClaudeProvider';
import { OpenAIProvider } from './OpenAIProvider';

export function providerName(): string {
  return (process.env.AI_PROVIDER || 'groq').toLowerCase();
}

export function createProvider(): AIProvider {
  const name = providerName();

  switch (name) {
    case 'groq':
      return new GroqProvider();
    case 'claude':
      return new ClaudeProvider();
    case 'openai':
      return new OpenAIProvider();
    default:
      throw new Error(`Unknown AI_PROVIDER "${name}": use groq, claude or openai`);
  }
}
