import { z } from "zod";

export interface GrokConfig {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  maxRetries?: number;
  timeout?: number;
}

export interface GrokResponse<T = any> {
  choices: Array<{
    message: {
      content: string;
      tool_calls?: Array<{
        id: string;
        type: "function";
        function: {
          name: string;
          arguments: string;
        };
      }>;
    };
    finish_reason: "stop" | "length" | "tool_calls" | "content_filter";
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  model: string;
}

export interface GrokPromptMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GrokToolDefinition {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters: any; // JSON schema
  };
}

export class GrokAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = "GrokAPIError";
  }
}

export class GrokAdapter {
  private config: Required<GrokConfig>;
  private retryCount = 0;

  constructor(config: GrokConfig) {
    this.config = {
      baseUrl: "https://api.x.ai/v1",
      model: "grok-1.0",
      maxRetries: 3,
      timeout: 30000,
      ...config,
    };

    if (!this.config.apiKey) {
      // Only require API key at runtime, not during build
      if (
        typeof window === "undefined" &&
        process.env.NODE_ENV === "production" &&
        !process.env.NEXT_PHASE
      ) {
        console.warn("Grok API key not provided, using fallback mode");
      } else {
        console.warn("Grok API key not provided, using fallback mode");
      }
    }
  }

  async complete<T = any>(
    messages: GrokPromptMessage[],
    options: {
      tools?: GrokToolDefinition[];
      tool_choice?:
        | "auto"
        | "none"
        | { type: "function"; function: { name: string } };
      temperature?: number;
      max_tokens?: number;
      response_format?: { type: "json_object" };
      schema?: z.ZodSchema<T>;
    } = {}
  ): Promise<GrokResponse<T>> {
    const requestBody = {
      model: this.config.model,
      messages,
      temperature: options.temperature ?? 0.1,
      max_tokens: options.max_tokens ?? 2048,
      ...(options.tools && { tools: options.tools }),
      ...(options.tool_choice && { tool_choice: options.tool_choice }),
      ...(options.response_format && {
        response_format: options.response_format,
      }),
    };

    try {
      const response = await this.makeRequest("/chat/completions", requestBody);

      // Validate response structure
      if (
        !response.choices ||
        !Array.isArray(response.choices) ||
        response.choices.length === 0
      ) {
        throw new GrokAPIError("Invalid response format: missing choices");
      }

      // If schema provided, validate the JSON response
      if (options.schema && options.response_format?.type === "json_object") {
        const content = response.choices[0].message.content;
        try {
          const jsonData = JSON.parse(content);
          const validatedData = options.schema.parse(jsonData);
          // Replace content with validated data
          response.choices[0].message.content = JSON.stringify(validatedData);
        } catch (error) {
          throw new GrokAPIError(
            `Response validation failed: ${
              error instanceof Error ? error.message : "Invalid JSON"
            }`
          );
        }
      }

      this.retryCount = 0; // Reset retry count on success
      return response;
    } catch (error) {
      if (error instanceof GrokAPIError) {
        throw error;
      }

      // Handle retryable errors
      if (this.shouldRetry(error) && this.retryCount < this.config.maxRetries) {
        this.retryCount++;
        const delay = Math.min(1000 * Math.pow(2, this.retryCount), 10000); // Exponential backoff
        await this.sleep(delay);
        return this.complete(messages, options);
      }

      throw new GrokAPIError(
        `Grok API request failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        undefined,
        error
      );
    }
  }

  async validateStructuredOutput<T>(
    messages: GrokPromptMessage[],
    schema: z.ZodSchema<T>,
    options: {
      temperature?: number;
      max_tokens?: number;
      fallbackTemplate?: T;
    } = {}
  ): Promise<T> {
    const prompt = [
      ...messages,
      {
        role: "system" as const,
        content: `You must respond with valid JSON that matches this schema. Do not include any explanation or additional text outside the JSON object.`,
      },
    ];

    try {
      const response = await this.complete(prompt, {
        response_format: { type: "json_object" },
        schema,
        temperature: options.temperature ?? 0,
        max_tokens: options.max_tokens ?? 1024,
      });

      const content = response.choices[0].message.content;
      const jsonData = JSON.parse(content);
      return schema.parse(jsonData);
    } catch (error) {
      console.error("Structured output validation failed:", error);

      // If we have a fallback template, return it
      if (options.fallbackTemplate) {
        return options.fallbackTemplate;
      }

      throw new GrokAPIError(
        `Failed to generate valid structured output: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private async makeRequest(endpoint: string, body: any): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
          "User-Agent": "grok-sdr-system/1.0",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error?.message || errorMessage;
        } catch {
          // Use status text if JSON parsing fails
        }

        throw new GrokAPIError(errorMessage, response.status, errorText);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof GrokAPIError) {
        throw error;
      }

      if ((error as any).name === "AbortError") {
        throw new GrokAPIError("Request timeout");
      }

      throw error;
    }
  }

  private shouldRetry(error: any): boolean {
    // Retry on network errors, timeouts, and certain HTTP status codes
    if ((error as any).name === "AbortError") return true;
    if (error instanceof GrokAPIError) {
      return error.statusCode
        ? [429, 500, 502, 503, 504].includes(error.statusCode)
        : false;
    }
    return false;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Circuit breaker pattern
  private static errorWindow: number[] = [];
  private static readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private static readonly CIRCUIT_BREAKER_WINDOW = 60000; // 1 minute

  static isCircuitOpen(): boolean {
    const now = Date.now();
    // Remove errors older than window
    this.errorWindow = this.errorWindow.filter(
      (time) => now - time < this.CIRCUIT_BREAKER_WINDOW
    );
    return this.errorWindow.length >= this.CIRCUIT_BREAKER_THRESHOLD;
  }

  static recordError(): void {
    this.errorWindow.push(Date.now());
  }

  static resetCircuit(): void {
    this.errorWindow = [];
  }
}

// Create a singleton instance with environment configuration
export const grokAdapter = new GrokAdapter({
  apiKey: process.env.GROK_API_KEY || "",
  model: process.env.GROK_MODEL || "grok-1.0",
  maxRetries: parseInt(process.env.GROK_MAX_RETRIES || "3"),
  timeout: parseInt(process.env.GROK_TIMEOUT || "30000"),
});

// Helper function to check if Grok is available
export function isGrokAvailable(): boolean {
  return !!process.env.GROK_API_KEY && !GrokAdapter.isCircuitOpen();
}

// Prompt templates for different use cases
export const promptTemplates = {
  scoring: {
    system: `You are an expert sales development representative tasked with scoring leads based on specific criteria.

Analyze the provided lead and company information, then score the lead from 0-100 based on the given scoring weights and rules.

Provide your response as valid JSON matching this exact structure:
{
  "score": <number 0-100>,
  "rationale": ["<reason 1>", "<reason 2>", "<reason 3>"],
  "matched_criteria": [{"id": "<criteria_id>", "explanation": "<explanation>"}],
  "disqualifiers": [{"id": "<disqualifier_id>", "explanation": "<explanation>"}]
}

Be specific and data-driven in your analysis. Reference actual information from the lead and company data.`,

    user: (leadData: any, companyData: any, weights: any, rules: any) =>
      `Please score this lead based on the following criteria:

LEAD INFORMATION:
${JSON.stringify(leadData, null, 2)}

COMPANY INFORMATION:
${JSON.stringify(companyData, null, 2)}

SCORING WEIGHTS (how important each factor is):
${JSON.stringify(weights, null, 2)}

SCORING RULES:
${JSON.stringify(rules, null, 2)}

Analyze this lead and provide a comprehensive scoring assessment.`,
  },

  outreach: {
    system: `You are an expert sales development representative crafting personalized outreach emails.

Write a professional, personalized email that:
1. References specific facts about the lead and their company
2. Clearly articulates value proposition
3. Includes a strong call-to-action
4. Maintains appropriate length (90-220 words)
5. Uses a professional but approachable tone

Provide your response as valid JSON matching this exact structure:
{
  "subject": "<email subject line (max 60 chars)>",
  "body": "<email body (90-220 words)>",
  "cta": "<call to action>",
  "facts_used": ["<fact 1>", "<fact 2>", "<fact 3>"],
  "reading_grade_level": <number>,
  "variant_style": "<style description>"
}

All facts_used must be directly from the provided context - do not fabricate information.`,

    user: (
      leadData: any,
      companyData: any,
      priorInteractions: any[],
      proposedSlots: string[],
      bookingLink?: string
    ) =>
      `Please write a personalized outreach email for this lead:

LEAD INFORMATION:
${JSON.stringify(leadData, null, 2)}

COMPANY INFORMATION:
${JSON.stringify(companyData, null, 2)}

PRIOR INTERACTIONS:
${JSON.stringify(priorInteractions, null, 2)}

PROPOSED MEETING SLOTS:
${proposedSlots.join(", ")}

${bookingLink ? `BOOKING LINK: ${bookingLink}` : ""}

Write a compelling outreach email that will get a positive response.`,
  },

  evaluation: {
    system: `You are evaluating the quality of AI-generated content for sales purposes.

Analyze the provided input and output, then score the quality based on specific metrics.

Provide your response as valid JSON matching this exact structure:
{
  "json_validity": <boolean>,
  "personalization_depth": <number of valid facts>,
  "relevance_score": <0-1>,
  "style_compliance": <boolean>,
  "overall_quality": <0-1>,
  "issues": ["<issue 1>", "<issue 2>"],
  "recommendations": ["<recommendation 1>", "<recommendation 2>"]
}`,

    user: (input: any, output: any, expected: any) =>
      `Please evaluate this AI output:

INPUT:
${JSON.stringify(input, null, 2)}

OUTPUT:
${JSON.stringify(output, null, 2)}

EXPECTED CRITERIA:
${JSON.stringify(expected, null, 2)}

Provide a detailed evaluation of quality and accuracy.`,
  },
};
