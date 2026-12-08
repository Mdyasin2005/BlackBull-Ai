"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, RotateCcw, Square } from "lucide-react";

export interface ChatMessageItem {
  role: "user" | "assistant";
  content: string;
}

interface ChatWindowProps {
  messages: ChatMessageItem[];
  loading: boolean;
  onRegenerate: () => void;
  onStop: () => void;
}

export default function ChatWindow({
  messages,
  loading,
  onRegenerate,
  onStop,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch (err) {
      console.error("Failed to copy text:", err);
    }
  };

  const lastMessage = messages[messages.length - 1];
  const isWaitingForFirstToken =
    loading && (!lastMessage || lastMessage.role !== "assistant" || !lastMessage.content);

  return (
    <div className="chat-window">
      {messages.map((message, index) => {
        const isAssistant = message.role === "assistant";
        const isLastMessage = index === messages.length - 1;
        const isStreamingThisMessage = isAssistant && isLastMessage && loading;
        const isLastCompletedAssistant = isAssistant && isLastMessage && !loading;
        const messageKey = `msg-${index}`;

        if (isAssistant && !message.content && loading) {
          return null;
        }

        return (
          <div
            key={messageKey}
            className={isAssistant ? "assistant-message" : "user-message"}
          >
            {isAssistant ? (
              <div className="space-y-2">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    pre({ children }) {
                      return (
                        <pre className="overflow-x-auto rounded-lg border border-amber-500/20 bg-black/70 p-3 text-sm my-2">
                          {children}
                        </pre>
                      );
                    },
                    code({ className, children, ...props }) {
                      const isBlock = Boolean(className);
                      const rawCode = String(children).replace(/\n$/, "");

                      if (!isBlock) {
                        return (
                          <code
                            className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300 text-[0.9em]"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      }

                      const codeKey = `code-${index}-${rawCode.slice(0, 16)}`;

                      return (
                        <div className="relative group">
                          <button
                            type="button"
                            onClick={() => handleCopy(rawCode, codeKey)}
                            className="flex items-center gap-1 rounded border border-amber-500/30 bg-zinc-900/90 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/20 mb-2"
                            aria-label="Copy code"
                          >
                            {copiedKey === codeKey ? (
                              <>
                                <Check size={13} />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={13} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <code className={className} {...props}>
                            {children}
                          </code>
                        </div>
                      );
                    },
                  }}
                >
                  {message.content + (isStreamingThisMessage ? " ▍" : "")}
                </ReactMarkdown>

                {isLastCompletedAssistant && (
                  <div className="flex items-center gap-3 pt-1 text-xs text-zinc-400">
                    <button
                      type="button"
                      onClick={() => handleCopy(message.content, messageKey)}
                      className="flex items-center gap-1 hover:text-amber-300 transition-colors"
                      aria-label="Copy response"
                    >
                      {copiedKey === messageKey ? (
                        <>
                          <Check size={13} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onRegenerate}
                      className="flex items-center gap-1 hover:text-amber-300 transition-colors"
                      aria-label="Regenerate response"
                    >
                      <RotateCcw size={13} />
                      <span>Regenerate</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div>{message.content}</div>
            )}
          </div>
        );
      })}

      {isWaitingForFirstToken && (
        <div className="assistant-message">BlackBull is thinking...</div>
      )}

      {loading && (
        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={onStop}
            className="flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-zinc-900/90 px-3.5 py-1.5 text-xs text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Square size={12} fill="currentColor" />
            <span>Stop generating</span>
          </button>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}