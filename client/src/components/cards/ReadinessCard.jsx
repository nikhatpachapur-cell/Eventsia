import React, { useId } from 'react';
import { Gauge } from 'lucide-react';

export function ReadinessCard({ readiness }) {
  const gradId = useId();
  if (!readiness || typeof readiness.percentage !== 'number') return null;

  const pct = Math.max(0, Math.min(100, Math.round(readiness.percentage)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);

  const badgeClass =
    pct >= 80 ? 'success' : pct >= 55 ? '' : 'warning';

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <Gauge size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Live Event Readiness Score</h3>
            <p className="rich-card-subtitle">
              Computed live: {readiness.criteriaScore}/{readiness.criteriaMax} plan criteria +{' '}
              {readiness.taskScore}/{readiness.taskMax} checklist completion
            </p>
          </div>
        </div>
        <span className={`card-badge ${badgeClass}`}>{readiness.statusLabel}</span>
      </div>

      <div className="rich-card-body">
        <div className="readiness-layout">
          <div className="readiness-ring-wrap" role="img" aria-label={`Event readiness ${pct} percent`}>
            <svg width="108" height="108" viewBox="0 0 108 108">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="108" y2="108" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
              </defs>
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="#F1ECFC"
                strokeWidth="10"
              />
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 54 54)"
                style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </svg>
            <div className="readiness-ring-label">
              <span className="readiness-percent">{pct}%</span>
              <span className="readiness-sub">Ready</span>
            </div>
          </div>

          <div className="readiness-stats">
            <div className="readiness-counts">
              <div className="readiness-count-box">
                <div className="readiness-count-num">{readiness.completedTasks}</div>
                <div className="readiness-count-label">Completed</div>
              </div>
              <div className="readiness-count-box">
                <div className="readiness-count-num">{readiness.pendingTasks}</div>
                <div className="readiness-count-label">Pending</div>
              </div>
              <div className="readiness-count-box">
                <div className="readiness-count-num">{readiness.totalTasks}</div>
                <div className="readiness-count-label">Total Tasks</div>
              </div>
            </div>

            {readiness.importantMissingItems?.length > 0 && (
              <div>
                <div className="theme-section-label">Important Missing / Next Items</div>
                <ul className="missing-list">
                  {readiness.importantMissingItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
