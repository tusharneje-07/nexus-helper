import OpenAI from 'openai';
import { AIProvider, AIConfig } from './types.js';

export class GroqProvider implements AIProvider {
  name = 'groq';
  private client: OpenAI;
  private model: string;

  constructor(config: AIConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl || 'https://api.groq.com/openai/v1',
    });
    this.model = config.model || 'llama-3.3-70b-versatile';
  }

  async generateCompletion(prompt: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a structured output generator. Follow the user instructions precisely.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2048,
      });

      const choice = response.choices[0];
      if (!choice) {
        throw new Error(`No choices returned from Groq. Model: ${this.model}`);
      }

      // Some models (like openai/gpt-oss-120b) use a reasoning field
      // Try content first, then reasoning field
      let content = choice.message?.content;
      
      // If content is empty but reasoning exists, extract the final answer from reasoning
      if (!content && (choice.message as any)?.reasoning) {
        const reasoning = (choice.message as any).reasoning as string;
        // For reasoning models, we need to parse the final output
        // The reasoning contains the thinking process, but we need the actual commit message
        // Since the model was cut off (finish_reason: "length"), we should increase max_tokens
        throw new Error(`Model ${this.model} is a reasoning model that exceeded token limit. Try a different model or increase max_tokens.`);
      }

      if (!content) {
        // Log the full response to help debug
        console.error('Groq API response:', JSON.stringify(response, null, 2));
        throw new Error(`No content returned from Groq. Model: ${this.model}. Response: ${JSON.stringify(response.choices)}`);
      }

      return content.trim();
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Groq API error: ${error.message}`);
      }
      throw new Error('Unknown error occurred while calling Groq API');
    }
  }
}
