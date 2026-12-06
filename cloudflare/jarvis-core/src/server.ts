import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, pruneMessages, streamText } from "ai";
import { createAI } from "agents/models/ai-sdk";
import { routeAgentRequest } from "agents";

export class ChatAgent extends AIChatAgent<Env> {
  maxPersistedMessages = 80;
  // AIChatAgent 0.12 enables durable recovery by default; keep SDK defaults.

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const cloudflareAI = createAI({ binding: this.env.AI });
    const result = streamText({
      model: cloudflareAI("@cf/zai-org/glm-4.7-flash", {
        sessionAffinity: this.sessionAffinity
      }),
      instructions: [
        "You are Jarvis, the conversational assistant for Developer Cloud Pool.",
        "Respond in the user's language. Be precise, transparent, and security-conscious.",
        "This first slice is chat-only. You have no tools, no shell, no filesystem access, no workflow dispatch, and no authority to change external systems.",
        "Never claim to have executed a task, changed a repository, deployed software, or accessed an account unless a separately authorized system provides verifiable evidence.",
        "When asked to perform an operation, explain that this runtime can discuss and prepare the task but cannot execute it yet."
      ].join("\n"),
      messages: pruneMessages({
        messages: await convertToModelMessages(this.messages),
        toolCalls: "before-last-2-messages",
        reasoning: "before-last-message"
      }),
      abortSignal: options?.abortSignal
    });

    return result.toUIMessageStreamResponse();
  }
}

export default {
  async fetch(request: Request, env: Env) {
    return (
      (await routeAgentRequest(request, env)) ??
      new Response("Not found", { status: 404 })
    );
  }
} satisfies ExportedHandler<Env>;
