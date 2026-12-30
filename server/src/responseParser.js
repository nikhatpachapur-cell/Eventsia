import { calculateBudget, calculateReadiness } from './eventMath.js';
import { OFF_TOPIC_RESPONSE } from './topicGuard.js';

function mergeEventContext(currentContext = {}, update = {}) {
  const merged = { ...(currentContext || {}) };
  if (!update || typeof update !== 'object') return merged;

  const stringFields = [
    'eventType',
    'date',
    'location',
    'budgetCurrency',
    'purpose',
    'preferences',
    'specialRequirements',
    'chosenTheme',
  ];

  for (const field of stringFields) {
    if (typeof update[field] === 'string' && update[field].trim()) {
      merged[field] = update[field].trim();
    }
  }

  const numberFields = ['guestCount', 'budgetAmount'];
  for (const field of numberFields) {
    const val = Number(update[field]);
    if (update[field] !== null && update[field] !== undefined && Number.isFinite(val) && val > 0) {
      merged[field] = val;
    }
  }

  return merged;
}

function normalizeThemes(rawThemes) {
  if (!Array.isArray(rawThemes) || rawThemes.length === 0) return null;
  const cleaned = rawThemes
    .filter((t) => t && typeof t.name === 'string' && t.name.trim())
    .slice(0, 5)
    .map((t) => ({
      name: t.name.trim(),
      tagline: typeof t.tagline === 'string' ? t.tagline.trim() : '',
      whyItFits: typeof t.whyItFits === 'string' ? t.whyItFits.trim() : '',
      activities: Array.isArray(t.activities)
        ? t.activities.map((a) => String(a).trim()).filter(Boolean).slice(0, 6)
        : [],
      entertainment: Array.isArray(t.entertainment)
        ? t.entertainment.map((e) => String(e).trim()).filter(Boolean).slice(0, 6)
        : [],
      decorConcepts: Array.isArray(t.decorConcepts)
        ? t.decorConcepts.map((d) => String(d).trim()).filter(Boolean).slice(0, 6)
        : [],
    }));
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeChecklist(rawChecklist, existingChecklist = []) {
  if (!Array.isArray(rawChecklist) || rawChecklist.length === 0) return null;

  // Preserve completion status for matching task text or IDs if regenerating
  const existingDoneById = new Map();
  const existingDoneByTask = new Map();
  for (const item of Array.isArray(existingChecklist) ? existingChecklist : []) {
    if (item && item.completed) {
      if (item.id) existingDoneById.set(item.id, true);
      if (item.task) existingDoneByTask.set(item.task.toLowerCase().trim(), true);
    }
  }

  const allowedPriorities = new Set(['high', 'medium', 'low']);
  const cleaned = rawChecklist
    .filter((item) => item && typeof item.task === 'string' && item.task.trim())
    .slice(0, 40)
    .map((item, idx) => {
      const id = String(item.id || `task-${Date.now()}-${idx}`).trim();
      const task = item.task.trim();
      const priority = allowedPriorities.has(String(item.priority || '').toLowerCase())
        ? String(item.priority).toLowerCase()
        : 'medium';
      const completed =
        existingDoneById.get(id) ||
        existingDoneByTask.get(task.toLowerCase()) ||
        Boolean(item.completed);

      return {
        id,
        category: String(item.category || 'General').trim(),
        task,
        priority,
        completed,
      };
    });

  return cleaned.length > 0 ? cleaned : null;
}

function normalizeSchedule(rawSchedule) {
  if (!Array.isArray(rawSchedule) || rawSchedule.length === 0) return null;
  const cleaned = rawSchedule
    .filter((row) => row && typeof row.activity === 'string' && row.activity.trim())
    .slice(0, 30)
    .map((row, idx) => ({
      id: `sched-${idx + 1}`,
      time: String(row.time || 'TBD').trim(),
      activity: row.activity.trim(),
      duration: String(row.duration || '—').trim(),
      owner: String(row.owner || 'Event Team').trim(),
      notes: typeof row.notes === 'string' ? row.notes.trim() : '',
    }));
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeGaps(rawGaps) {
  if (!Array.isArray(rawGaps) || rawGaps.length === 0) return null;
  const allowedSeverities = new Set(['high', 'medium', 'low']);
  const cleaned = rawGaps
    .filter((g) => g && typeof g.area === 'string' && g.area.trim())
    .slice(0, 12)
    .map((g, idx) => ({
      id: `gap-${idx + 1}`,
      area: g.area.trim(),
      issue: String(g.issue || '').trim(),
      severity: allowedSeverities.has(String(g.severity || '').toLowerCase())
        ? String(g.severity).toLowerCase()
        : 'medium',
      suggestion: String(g.suggestion || '').trim(),
    }));
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeVendors(rawVendors) {
  if (!rawVendors || typeof rawVendors !== 'object') return null;
  const venueCriteria = Array.isArray(rawVendors.venueCriteria)
    ? rawVendors.venueCriteria.map((v) => String(v).trim()).filter(Boolean).slice(0, 10)
    : [];
  const categories = Array.isArray(rawVendors.categories)
    ? rawVendors.categories
        .filter((c) => c && typeof c.name === 'string' && c.name.trim())
        .slice(0, 12)
        .map((c) => ({
          name: c.name.trim(),
          purpose: String(c.purpose || '').trim(),
          questionsToAsk: Array.isArray(c.questionsToAsk)
            ? c.questionsToAsk.map((q) => String(q).trim()).filter(Boolean).slice(0, 5)
            : [],
        }))
    : [];

  if (venueCriteria.length === 0 && categories.length === 0) return null;

  return {
    venueCriteria,
    categories,
    disclaimer:
      'Criteria and vendor categories only — Evencia does not provide live availability, confirmed quotes, or bookings.',
  };
}

function safeParseJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if a model ever wraps JSON
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      try {
        return JSON.parse(fenceMatch[1].trim());
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Parses Gemini output, validates every field, enforces topic boundary,
 * and computes all budget & readiness figures strictly in JavaScript.
 */
export function parseAndEnrichResponse({
  rawText,
  currentContext = {},
  existingChecklist = [],
  existingSchedule = [],
  existingBudget = null,
  existingGaps = [],
  preferredCurrency = 'INR',
}) {
  const parsed = safeParseJson(rawText);

  if (!parsed || typeof parsed !== 'object') {
    // If Gemini returned plain text instead of JSON, wrap cleanly rather than crashing
    const fallbackReply = (rawText || '').trim();
    if (!fallbackReply) {
      throw new Error('EMPTY_MODEL_RESPONSE');
    }
    return {
      reply: fallbackReply,
      isOffTopic: false,
      suggestedChips: [],
      eventContext: currentContext,
      cards: {},
    };
  }

  if (parsed.isOffTopic === true) {
    return {
      reply: OFF_TOPIC_RESPONSE,
      isOffTopic: true,
      suggestedChips: [
        'I want to organise a college fest',
        'Help me estimate an event budget',
        'Create an event planning checklist',
      ],
      eventContext: currentContext,
      cards: {},
    };
  }

  const eventContext = mergeEventContext(currentContext, parsed.eventContextUpdate);
  const themes = normalizeThemes(parsed.themes);
  const checklist = normalizeChecklist(parsed.checklist, existingChecklist);
  const schedule = normalizeSchedule(parsed.schedule);
  const gaps = normalizeGaps(parsed.gaps);
  const vendors = normalizeVendors(parsed.vendors);

  const budget = parsed.budget
    ? calculateBudget(
        parsed.budget,
        eventContext.budgetAmount,
        eventContext.budgetCurrency || preferredCurrency
      )
    : null;

  // If budget was calculated and user didn't have a currency stored yet, sync it
  if (budget && !eventContext.budgetCurrency) {
    eventContext.budgetCurrency = budget.currency;
  }

  const effectiveChecklist = checklist || existingChecklist || [];
  const effectiveSchedule = schedule || existingSchedule || [];
  const effectiveBudget = budget || existingBudget || null;
  const effectiveGaps = gaps || existingGaps || [];

  const cards = {};
  if (themes) cards.themes = themes;
  if (budget) cards.budget = budget;
  if (checklist) cards.checklist = checklist;
  if (schedule) cards.schedule = schedule;
  if (gaps) cards.gaps = gaps;
  if (vendors) cards.vendors = vendors;

  if (parsed.includeReadiness || checklist) {
    cards.readiness = calculateReadiness({
      eventContext,
      checklist: effectiveChecklist,
      schedule: effectiveSchedule,
      budget: effectiveBudget,
      gaps: effectiveGaps,
    });
  }

  const suggestedChips = Array.isArray(parsed.suggestedChips)
    ? parsed.suggestedChips
        .map((c) => String(c || '').trim())
        .filter((c) => c.length > 0 && c.length <= 70)
        .slice(0, 4)
    : [];

  const reply = typeof parsed.reply === 'string' && parsed.reply.trim()
    ? parsed.reply.trim()
    : 'I updated your event details. What would you like to work on next?';

  return {
    reply,
    isOffTopic: false,
    suggestedChips,
    eventContext,
    cards,
  };
}
