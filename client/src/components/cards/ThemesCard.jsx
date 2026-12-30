import React from 'react';
import { Sparkles } from 'lucide-react';

export function ThemesCard({ themes, onChooseTheme, disabled }) {
  if (!Array.isArray(themes) || themes.length === 0) return null;

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Personalized Theme Ideas</h3>
            <p className="rich-card-subtitle">{themes.length} curated concepts tailored to your event</p>
          </div>
        </div>
      </div>

      <div className="rich-card-body">
        <div className="themes-grid">
          {themes.map((theme) => (
            <div key={theme.name} className="theme-tile">
              <div>
                <h4 className="theme-name">{theme.name}</h4>
                {theme.tagline && <p className="theme-tagline">{theme.tagline}</p>}
              </div>
              {theme.whyItFits && <p className="theme-why">{theme.whyItFits}</p>}

              {theme.activities?.length > 0 && (
                <div>
                  <div className="theme-section-label">Activities</div>
                  <div className="theme-tag-row">
                    {theme.activities.map((a) => (
                      <span key={a} className="mini-pill">{a}</span>
                    ))}
                  </div>
                </div>
              )}

              {theme.entertainment?.length > 0 && (
                <div>
                  <div className="theme-section-label">Entertainment</div>
                  <div className="theme-tag-row">
                    {theme.entertainment.map((e) => (
                      <span key={e} className="mini-pill">{e}</span>
                    ))}
                  </div>
                </div>
              )}

              {theme.decorConcepts?.length > 0 && (
                <div>
                  <div className="theme-section-label">Decor Concepts</div>
                  <div className="theme-tag-row">
                    {theme.decorConcepts.map((d) => (
                      <span key={d} className="mini-pill">{d}</span>
                    ))}
                  </div>
                </div>
              )}

              {onChooseTheme && (
                <button
                  type="button"
                  className="chip-btn"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                  disabled={disabled}
                  onClick={() => onChooseTheme(`Let's go with the "${theme.name}" theme!`)}
                >
                  Choose this theme
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
