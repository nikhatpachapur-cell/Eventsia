import React from 'react';
import { Sparkles, Wallet, ListChecks, Clock } from 'lucide-react';
import { EvenciaLogo } from './EvenciaLogo.jsx';

const SUGGESTIONS = [
  {
    icon: Sparkles,
    title: 'Organise a college fest',
    desc: 'Start with 500 students and plan themes, budget & timeline step by step.',
    prompt: 'I want to organise a college fest for 500 students.',
  },
  {
    icon: Wallet,
    title: 'Estimate an event budget',
    desc: 'Break down venue, food, decor, AV, marketing & contingency safely.',
    prompt: 'Help me estimate a realistic budget for a 150-guest birthday party.',
  },
  {
    icon: ListChecks,
    title: 'Build a planning checklist',
    desc: 'Track venue, catering, invites, safety & logistics with readiness score.',
    prompt: 'Create a practical planning checklist for a corporate workshop for 80 attendees.',
  },
  {
    icon: Clock,
    title: 'Spot overlooked event gaps',
    desc: 'Check crowd safety, backup power, permits & weather contingencies.',
    prompt: 'What common overlooked requirements should I check for an outdoor evening event?',
  },
];

export function WelcomeView({ onPickSuggestion, disabled }) {
  return (
    <section className="welcome-view" aria-label="Welcome to Evencia">
      <div className="welcome-avatar-ring">
        <EvenciaLogo size={64} rounded={20} />
      </div>

      <h1 className="welcome-title">
        Hi, I&apos;m <span className="accent">Evencia</span>. How can I help with your event?
      </h1>
      <p className="welcome-subtitle">
        I&apos;ll guide you from your very first idea to event day — exploring themes,
        estimating budgets, building checklists, drafting timelines, and spotting gaps along the way.
      </p>

      <div className="suggestion-grid">
        {SUGGESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              className="suggestion-card"
              onClick={() => onPickSuggestion(item.prompt)}
              disabled={disabled}
            >
              <span className="suggestion-card-title">
                <Icon size={16} className="suggestion-card-icon" />
                {item.title}
              </span>
              <span className="suggestion-card-desc">{item.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="welcome-hint">
        Focused exclusively on event planning, ideas, budgets, schedules, logistics &amp; execution.
      </div>
    </section>
  );
}
