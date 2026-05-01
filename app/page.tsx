"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { useState } from "react";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";

export default function Home() {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  const isLoading = status === "streaming" || status === "submitted";

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    sendMessage({ role: "user", parts: [{ type: "text", text: trimmed }] });
    setInput("");
  }

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto w-full px-4">
      <header className="py-4 border-b border-gray-200">
        <h1 className="text-xl font-semibold">Dexa GPT</h1>
      </header>

      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-16 space-y-2">
            <div className="text-sm space-y-1">
              <p>Try: &quot;How many members have had 3+ scans?&quot;</p>
              <p>Try: &quot;Summarise member X&quot;</p>
              <p>Try: &quot;Which members have elevated visceral fat?&quot;</p>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <Message key={message.id} from={message.role}>
            <MessageContent>
              {message.role === "assistant" ? (
                <MessageResponse>
                  {message.parts
                    ?.filter((part) => part.type === "text")
                    .map((part) => part.type === "text" && part.text)
                    .join("")}
                </MessageResponse>
              ) : (
                message.parts?.map(
                  (part) => part.type === "text" && part.text
                )
              )}
              {message.parts.some(
                (part) =>
                  isToolUIPart(part) &&
                  (part.state === "input-streaming" ||
                    part.state === "input-available")
              ) && (
                <p className="text-xs text-gray-500 italic">
                  Querying database…
                </p>
              )}
            </MessageContent>
          </Message>
        ))}

        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl px-4 py-2">
              <span className="text-sm text-gray-500">Thinking…</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="py-4 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your members…"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 hover:bg-blue-700 transition-colors"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
