"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Sidebar, { ConversationSummary } from "@/components/Sidebar";
import WelcomeScreen from "@/components/WelcomeScreen";
import MessageInput from "@/components/MessageInput";
import ChatWindow, { ChatMessageItem } from "@/components/ChatWindow";
import MemoryModal from "@/components/MemoryModal";
import AuthModal, { AuthUser } from "@/components/AuthModal";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleLogout = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    localStorage.removeItem("blackbull_token");
    localStorage.removeItem("blackbull_user");
    setToken(null);
    setUser(null);
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
    setPrompt("");
    setMemoryModalOpen(false);
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem("blackbull_token");
    if (!savedToken) {
      setAuthChecked(true);
      return;
    }

    fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Invalid session");
        }
        const me: AuthUser = await res.json();
        setToken(savedToken);
        setUser(me);
        localStorage.setItem("blackbull_user", JSON.stringify(me));
      })
      .catch(() => {
        localStorage.removeItem("blackbull_token");
        localStorage.removeItem("blackbull_user");
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  const fetchConversations = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) return;
      const data: ConversationSummary[] = await res.json();
      setConversations(data);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }, [token, handleLogout]);

  useEffect(() => {
    if (token) {
      fetchConversations();
    }
  }, [token, fetchConversations]);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const handleSelectConversation = async (id: number) => {
    if (loading || !token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/conversations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        throw new Error(`Failed to fetch conversation (${res.status})`);
      }
      const data = await res.json();
      setActiveConversationId(data.id);
      setMessages(
        Array.isArray(data.messages)
          ? data.messages.map((m: { role: string; content: string }) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            }))
          : []
      );
    } catch (error) {
      console.error("BLACK BULL LOAD CHAT ERROR:", error);
    }
  };

  const handleNewChat = () => {
    if (loading) return;
    setActiveConversationId(null);
    setMessages([]);
    setPrompt("");
  };

  const handleRenameConversation = async (id: number, newTitle: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/conversations/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: newTitle }),
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        throw new Error(`Failed to rename conversation (${res.status})`);
      }
      await fetchConversations();
    } catch (error) {
      console.error("BLACK BULL RENAME ERROR:", error);
    }
  };

  const handleDeleteConversation = async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/conversations/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        throw new Error(`Failed to delete conversation (${res.status})`);
      }
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
      await fetchConversations();
    } catch (error) {
      console.error("BLACK BULL DELETE ERROR:", error);
    }
  };

  const sendPromptToBackend = async (
    message: string,
    appendUserMessage: boolean
  ) => {
    if (!message.trim() || loading || !token) {
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setMessages((prev) => [
      ...prev,
      ...(appendUserMessage
        ? [{ role: "user" as const, content: message }]
        : []),
      { role: "assistant" as const, content: "" },
    ]);

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          conversation_id: activeConversationId,
        }),
        signal: controller.signal,
      });

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        let errorDetail = `Backend error: ${response.status}`;
        try {
          const errData = await response.json();
          if (errData.detail) errorDetail = errData.detail;
        } catch {
          // Ignore JSON parse failure on non-JSON error
        }
        throw new Error(errorDetail);
      }

      if (!response.body) {
        throw new Error("Streaming is not supported by this browser response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          const event = JSON.parse(trimmed);

          if (event.type === "meta" && typeof event.conversation_id === "number") {
            setActiveConversationId(event.conversation_id);
          } else if (event.type === "token" && typeof event.content === "string") {
            setMessages((prev) => {
              if (prev.length === 0) return prev;
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last.role === "assistant") {
                updated[updated.length - 1] = {
                  ...last,
                  content: last.content + event.content,
                };
              }
              return updated;
            });
          } else if (event.type === "error") {
            throw new Error(event.detail || "Streaming error from backend.");
          }
        }
      }

      await fetchConversations();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        await fetchConversations();
        return;
      }

      console.error("BLACK BULL STREAM ERROR:", error);

      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        const errorText =
          error instanceof Error
            ? `Connection error: ${error.message}`
            : "Something went wrong. Please try again.";

        if (last && last.role === "assistant" && !last.content) {
          updated[updated.length - 1] = {
            role: "assistant",
            content: errorText,
          };
          return updated;
        }

        return [
          ...updated,
          {
            role: "assistant",
            content: errorText,
          },
        ];
      });
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const handleSend = async (message: string) => {
    await sendPromptToBackend(message, true);
  };

  const handleRegenerate = async () => {
    if (loading || messages.length === 0) return;

    const lastUserMessage = [...messages]
      .reverse()
      .find((msg) => msg.role === "user");

    if (!lastUserMessage) return;

    setMessages((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].role === "assistant") {
        return prev.slice(0, -1);
      }
      return prev;
    });

    await sendPromptToBackend(lastUserMessage.content, false);
  };

  if (!authChecked) {
    return null;
  }

  if (!token) {
    return (
      <AuthModal
        apiBaseUrl={API_BASE_URL}
        onAuthSuccess={(newToken, authUser) => {
          setToken(newToken);
          setUser(authUser);
        }}
      />
    );
  }

  return (
    <main className="app-layout">
      <Sidebar
        user={user}
        onLogout={handleLogout}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenMemories={() => setMemoryModalOpen(true)}
      />

      <section className="main-content">
        {messages.length === 0 ? (
          <WelcomeScreen
            onQuickAction={(selectedPrompt) => {
              setPrompt(selectedPrompt);
            }}
          />
        ) : (
          <ChatWindow
            messages={messages}
            loading={loading}
            onRegenerate={handleRegenerate}
            onStop={handleStop}
          />
        )}

        <MessageInput
          key={prompt}
          initialValue={prompt}
          onSend={handleSend}
        />
      </section>

      <MemoryModal
        isOpen={memoryModalOpen}
        onClose={() => setMemoryModalOpen(false)}
        apiBaseUrl={API_BASE_URL}
        token={token}
        onUnauthorized={handleLogout}
      />
    </main>
  );
}