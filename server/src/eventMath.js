/**
 * Real JavaScript arithmetic for Evencia's Budget Estimator,
 * Event Readiness Score, and baseline Gap Checks.
 * No invented/hardcoded AI percentages — every displayed figure is calculated here.
 */

export const REQUIRED_BUDGET_CATEGORIES = [
  'Venue',
  'Food',
  'Decorations',
  'Entertainment',
  'Sound and Lighting',
  'Marketing',
  'Other Expenses',
  'Contingency',
];

function roundMoney(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

/**
 * Normalize & calculate budget figures strictly using JS arithmetic.
 */
export function calculateBudget(rawBudget, availableBudget = null, fallbackCurrency = 'INR') {
  if (!rawBudget || !Array.isArray(rawBudget.items) || rawBudget.items.length === 0) {
    return null;
  }

  const currency = (rawBudget.currency || fallbackCurrency || 'INR').toUpperCase();
  const parsedAvailable =
    Number.isFinite(Number(rawBudget.availableBudget)) && Number(rawBudget.availableBudget) > 0
      ? Number(rawBudget.availableBudget)
      : Number.isFinite(Number(availableBudget)) && Number(availableBudget) > 0
        ? Number(availableBudget)
        : null;

  const items = rawBudget.items
    .map((item, idx) => {
      const estimatedAmount = Math.max(0, roundMoney(Number(item.estimatedAmount) || 0));
      return {
        id: item.id || `budget-item-${idx + 1}`,
        category: String(item.category || 'Other Expenses').trim(),
        estimatedAmount,
        notes: String(item.notes || '').trim(),
      };
    })
    .filter((item) => item.category.length > 0);

  // Sum non-contingency items and check whether contingency is already present
  const hasContingency = items.some((item) =>
    item.category.toLowerCase().includes('contingency')
  );

  let subtotalWithoutContingency = 0;
  for (const item of items) {
    if (!item.category.toLowerCase().includes('contingency')) {
      subtotalWithoutContingency += item.estimatedAmount;
    }
  }
  subtotalWithoutContingency = roundMoney(subtotalWithoutContingency);

  // If the AI forgot a contingency line, add a transparent 10% buffer via JS arithmetic
  if (!hasContingency && subtotalWithoutContingency > 0) {
    const contingencyAmount = roundMoney(subtotalWithoutContingency * 0.1);
    items.push({
      id: `budget-item-contingency`,
      category: 'Contingency',
      estimatedAmount: contingencyAmount,
      notes: 'Auto-added 10% reserve buffer for unexpected expenses (estimate).',
    });
  }

  const totalEstimated = roundMoney(
    items.reduce((sum, item) => sum + item.estimatedAmount, 0)
  );

  const enrichedItems = items.map((item) => ({
    ...item,
    sharePercent:
      totalEstimated > 0
        ? roundMoney((item.estimatedAmount / totalEstimated) * 100)
        : 0,
  }));

  let remainingBudget = null;
  let utilizationPercent = null;
  let status = 'estimate_only';
  let warning = null;

  if (parsedAvailable !== null && parsedAvailable > 0) {
    remainingBudget = roundMoney(parsedAvailable - totalEstimated);
    utilizationPercent = roundMoney((totalEstimated / parsedAvailable) * 100);

    if (remainingBudget < 0) {
      status = 'over_budget';
      warning = `Estimated cost exceeds your available budget by ${currency} ${Math.abs(remainingBudget).toLocaleString('en-US')}. Consider reducing venue, decor, or entertainment allocations.`;
    } else if (remainingBudget < parsedAvailable * 0.05) {
      status = 'tight';
      warning = `Budget margin is very tight (${utilizationPercent}% allocated). Keeping at least 10% unallocated or in contingency is recommended.`;
    } else {
      status = 'within_budget';
    }
  }

  return {
    currency,
    availableBudget: parsedAvailable,
    items: enrichedItems,
    subtotalWithoutContingency,
    totalEstimated,
    remainingBudget,
    utilizationPercent,
    status,
    warning,
    assumptions:
      String(rawBudget.assumptions || '').trim() ||
      'All figures are planning estimates based on typical allocation ratios, not confirmed vendor quotes or live market prices.',
    disclaimer:
      'Estimates only — verify actual pricing directly with local venues and vendors before booking.',
  };
}

/**
 * Calculate real Event Readiness Score from actual checklist completion
 * AND defined core preparation criteria (weighted 60% checklist, 40% core plan completeness).
 */
export function calculateReadiness({
  eventContext = {},
  checklist = [],
  schedule = [],
  budget = null,
  gaps = [],
}) {
  const criteria = [
    {
      key: 'eventType',
      label: 'Event type defined',
      met: Boolean(eventContext.eventType && String(eventContext.eventType).trim()),
      weight: 6,
    },
    {
      key: 'date',
      label: 'Event date confirmed',
      met: Boolean(eventContext.date && String(eventContext.date).trim()),
      weight: 6,
    },
    {
      key: 'location',
      label: 'Location / venue area chosen',
      met: Boolean(eventContext.location && String(eventContext.location).trim()),
      weight: 6,
    },
    {
      key: 'guestCount',
      label: 'Guest count estimated',
      met: Number.isFinite(Number(eventContext.guestCount)) && Number(eventContext.guestCount) > 0,
      weight: 6,
    },
    {
      key: 'budget',
      label: 'Budget estimated & tracked',
      met: Boolean(budget && Array.isArray(budget.items) && budget.items.length > 0) ||
        (Number.isFinite(Number(eventContext.budgetAmount)) && Number(eventContext.budgetAmount) > 0),
      weight: 6,
    },
    {
      key: 'theme',
      label: 'Theme or creative direction selected',
      met: Boolean(eventContext.chosenTheme && String(eventContext.chosenTheme).trim()) ||
        Boolean(eventContext.preferences && String(eventContext.preferences).trim()),
      weight: 5,
    },
    {
      key: 'schedule',
      label: 'Event-day schedule drafted',
      met: Array.isArray(schedule) && schedule.length > 0,
      weight: 5,
    },
  ];

  const criteriaScore = criteria.reduce((sum, c) => sum + (c.met ? c.weight : 0), 0);
  const criteriaMax = criteria.reduce((sum, c) => sum + c.weight, 0); // 40

  const totalTasks = Array.isArray(checklist) ? checklist.length : 0;
  const completedTasks = totalTasks > 0
    ? checklist.filter((item) => Boolean(item.completed)).length
    : 0;
  const pendingTasks = totalTasks - completedTasks;

  const taskScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 60) : 0;
  const percentage = Math.min(100, Math.max(0, Math.round(criteriaScore + taskScore)));

  const missingItems = criteria
    .filter((c) => !c.met)
    .map((c) => c.label);

  // Add high-severity pending checklist items or gap alerts to important missing items
  const highPriorityPending = Array.isArray(checklist)
    ? checklist
        .filter((item) => !item.completed && item.priority === 'high')
        .slice(0, 3)
        .map((item) => `Task: ${item.task}`)
    : [];

  const highSeverityGaps = Array.isArray(gaps)
    ? gaps
        .filter((g) => g.severity === 'high')
        .slice(0, 3)
        .map((g) => `Gap: ${g.area}`)
    : [];

  return {
    percentage,
    criteriaScore: Math.round(criteriaScore),
    criteriaMax,
    taskScore,
    taskMax: 60,
    completedTasks,
    pendingTasks,
    totalTasks,
    criteria,
    importantMissingItems: [...missingItems, ...highPriorityPending, ...highSeverityGaps].slice(0, 6),
    statusLabel:
      percentage >= 80
        ? 'Event Ready'
        : percentage >= 55
          ? 'On Track'
          : percentage >= 30
            ? 'In Progress'
            : 'Early Planning',
  };
}
