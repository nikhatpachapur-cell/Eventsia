import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  Settings,
} from 'lucide-react';
import { EvenciaLogo } from './EvenciaLogo.jsx';

function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function Sidebar({
  conversations,
  activeChatId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onOpenSettings,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
    if (!query) return sorted;
    return sorted.filter((chat) => {
      const titleMatch = (chat.title || '').toLowerCase().includes(query);
      const contextMatch = JSON.stringify(chat.eventContext || {}).toLowerCase().includes(query);
      const messageMatch = (chat.messages || []).some((m) =>
        String(m.content || '').toLowerCase().includes(query)
      );
      return titleMatch || contextMatch || messageMatch;
    });
  }, [conversations, searchQuery]);

  const startRename = (e, chat) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(chat.id);
    setDraftTitle(chat.title || '');
  };

  const commitRename = (e, chatId) => {
    e?.stopPropagation();
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(chatId, trimmed);
    }
    setEditingId(null);
    setDraftTitle('');
  };

  const cancelRename = (e) => {
    e?.stopPropagation();
    setEditingId(null);
    setDraftTitle('');
  };

  const requestDelete = (e, chatId) => {
    e.stopPropagation();
    setEditingId(null);
    setConfirmDeleteId((prev) => (prev === chatId ? null : chatId));
  };

  const confirmDelete = (e, chatId) => {
    e.stopPropagation();
    onDeleteChat(chatId);
    setConfirmDeleteId(null);
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Conversations sidebar">
        <div className="sidebar-top">
          <div className="brand-row">
            <div className="brand-identity">
              <EvenciaLogo size={34} rounded={11} />
              <span className="brand-name">EVENCIA</span>
              <span className="brand-badge">AI</span>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>

          <button type="button" className="new-chat-btn" onClick={onNewChat}>
            <Plus size={18} />
            <span>New Chat</span>
          </button>

          <div className="search-box">
            <Search size={15} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search conversations"
            />
          </div>
        </div>

        <div className="sidebar-history scrollable">
          <div className="history-label">Conversations</div>
          {filteredConversations.length === 0 ? (
            <div className="history-empty">
              {searchQuery.trim()
                ? 'No matching conversations found.'
                : 'Your saved event chats will appear here.'}
            </div>
          ) : (
            filteredConversations.map((chat) => {
              const isActive = chat.id === activeChatId;
              const isEditing = editingId === chat.id;
              const isConfirmingDelete = confirmDeleteId === chat.id;

              return (
                <div
                  key={chat.id}
                  className={`history-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (!isEditing) onSelectChat(chat.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isEditing) onSelectChat(chat.id);
                  }}
                >
                  <div className="history-item-main">
                    <MessageSquare size={15} className="history-item-icon" />
                    <div className="history-item-text">
                      {isEditing ? (
                        <input
                          type="text"
                          className="history-rename-input"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(e, chat.id);
                            if (e.key === 'Escape') cancelRename(e);
                          }}
                          autoFocus
                          maxLength={60}
                          aria-label="Rename conversation"
                        />
                      ) : (
                        <>
                          <div className="history-item-title">{chat.title || 'New event chat'}</div>
                          <div className="history-item-meta">
                            {formatRelativeDate(chat.updatedAt || chat.createdAt)}
                            {chat.eventContext?.eventType ? ` · ${chat.eventContext.eventType}` : ''}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div
                    className={`history-actions ${
                      isEditing || isConfirmingDelete ? 'visible' : ''
                    }`}
                  >
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="icon-btn-subtle"
                          onClick={(e) => commitRename(e, chat.id)}
                          aria-label="Save new name"
                          title="Save"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn-subtle"
                          onClick={cancelRename}
                          aria-label="Cancel rename"
                          title="Cancel"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          className="icon-btn-subtle danger"
                          onClick={(e) => confirmDelete(e, chat.id)}
                          aria-label="Confirm delete conversation"
                          title="Confirm delete"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn-subtle"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(null);
                          }}
                          aria-label="Cancel delete"
                          title="Cancel"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="icon-btn-subtle"
                          onClick={(e) => startRename(e, chat)}
                          aria-label={`Rename ${chat.title}`}
                          title="Rename"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn-subtle danger"
                          onClick={(e) => requestDelete(e, chat.id)}
                          aria-label={`Delete ${chat.title}`}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="sidebar-footer">
          <button type="button" className="settings-btn" onClick={onOpenSettings}>
            <Settings size={17} />
            <span>Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
}
