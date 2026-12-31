import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { getConfig } from './config.js';
import { validateEventTopic, OFF_TOPIC_RESPONSE } from './topicGuard.js';
import { generateEvenciaReply, EvenciaApiError } from './geminiService.js';
import { calculateBudget, calculateReadiness } from './eventMath.js';
import { sanitizeAttachment } from './uploadParser.js';

const app = express();
app.set('trust proxy', 1);
const config = getConfig();

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / server-to-server requests with no Origin header
      if (!origin) return callback(null, true);
      if (config.clientOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(express.json({ limit: '512kb' }));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many messages sent in a short time. Please wait a moment and try again.',
    code: 'LOCAL_RATE_LIMIT',
  },
});

/**
 * Health & configuration check (never exposes API keys).
 */
app.get('/api/health', (_req, res) => {
  const current = getConfig();
  res.json({
    status: 'ok',
    service: 'evencia-backend',
    configured: current.hasApiKey && !current.isDeprecatedModel,
    hasApiKey: current.hasApiKey,
    isDeprecatedModel: current.isDeprecatedModel,
    model: current.model,
    defaultModel: current.defaultModel,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Main conversational endpoint.
 * Runs topic validation BEFORE calling Gemini, then enriches AI output with JS arithmetic.
 */
app.post('/api/chat', chatLimiter, async (req, res, next) => {
  try {
    const current = getConfig();
    const {
      message,
      history = [],
      eventContext = {},
      checklist = [],
      schedule = [],
      budget = null,
      gaps = [],
      preferredCurrency = 'INR',
      attachment = null,
    } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: 'Please enter a message before sending.',
        code: 'EMPTY_MESSAGE',
      });
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length > current.maxMessageLength) {
      return res.status(400).json({
        error: `Message is too long (maximum ${current.maxMessageLength} characters).`,
        code: 'MESSAGE_TOO_LONG',
      });
    }

    // Validate optional text attachment
    let safeAttachment = null;
    if (attachment) {
      const parsed = sanitizeAttachment(attachment);
      if (parsed?.error) {
        return res.status(400).json({
          error: parsed.error,
          code: 'INVALID_ATTACHMENT',
        });
      }
      safeAttachment = parsed;
    }

    // Lightweight backend topic-validation layer (layer 1 before Gemini system prompt)
    const hasActiveEventContext = Boolean(
      eventContext &&
        typeof eventContext === 'object' &&
        Object.values(eventContext).some(
          (v) => v !== null && v !== undefined && String(v).trim() !== ''
        )
    );

    const topicCheck = validateEventTopic(trimmedMessage, {
      hasActiveEventContext,
      historyLength: Array.isArray(history) ? history.length : 0,
    });

    if (!topicCheck.allowed) {
      return res.json({
        reply: OFF_TOPIC_RESPONSE,
        isOffTopic: true,
        blockedBy: 'topic_guard',
        suggestedChips: [
          'I want to organise a college fest for 500 students',
          'Help me estimate my event budget',
          'Create an event planning checklist',
        ],
        eventContext,
        cards: {},
      });
    }

    const result = await generateEvenciaReply({
      message: trimmedMessage,
      history,
      eventContext,
      checklist,
      schedule,
      budget,
      gaps,
      preferredCurrency,
      attachment: safeAttachment,
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

/**
 * Pure JavaScript recalculation endpoint for budget edits or readiness checks.
 */
app.post('/api/recalculate', (req, res) => {
  const { eventContext = {}, checklist = [], schedule = [], budget = null, gaps = [] } =
    req.body || {};

  const recalculatedBudget = budget
    ? calculateBudget(budget, eventContext.budgetAmount, eventContext.budgetCurrency || 'INR')
    : null;

  const readiness = calculateReadiness({
    eventContext,
    checklist,
    schedule,
    budget: recalculatedBudget,
    gaps,
  });

  res.json({
    budget: recalculatedBudget,
    readiness,
  });
});

// Unknown API route handler
app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'API endpoint not found.',
    code: 'NOT_FOUND',
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err instanceof EvenciaApiError) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
      hint: err.hint,
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON payload in request body.',
      code: 'BAD_JSON',
    });
  }

  console.error('[Evencia Backend Error]', err?.message || err);
  return res.status(500).json({
    error: 'An unexpected server error occurred. Please check the backend logs.',
    code: 'INTERNAL_ERROR',
  });
});

if (process.env.VERCEL) {
  console.log('✨ Evencia backend running on Vercel');
} else {
  app.listen(config.port, () => {
    const statusLabel = config.hasApiKey
      ? `Gemini configured (model: ${config.model})`
      : 'Gemini API key NOT configured yet (set GEMINI_API_KEY in .env)';
    console.log(`\n✨ Evencia backend running on http://localhost:${config.port}`);
    console.log(`   Status: ${statusLabel}\n`);
  });
}

export default app;
