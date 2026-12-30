import React from 'react';
import { Clock, User } from 'lucide-react';

export function ScheduleCard({ schedule }) {
  if (!Array.isArray(schedule) || schedule.length === 0) return null;

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <Clock size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Event-Day Schedule</h3>
            <p className="rich-card-subtitle">{schedule.length} timeline blocks · Run-of-show draft</p>
          </div>
        </div>
      </div>

      <div className="rich-card-body">
        <div className="timeline">
          {schedule.map((row, idx) => (
            <div key={row.id || `${row.time}-${idx}`} className="timeline-item">
              <div className="timeline-time">{row.time}</div>
              <div>
                <div className="timeline-activity">{row.activity}</div>
                <div className="timeline-meta">
                  <span>Duration: {row.duration}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <User size={12} /> {row.owner}
                  </span>
                </div>
                {row.notes && <div className="timeline-notes">{row.notes}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
