import React from 'react';
import { ShieldAlert, Lightbulb } from 'lucide-react';

export function GapsCard({ gaps }) {
  if (!Array.isArray(gaps) || gaps.length === 0) return null;

  const highCount = gaps.filter((g) => g.severity === 'high').length;

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <ShieldAlert size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Event Gap Analysis</h3>
            <p className="rich-card-subtitle">Overlooked requirements &amp; practical risk checks</p>
          </div>
        </div>
        <span className={`card-badge ${highCount > 0 ? 'danger' : 'warning'}`}>
          {highCount > 0 ? `${highCount} high priority` : `${gaps.length} items to check`}
        </span>
      </div>

      <div className="rich-card-body">
        <div className="gaps-list">
          {gaps.map((gap, idx) => (
            <div key={gap.id || `${gap.area}-${idx}`} className={`gap-item ${gap.severity || 'medium'}`}>
              <div className="gap-item-head">
                <span className="gap-area">{gap.area}</span>
                <span className={`priority-dot ${gap.severity || 'medium'}`}>
                  {gap.severity || 'medium'}
                </span>
              </div>
              {gap.issue && <p className="gap-issue">{gap.issue}</p>}
              {gap.suggestion && (
                <p className="gap-suggestion">
                  <Lightbulb size={13} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                  {gap.suggestion}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
