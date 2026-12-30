import React, { useState } from 'react';
import { Copy, Check, RotateCcw, Paperclip, User as UserIcon } from 'lucide-react';
import { EvenciaLogo } from './EvenciaLogo.jsx';
import { ThemesCard } from './cards/ThemesCard.jsx';
import { BudgetCard } from './cards/BudgetCard.jsx';
import { ChecklistCard } from './cards/ChecklistCard.jsx';
import { ScheduleCard } from './cards/ScheduleCard.jsx';
import { GapsCard } from './cards/GapsCard.jsx';
import { ReadinessCard } from './cards/ReadinessCard.jsx';
import { VendorsCard } from './cards/VendorsCard.jsx';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Safe lightweight inline markdown renderer (**bold**, *italic*, `code`).
 * Avoids dangerouslySetInnerHTML entirely.
 */
function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          style={{
            padding: '1px 5px',
            borderRadius: 5,
            background: 'rgba(124, 58, 237, 0.08)',
            fontSize: '0.88em',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedText({ text }) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="bubble-list">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    const bulletMatch = line.match(/^([-*•]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[2]);
    } else {
      flushList();
      blocks.push(
        <p key={`p-${blocks.length}`} className="bubble-paragraph">
          {renderInline(line.replace(/^#{1,4}\s+/, ''))}
        </p>
      );
    }
  }
  flushList();

  return <>{blocks}</>;
}

export function MessageBubble({
  message,
  showTimestamps,
  isLastAssistant,
  disabled,
  liveChecklist,
  liveBudget,
  liveReadiness,
  onPickSuggestion,
  onRetry,
  onToggleTask,
  onAddTask,
  onUpdateBudgetAmount,
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isError = Boolean(message.isError);
  const cards = message.cards || {};

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Use live conversation state when rendering interactive cards on the latest turn that produced them
  const checklistToShow = cards.checklist
    ? message.isLatestChecklist && liveChecklist?.length
      ? liveChecklist
      : cards.checklist
    : null;

  const budgetToShow = cards.budget
    ? message.isLatestBudget && liveBudget
      ? liveBudget
      : cards.budget
    : null;

  const readinessToShow = cards.readiness
    ? message.isLatestReadiness && liveReadiness
      ? liveReadiness
      : cards.readiness
    : null;

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      {!isUser && (
        <div className="avatar-slot">
          <EvenciaLogo size={34} rounded={11} />
        </div>
      )}

      <div className="message-content-col">
        <div className={`bubble ${isUser ? 'user' : isError ? 'error' : 'assistant'}`}>
          {isUser && message.attachmentName && (
            <div className="bubble-attachment-tag">
              <Paperclip size={12} />
              <span>{message.attachmentName}</span>
            </div>
          )}

          <FormattedText text={message.content} />

          {isError && message.hint && (
            <div className="bubble-error-hint">{message.hint}</div>
          )}

          {isError && message.retryText && onRetry && (
            <button
              type="button"
              className="retry-btn"
              onClick={() => onRetry(message.retryText, message.id)}
              disabled={disabled}
            >
              <RotateCcw size={13} />
              Retry message
            </button>
          )}
        </div>

        {/* Rich cards rendered ONLY when relevant to this assistant message */}
        {!isUser && !isError && (
          <>
            {cards.themes && (
              <ThemesCard
                themes={cards.themes}
                onChooseTheme={onPickSuggestion}
                disabled={disabled}
              />
            )}
            {budgetToShow && (
              <BudgetCard
                budget={budgetToShow}
                onUpdateItemAmount={message.isLatestBudget ? onUpdateBudgetAmount : null}
              />
            )}
            {checklistToShow && (
              <ChecklistCard
                checklist={checklistToShow}
                onToggleTask={message.isLatestChecklist ? onToggleTask : () => {}}
                onAddTask={message.isLatestChecklist ? onAddTask : null}
              />
            )}
            {cards.schedule && <ScheduleCard schedule={cards.schedule} />}
            {cards.gaps && <GapsCard gaps={cards.gaps} />}
            {readinessToShow && <ReadinessCard readiness={readinessToShow} />}
            {cards.vendors && <VendorsCard vendors={cards.vendors} />}
          </>
        )}

        {/* Follow-up suggestion chips only on the latest assistant message */}
        {!isUser &&
          isLastAssistant &&
          Array.isArray(message.suggestedChips) &&
          message.suggestedChips.length > 0 && (
            <div className="quick-chips">
              {message.suggestedChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="chip-btn"
                  disabled={disabled}
                  onClick={() => onPickSuggestion(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

        <div className="message-meta">
          {showTimestamps && message.timestamp && <span>{formatTimestamp(message.timestamp)}</span>}
          {!isUser && !isError && (
            <button
              type="button"
              className="copy-btn"
              onClick={handleCopy}
              aria-label="Copy message"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {isUser && (
        <div
          className="avatar-slot"
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            background: 'var(--bg-lavender-soft)',
            border: '1px solid var(--border-medium)',
            color: 'var(--violet-600)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-hidden="true"
        >
          <UserIcon size={16} />
        </div>
      )}
    </div>
  );
}
