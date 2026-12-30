import React from 'react';
import { Briefcase, Info } from 'lucide-react';

export function VendorsCard({ vendors }) {
  if (!vendors || (!vendors.venueCriteria?.length && !vendors.categories?.length)) {
    return null;
  }

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <Briefcase size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Venue Criteria &amp; Vendor Categories</h3>
            <p className="rich-card-subtitle">What to evaluate and ask before shortlisting</p>
          </div>
        </div>
      </div>

      <div className="rich-card-body">
        {vendors.venueCriteria?.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div className="theme-section-label">Venue Selection Criteria</div>
            <ul className="vendor-criteria-list">
              {vendors.venueCriteria.map((criterion) => (
                <li key={criterion}>{criterion}</li>
              ))}
            </ul>
          </div>
        )}

        {vendors.categories?.length > 0 && (
          <div>
            <div className="theme-section-label">Recommended Vendor Categories</div>
            <div className="vendors-grid">
              {vendors.categories.map((cat) => (
                <div key={cat.name} className="vendor-tile">
                  <h4 className="vendor-name">{cat.name}</h4>
                  {cat.purpose && <p className="vendor-purpose">{cat.purpose}</p>}
                  {cat.questionsToAsk?.length > 0 && (
                    <ul className="vendor-questions">
                      {cat.questionsToAsk.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card-disclaimer">
          <Info size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--violet-600)' }} />
          <span>
            {vendors.disclaimer ||
              'Criteria and categories only — Evencia does not provide live availability, confirmed vendor prices, or booking services.'}
          </span>
        </div>
      </div>
    </div>
  );
}
