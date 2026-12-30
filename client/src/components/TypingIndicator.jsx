import React from 'react';
import { EvenciaLogo } from './EvenciaLogo.jsx';

export function TypingIndicator() {
  return (
    <div className="message-row assistant" aria-live="polite" aria-label="Evencia is typing">
      <div className="avatar-slot">
        <EvenciaLogo size={34} rounded={11} />
      </div>
      <div className="message-content-col">
        <div className="typing-bubble">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
      </div>
    </div>
  );
}
