import React, { useState, useMemo } from 'react';
import { ListChecks, Plus } from 'lucide-react';

export function ChecklistCard({ checklist, onToggleTask, onAddTask }) {
  const [newTaskText, setNewTaskText] = useState('');

  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of checklist || []) {
      const cat = item.category || 'General';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries());
  }, [checklist]);

  if (!Array.isArray(checklist) || checklist.length === 0) return null;

  const doneCount = checklist.filter((t) => Boolean(t.completed)).length;
  const totalCount = checklist.length;

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setNewTaskText('');
  };

  return (
    <div className="rich-card">
      <div className="rich-card-header">
        <div className="rich-card-title-group">
          <div className="rich-card-icon">
            <ListChecks size={16} />
          </div>
          <div>
            <h3 className="rich-card-title">Event Planning Checklist</h3>
            <p className="rich-card-subtitle">Tick completed tasks to update your live readiness score</p>
          </div>
        </div>
        <span className={`card-badge ${doneCount === totalCount ? 'success' : ''}`}>
          {doneCount}/{totalCount} completed
        </span>
      </div>

      <div className="rich-card-body">
        {grouped.map(([category, items]) => (
          <div key={category} className="checklist-group">
            <h4 className="checklist-category-title">{category}</h4>
            {items.map((item) => (
              <label
                key={item.id}
                className={`checklist-row ${item.completed ? 'done' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => onToggleTask(item.id)}
                />
                <span className="checklist-label">{item.task}</span>
                <span className={`priority-dot ${item.priority || 'medium'}`}>
                  {item.priority || 'medium'}
                </span>
              </label>
            ))}
          </div>
        ))}

        {onAddTask && (
          <form className="add-task-form" onSubmit={handleAdd}>
            <input
              type="text"
              className="add-task-input"
              placeholder="Add a custom task to this checklist..."
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              maxLength={140}
              aria-label="New checklist task"
            />
            <button type="submit" className="add-task-btn" disabled={!newTaskText.trim()}>
              <Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Add
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
