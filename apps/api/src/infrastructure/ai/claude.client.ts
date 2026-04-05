import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "@repo/config";

/**
 * Anthropic Claude client wrapper.
 * Injected via DI — all domain use cases call IScriptGenerator/IHookScorer
 * ports which delegate to this adapter internally.
 */
export class ClaudeClient {
  readonly client: Anthropic;

  constructor(env: Pick<Env, "ANTHROPIC_API_KEY">) {
    this.client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }

  /**
   * Send a message to Claude and return the text response.
   * The caller is responsible for prompt construction and response parsing.
   */
  async complete(params: {
    model?: string;
    system?: string;
    prompt: string;
    maxTokens?: number;
    temperature?: number;
  }): Promise<string> {
    const message = await this.client.messages.create({
      model: params.model ?? "claude-sonnet-4-5",
      max_tokens: params.maxTokens ?? 4096,
      system: params.system,
      messages: [{ role: "user", content: params.prompt }],
    });

    const content = message.content[0];
    if (!content || content.type !== "text") {
      throw new Error("Unexpected response format from Claude API");
    }

    return content.text;
  }
}
