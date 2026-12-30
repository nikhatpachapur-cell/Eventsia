import React from 'react';
import { Wallet, AlertTriangle, Info } from 'lucide-react';
import { formatCurrency } from '../../utils/eventMath.js';

export function BudgetCard({ budget, onUpdateItemAmount }) {
  if (!budget || !Array.isArray(budget.items) || budget.items.length === 0) return null;

  const currency = budget.currency || 'INR';
  const badgeClass =
    budget.status === 'over_budget'
      ? 'danger'
      : budget.status === 'tight'
        ? 'warning'
        : budget.status === 'within_budget'
          ? 'success'
          : '';

  const badgeLabel =
    budget.status === 'over_budget'
      ? 'Over budget'
      : budget.status === 'tight'
        ? 'Tight margin'
        : budget.status === 'within_budget'
          ? 'Within budget'
          : 'Estimate only';

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <Wallet size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Smart Budget Estimator</h3>
            <p className="rich-card-subtitle">
              Calculated with JavaScript arithmetic · Adjust any amount to recalculate
            </p>
          </div>
        </div>
        <span className={`card-badge ${badgeClass}`}>{badgeLabel}</span>
      </div>

      <div className="rich-card-body">
        <div className="budget-summary-grid">
          <div className="budget-stat">
            <div className="budget-stat-label">Total Estimated</div>
            <div className="budget-stat-value">
              {formatCurrency(budget.totalEstimated, currency)}
            </div>
          </div>

          {budget.availableBudget !== null && budget.availableBudget !== undefined && (
            <>
              <div className="budget-stat">
                <div className="budget-stat-label">Available Budget</div>
                <div className="budget-stat-value">
                  {formatCurrency(budget.availableBudget, currency)}
                </div>
              </div>
              <div className="budget-stat">
                <div className="budget-stat-label">Remaining</div>
                <div
                  className={`budget-stat-value ${
                    budget.remainingBudget < 0 ? 'negative' : 'positive'
                  }`}
                >
                  {formatCurrency(budget.remainingBudget, currency)}
                </div>
              </div>
            </>
          )}
        </div>

        {budget.warning && (
          <div className={`budget-warning-box ${budget.status === 'over_budget' ? 'over' : ''}`}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{budget.warning}</span>
          </div>
        )}

        <div className="table-scroll">
          <table className="evencia-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Notes</th>
                <th>Share</th>
                <th style={{ textAlign: 'right' }}>Estimated ({currency})</th>
              </tr>
            </thead>
            <tbody>
              {budget.items.map((item) => (
                <tr key={item.id || item.category}>
                  <td style={{ fontWeight: 600 }}>{item.category}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.79rem' }}>
                    {item.notes || '—'}
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span className="share-bar-track" aria-hidden="true">
                      <span
                        className="share-bar-fill"
                        style={{ width: `${Math.min(100, item.sharePercent || 0)}%` }}
                      />
                    </span>
                    {Number(item.sharePercent || 0).toFixed(1)}%
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {onUpdateItemAmount ? (
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="budget-amount-input"
                        value={item.estimatedAmount}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          onUpdateItemAmount(item.id, val);
                        }}
                        aria-label={`Estimated amount for ${item.category}`}
                      />
                    ) : (
                      <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(item.estimatedAmount, currency)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-disclaimer">
          <Info size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--violet-600)' }} />
          <div>
            <strong>Assumptions:</strong> {budget.assumptions}{' '}
            {budget.disclaimer || 'These are planning estimates, not confirmed market prices.'}
          </div>
        </div>
      </div>
    </div>
  );
}
