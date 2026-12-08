"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";
import { X, Plus, Trash2, Brain } from "lucide-react";

export interface MemoryItem {
  id: number;
  content: string;
  category: string;
  created_at: string;
}

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiBaseUrl: string;
  token: string | null;
  onUnauthorized?: () => void;
}

export default function MemoryModal({
  isOpen,
  onClose,
  apiBaseUrl,
  token,
  onUnauthorized,
}: MemoryModalProps) {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("preference");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMemories = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/memories`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(`Failed to load memories (${res.status})`);
      const data: MemoryItem[] = await res.json();
      setMemories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load memories.");
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, onUnauthorized]);

  useEffect(() => {
    if (isOpen && token) {
      loadMemories();
    }
  }, [isOpen, token, loadMemories]);

  if (!isOpen) return null;

  const handleAddMemory = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting || !token) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/memories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: trimmed,
          category: category.trim() || "general",
        }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(`Failed to save memory (${res.status})`);
      setContent("");
      await loadMemories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save memory.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMemory = async (id: number) => {
    if (!token) return;
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/memories/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(`Failed to delete memory (${res.status})`);
      setMemories((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete memory.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/30 bg-zinc-950 p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Brain size={20} className="text-amber-400" />
            <h2 className="text-base font-semibold">BlackBull Long-Term Memory</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory manager"
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleAddMemory} className="mt-4 space-y-2.5">
          <div className="flex gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Memory category"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-amber-300 outline-none focus:border-amber-500/60"
            >
              <option value="preference">preference</option>
              <option value="project">project</option>
              <option value="workflow">workflow</option>
              <option value="general">general</option>
            </select>

            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add a memory (e.g., Prefers concise replies)..."
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-500/60"
            />

            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-black hover:bg-amber-400 disabled:opacity-40"
            >
              <Plus size={15} />
              <span>Save</span>
            </button>
          </div>
        </form>

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              Loading saved memories...
            </p>
          ) : memories.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              No long-term memories saved yet.
            </p>
          ) : (
            memories.map((mem) => (
              <div
                key={mem.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    {mem.category}
                  </span>
                  <p className="text-sm text-zinc-200">{mem.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMemory(mem.id)}
                  aria-label="Delete memory"
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}