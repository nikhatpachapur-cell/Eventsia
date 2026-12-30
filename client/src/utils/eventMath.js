/**
 * Client-side JS arithmetic for instant recalculations when the user toggles
 * checklist tasks, adds custom tasks, or edits estimated budget amounts.
 */

function roundMoney(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${currency} 0`;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${currency} ${Math.round(num).toLocaleString('en-US')}`;
  }
}

export function recalculateBudgetClient(budget, availableBudgetOverride = null) {
  if (!budget || !Array.isArray(budget.items) || budget.items.length === 0) {
    return null;
  }

  const currency = (budget.currency || 'INR').toUpperCase();
  const parsedAvailable =
    Number.isFinite(Number(availableBudgetOverride)) && Number(availableBudgetOverride) > 0
      ? Number(availableBudgetOverride)
      : Number.isFinite(Number(budget.availableBudget)) && Number(budget.availableBudget) > 0
        ? Number(budget.availableBudget)
        : null;

  const items = budget.items.map((item, idx) => ({
    ...item,
    id: item.id || `budget-item-${idx + 1}`,
    estimatedAmount: Math.max(0, roundMoney(Number(item.estimatedAmount) || 0)),
  }));

  const totalEstimated = roundMoney(items.reduce((sum, item) => sum + item.estimatedAmount, 0));

  const enrichedItems = items.map((item) => ({
    ...item,
    sharePercent: totalEstimated > 0 ? roundMoney((item.estimatedAmount / totalEstimated) * 100) : 0,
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
      warning = `Estimated cost exceeds your available budget by ${formatCurrency(Math.abs(remainingBudget), currency)}. Consider reducing venue, decor, or entertainment allocations.`;
    } else if (remainingBudget < parsedAvailable * 0.05) {
      status = 'tight';
      warning = `Budget margin is very tight (${utilizationPercent}% allocated). Keeping at least 10% unallocated or in contingency is recommended.`;
    } else {
      status = 'within_budget';
    }
  }

  return {
    ...budget,
    currency,
    availableBudget: parsedAvailable,
    items: enrichedItems,
    totalEstimated,
    remainingBudget,
    utilizationPercent,
    status,
    warning,
  };
}

export function calculateReadinessClient({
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
      met:
        Boolean(budget && Array.isArray(budget.items) && budget.items.length > 0) ||
        (Number.isFinite(Number(eventContext.budgetAmount)) && Number(eventContext.budgetAmount) > 0),
      weight: 6,
    },
    {
      key: 'theme',
      label: 'Theme or creative direction selected',
      met:
        Boolean(eventContext.chosenTheme && String(eventContext.chosenTheme).trim()) ||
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
  const criteriaMax = criteria.reduce((sum, c) => sum + c.weight, 0);

  const totalTasks = Array.isArray(checklist) ? checklist.length : 0;
  const completedTasks = totalTasks > 0 ? checklist.filter((item) => Boolean(item.completed)).length : 0;
  const pendingTasks = totalTasks - completedTasks;

  const taskScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 60) : 0;
  const percentage = Math.min(100, Math.max(0, Math.round(criteriaScore + taskScore)));

  const missingCriteria = criteria.filter((c) => !c.met).map((c) => c.label);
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
    importantMissingItems: [...missingCriteria, ...highPriorityPending, ...highSeverityGaps].slice(0, 6),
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
