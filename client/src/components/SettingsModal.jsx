import React, { useEffect, useRef, useState } from 'react';
import { X, RefreshCw } from 'lucide-react';
import { API_DISPLAY_HOST } from '../services/api.js';

const CURRENCIES = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'CAD', label: 'CAD ($) — Canadian Dollar' },
  { code: 'AUD', label: 'AUD ($) — Australian Dollar' },
];

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  backendStatus,
  onRecheckBackend,
  onClearAllData,
}) {
  const dialogRef = useRef(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      setConfirmClear(false);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Light dismiss when clicking outside dialog card backdrop
  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="evencia-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="evencia-settings-title"
    >
      <div className="dialog-header">
        <h2 id="evencia-settings-title" className="dialog-title">
          Evencia Settings
        </h2>
        <button
          type="button"
          className="icon-btn-subtle"
          onClick={onClose}
          aria-label="Close settings"
        >
          <X size={18} />
        </button>
      </div>

      <div className="dialog-body">
        <div className="setting-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="setting-label">Gemini Backend Connection</span>
            <button
              type="button"
              className="copy-btn"
              onClick={onRecheckBackend}
              aria-label="Refresh connection status"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>
          <div className="status-detail-box">
            <div>
              <strong>Server:</strong>{' '}
              {backendStatus.reachable ? `Connected (${API_DISPLAY_HOST})` : 'Not reachable'}
            </div>
            <div>
              <strong>API Key:</strong>{' '}
              {backendStatus.hasApiKey
                ? 'Configured on backend (never exposed to browser)'
                : 'Missing — add GEMINI_API_KEY to .env'}
            </div>
            <div>
              <strong>Model:</strong> {backendStatus.model || 'gemini-3.8-flash'}
            </div>
            {backendStatus.isDeprecatedModel && (
              <div style={{ color: 'var(--danger-text)', marginTop: 4 }}>
                Warning: The configured model is deprecated. Switch GEMINI_MODEL to{' '}
                <code>{backendStatus.defaultModel || 'gemini-3.8-flash'}</code>.
              </div>
            )}
          </div>
        </div>

        <div className="setting-group">
          <label htmlFor="currency-select" className="setting-label">
            Default Budget Currency
          </label>
          <select
            id="currency-select"
            className="setting-select"
            value={settings.preferredCurrency || 'INR'}
            onChange={(e) => onUpdateSettings({ ...settings, preferredCurrency: e.target.value })}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="setting-desc">
            Used when estimating a new event budget before you specify a currency in chat.
          </span>
        </div>

        <div className="setting-group">
          <div className="setting-toggle-row">
            <div>
              <div className="setting-label">Show message timestamps</div>
              <div className="setting-desc">Display send time below each message bubble.</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.showTimestamps)}
              onChange={(e) =>
                onUpdateSettings({ ...settings, showTimestamps: e.target.checked })
              }
              style={{ width: 18, height: 18, accentColor: 'var(--violet-600)' }}
              aria-label="Toggle message timestamps"
            />
          </div>
        </div>

        <div className="setting-group">
          <span className="setting-label">Local Storage Data</span>
          <span className="setting-desc">
            Evencia stores your chat history, checklists, and budgets locally in this browser.
          </span>
          {!confirmClear ? (
            <button
              type="button"
              className="danger-outline-btn"
              onClick={() => setConfirmClear(true)}
            >
              Clear all saved conversations
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="danger-outline-btn"
                style={{ flex: 1, background: 'var(--danger-bg)' }}
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  onClose();
                }}
              >
                Confirm delete all
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="dialog-footer">
        <button type="button" className="primary-btn" onClick={onClose}>
          Done
        </button>
      </div>
    </dialog>
  );
}
