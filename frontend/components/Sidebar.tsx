"use client";

import { useState, FormEvent } from "react";
import BullMark from "./BullMark";
import type { AuthUser } from "./AuthModal";
import {
  Plus,
  MessageSquareMore,
  MoreVertical,
  Pencil,
  Trash2,
  Settings,
  CircleHelp,
  LogOut,
  ChevronsLeft,
  PanelLeft,
} from "lucide-react";

export interface ConversationSummary {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

interface SidebarProps {
  user: AuthUser | null;
  onLogout: () => void;
  conversations: ConversationSummary[];
  activeConversationId: number | null;
  onSelectConversation: (id: number) => void;
  onNewChat: () => void;
  onRenameConversation: (id: number, newTitle: string) => Promise<void>;
  onDeleteConversation: (id: number) => Promise<void>;
  onOpenMemories: () => void;
}

function getInitials(name?: string): string {
  if (!name) return "BB";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Sidebar({
  user,
  onLogout,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onOpenMemories,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const startRename = (chat: ConversationSummary) => {
    setOpenMenuId(null);
    setRenamingId(chat.id);
    setRenameValue(chat.title);
  };

  const handleRenameSubmit = async (e: FormEvent, id: number) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    await onRenameConversation(id, trimmed);
    setRenamingId(null);
  };

  const handleDelete = async (id: number) => {
    setOpenMenuId(null);
    await onDeleteConversation(id);
  };

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      {/* BRAND */}
      <div className="sidebar-header">
        <div className="brand">
          <div className="brand-symbol">
            <BullMark size={43} />
          </div>
          {!collapsed && (
            <div className="brand-name">
              Black<span>Bull</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="collapse-button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeft size={21} /> : <ChevronsLeft size={21} />}
        </button>
      </div>

      {/* NEW CHAT */}
      <button
        type="button"
        className="new-chat-button"
        onClick={() => {
          setOpenMenuId(null);
          setRenamingId(null);
          onNewChat();
        }}
      >
        <Plus size={25} strokeWidth={2} />
        {!collapsed && <span>New Chat</span>}
      </button>

      {/* SAVED CONVERSATIONS */}
      {!collapsed && (
        <div className="chat-history">
          <p className="history-heading">Conversations</p>

          {conversations.length === 0 ? (
            <p className="text-xs text-zinc-500 px-3 py-2">
              No saved chats yet. Start messaging BlackBull!
            </p>
          ) : (
            conversations.map((chat) => {
              const isActive = activeConversationId === chat.id;
              const isRenaming = renamingId === chat.id;
              const isMenuOpen = openMenuId === chat.id;

              return (
                <div
                  key={chat.id}
                  className={`chat-item relative ${isActive ? "active" : ""}`}
                >
                  {isRenaming ? (
                    <form
                      onSubmit={(e) => handleRenameSubmit(e, chat.id)}
                      className="flex-1 pr-2"
                    >
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => setRenamingId(null)}
                        autoFocus
                        className="w-full rounded bg-zinc-900 border border-amber-500/50 px-2 py-1 text-sm text-white outline-none"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="chat-item-main"
                      onClick={() => {
                        setOpenMenuId(null);
                        onSelectConversation(chat.id);
                      }}
                    >
                      <MessageSquareMore size={22} />
                      <span>{chat.title}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="chat-more"
                    aria-label={`More options for ${chat.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(isMenuOpen ? null : chat.id);
                    }}
                  >
                    <MoreVertical size={19} />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-2 top-9 z-30 w-36 rounded-lg border border-amber-500/25 bg-zinc-950/95 p-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => startRename(chat)}
                        className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-amber-500/15 hover:text-amber-300"
                      >
                        <Pencil size={13} />
                        <span>Rename</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(chat.id)}
                        className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* BOTTOM NAVIGATION */}
      <div className="sidebar-bottom">
        <button
          type="button"
          className="sidebar-link"
          onClick={() => {
            setOpenMenuId(null);
            onOpenMemories();
          }}
        >
          <Settings size={23} />
          {!collapsed && <span>Memories</span>}
        </button>

        <button type="button" className="sidebar-link">
          <CircleHelp size={23} />
          {!collapsed && <span>Help & Support</span>}
        </button>

        <button
          type="button"
          className="sidebar-link"
          onClick={onLogout}
          title="Log out"
        >
          <LogOut size={21} />
          {!collapsed && <span>Log out</span>}
        </button>

        {/* USER PROFILE */}
        <div className="profile-section">
          <div className="profile-avatar">{getInitials(user?.name)}</div>

          {!collapsed && (
            <div className="profile-info">
              <span className="profile-name">{user?.name || "User"}</span>
              <span className="profile-status">
                <span className="online-dot" />
                {user?.email || "Online"}
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}