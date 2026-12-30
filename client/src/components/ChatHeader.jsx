import React from 'react';
import { Menu } from 'lucide-react';

export function ChatHeader({ title, eventContext, backendStatus, onOpenSidebar, onOpenSettings }) {
  const statusClass = !backendStatus.reachable
    ? 'offline'
    : backendStatus.configured
      ? 'ready'
      : 'warning';

  const statusText = !backendStatus.reachable
    ? 'Backend offline'
    : backendStatus.configured
      ? `${backendStatus.model} ready`
      : 'API key needed';

  const subtitleParts = [];
  if (eventContext?.eventType) subtitleParts.push(eventContext.eventType);
  if (eventContext?.guestCount) subtitleParts.push(`${eventContext.guestCount} guests`);
  if (eventContext?.date) subtitleParts.push(eventContext.date);

  return (
    <header className="chat-header">
      <div className="chat-header-left">
        <button
          type="button"
          className="menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open conversations menu"
        >
          <Menu size={18} />
        </button>
        <div className="chat-title-block">
          <div className="chat-header-title">{title || 'Evencia'}</div>
          <div className="chat-header-subtitle">
            {subtitleParts.length > 0
              ? subtitleParts.join(' · ')
              : 'AI Event Management Assistant'}
          </div>
        </div>
      </div>

      <button
        type="button"
        className={`status-pill ${statusClass}`}
        onClick={onOpenSettings}
        title="View Gemini connection status and settings"
      >
        <span className="status-dot" aria-hidden="true" />
        <span>{statusText}</span>
      </button>
    </header>
  );
}
