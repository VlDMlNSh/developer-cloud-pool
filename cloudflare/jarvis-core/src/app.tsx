import { useCallback, useEffect, useRef, useState } from "react";
import { useAgent } from "agents/react";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import type { ChatAgent } from "./server";

export default function App() {
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const agent = useAgent<ChatAgent>({
    agent: "ChatAgent",
    // PartySocket treats loopback hosts as insecure by default, even behind
    // a local HTTPS Vite server. Match the page scheme explicitly so HTTPS
    // pages use WSS/HTTPS for Agent history and WebSocket traffic.
    protocol: window.location.protocol === "https:" ? "wss" : "ws",
    onOpen: useCallback(() => setConnected(true), []),
    onClose: useCallback(() => setConnected(false), [])
  });

  // Test-safe diagnostic: expose only the resolved HTTP origin/path, never query parameters.
  const resolvedAgentHttpUrl = agent.getHttpUrl();
  console.info(
    "JARVIS_AGENT_HTTP_ADDRESS",
    resolvedAgentHttpUrl
      ? (() => {
          const parsed = new URL(resolvedAgentHttpUrl);
          return JSON.stringify({ protocol: parsed.protocol, host: parsed.host, pathname: parsed.pathname });
        })()
      : "unresolved"
  );

  const { messages, sendMessage, status, stop, clearHistory } = useAgentChat({
    agent,
    experimental_throttle: 80
  });

  const streaming = status === "submitted" || status === "streaming";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    sendMessage({ role: "user", parts: [{ type: "text", text }] });
  };

  const signOut = useCallback(async () => {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "same-origin"
      });
      if (!response.ok) throw new Error("logout failed");
      window.location.assign("/");
    } catch {
      setLogoutError(true);
      setLoggingOut(false);
    }
  }, []);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">J</div>
          <div>
            <h1>Jarvis</h1>
            <p>Cloud conversational core</p>
          </div>
        </div>
        <div className="topbar-actions">
          <div className="connection" aria-live="polite">
            <span className={connected ? "dot online" : "dot"} />
            {connected ? "Connected" : "Connecting"}
          </div>
          <button className="logout-button" type="button" onClick={signOut} disabled={loggingOut}>
            {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </header>

      {logoutError ? <p className="logout-error" role="alert">Sign out failed. Retry the request.</p> : null}

      <section className="conversation" aria-label="Conversation">
        {messages.length === 0 ? (
          <div className="welcome">
            <span className="eyebrow">DEVELOPER CLOUD POOL · CONTOUR A</span>
            <h2>What should we work on?</h2>
            <p>
              This is the first cloud chat slice. Conversation state is held by
              the Agent runtime. Repository changes and task execution are not
              enabled in this interface.
            </p>
          </div>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <article
                className={message.role === "user" ? "message user" : "message assistant"}
                key={message.id}
              >
                <div className="message-label">
                  {message.role === "user" ? "YOU" : "JARVIS"}
                </div>
                <div className="message-content">
                  {message.parts.map((part, index) =>
                    part.type === "text" ? (
                      <p key={index}>{part.text}</p>
                    ) : null
                  )}
                </div>
              </article>
            ))}
            <div ref={endRef} />
          </div>
        )}
      </section>

      <footer className="composer-wrap">
        <form className="composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="prompt">Message Jarvis</label>
          <textarea
            id="prompt"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Message Jarvis…"
            rows={2}
            maxLength={12000}
            disabled={streaming}
          />
          {streaming ? (
            <button className="send-button stop-button" type="button" onClick={stop}>
              Stop
            </button>
          ) : (
            <button className="send-button" type="submit" disabled={!input.trim()}>
              Send
            </button>
          )}
        </form>
        <div className="composer-meta">
          <span>Chat only · no task execution</span>
          <button type="button" className="text-button" onClick={clearHistory} disabled={messages.length === 0 || streaming}>
            Clear conversation
          </button>
        </div>
      </footer>
    </main>
  );
}
