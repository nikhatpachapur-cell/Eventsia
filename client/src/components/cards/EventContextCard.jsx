import React from 'react';
import { Calendar, MapPin, Users, Wallet, Sparkles, Tag } from 'lucide-react';
import { formatCurrency } from '../../utils/eventMath.js';

export function EventContextCard({ eventContext }) {
  if (!eventContext || typeof eventContext !== 'object') return null;

  const chips = [];
  if (eventContext.eventType) {
    chips.push({ icon: Tag, label: 'Event', value: eventContext.eventType });
  }
  if (eventContext.guestCount) {
    chips.push({ icon: Users, label: 'Guests', value: String(eventContext.guestCount) });
  }
  if (eventContext.date) {
    chips.push({ icon: Calendar, label: 'Date', value: eventContext.date });
  }
  if (eventContext.location) {
    chips.push({ icon: MapPin, label: 'Location', value: eventContext.location });
  }
  if (eventContext.budgetAmount) {
    chips.push({
      icon: Wallet,
      label: 'Budget',
      value: formatCurrency(eventContext.budgetAmount, eventContext.budgetCurrency || 'INR'),
    });
  }
  if (eventContext.chosenTheme) {
    chips.push({ icon: Sparkles, label: 'Theme', value: eventContext.chosenTheme });
  }

  if (chips.length === 0) return null;

  return (
    <div className="context-strip" aria-label="Remembered event details">
      {chips.map((chip) => {
        const Icon = chip.icon;
        return (
          <span key={chip.label} className="context-chip">
            <Icon size={12} style={{ color: 'var(--violet-600)' }} />
            <strong>{chip.label}:</strong> {chip.value}
          </span>
        );
      })}
    </div>
  );
}
