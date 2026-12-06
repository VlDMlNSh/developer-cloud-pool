import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, pruneMessages, stepCountIs, streamText } from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { routeAgentRequest } from "agents";

export class ChatAgent extends AIChatAgent<Env> {
  maxPersistedMessages = 80;
  chatRecovery = true;

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const workersai = createWorkersAI({ binding: this.env.AI });
    const result = streamText({
      model: workersai("@cf/google/gemma-4-26b-a4b-it", {
        sessionAffinity: this.sessionAffinity
      }),
      system: [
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
      stopWhen: stepCountIs(1),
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
