import OpenAI from "openai";
import type { TokenUsageStats } from "./types";

export const MODELS = {
  sonnet: process.env.LITELLM_SONNET_MODEL || "claude-sonnet-5-5",
  haiku: process.env.LITELLM_HAIKU_MODEL || "claude-haiku",
} as const;

export type ModelTier = keyof typeof MODELS;

let cachedClient: OpenAI | null = null;

export function getLiteLLMClient(): OpenAI {
  if (cachedClient) return cachedClient;

  const apiKey = process.env.LITELLM_API_KEY;
  const baseURL =
    process.env.LITELLM_BASE_URL ||
    "https://apissidevbuddy-qa.ssidecisions.com/litellm/v1";

  if (!apiKey) {
    throw new Error(
      "LITELLM_API_KEY is not configured. Set it in .env.local or Vercel Environment Variables."
    );
  }

  cachedClient = new OpenAI({
    apiKey,
    baseURL,
    timeout: 45_000,
    maxRetries: 1,
  });

  return cachedClient;
}

/**
 * Extracts valid JSON from an LLM completion, handling markdown code fences
 * or leading/trailing prose gracefully.
 */
export function extractJsonFromText<T>(raw: string): T {
  const trimmed = raw.trim();

  // Strip ```json ... ``` fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  // Handle unclosed ```json fence cleanly
  if (candidate.startsWith("```")) {
    candidate = candidate.replace(/^```(?:json)?\s*/i, "").trim();
  }

  try {
    return JSON.parse(candidate) as T;
  } catch {
    // Fallback: locate outermost JSON object
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced) as T;
    }
    throw new Error(
      `Failed to parse JSON from model response: ${candidate.slice(0, 240)}`
    );
  }
}

export interface JsonCompletionOptions {
  tier: ModelTier;
  system: string;
  user: string;
  maxTokens: number;
  temperature?: number;
}

export async function runJsonCompletion<T>(
  opts: JsonCompletionOptions
): Promise<{ data: T; usage: TokenUsageStats }> {
  const client = getLiteLLMClient();
  const model = MODELS[opts.tier];

  const response = await client.chat.completions.create({
    model,
    max_tokens: Math.max(opts.maxTokens, 3200),
    temperature: opts.temperature ?? 0.2,
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
  });

  const choice = response.choices[0];
  const msg = choice?.message as
    | (OpenAI.Chat.Completions.ChatCompletionMessage & {
        reasoning_content?: string | null;
      })
    | undefined;

  const rawContent = msg?.content?.trim() || "";
  if (!rawContent) {
    console.error("[LiteLLM empty content]", {
      model,
      finishReason: choice?.finish_reason,
      usage: response.usage,
      hasReasoning: Boolean(msg?.reasoning_content),
    });
  }

  const content = rawContent || msg?.reasoning_content?.trim() || "{}";
  const data = extractJsonFromText<T>(content);

  const usage: TokenUsageStats = {
    promptTokens: response.usage?.prompt_tokens ?? 0,
    completionTokens: response.usage?.completion_tokens ?? 0,
    totalTokens: response.usage?.total_tokens ?? 0,
    model,
  };

  return { data, usage };
}
