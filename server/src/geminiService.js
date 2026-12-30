import { GoogleGenAI } from '@google/genai';
import { getConfig } from './config.js';
import {
  EVENCIA_SYSTEM_INSTRUCTION,
  EVENCIA_RESPONSE_SCHEMA,
  buildInteractionInput,
} from './prompt.js';
import { parseAndEnrichResponse } from './responseParser.js';

export class EvenciaApiError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', hint = '' } = {}) {
    super(message);
    this.name = 'EvenciaApiError';
    this.status = status;
    this.code = code;
    this.hint = hint;
  }
}

/**
 * Maps SDK, HTTP, and network errors into clear, actionable user-facing errors.
 * Never leaks secrets or raw stack traces to the browser.
 */
export function mapGeminiError(error, model) {
  const status = error?.status || error?.statusCode || error?.response?.status || null;
  const rawMessage = String(error?.message || '').trim();
  const lower = rawMessage.toLowerCase();

  if (error instanceof EvenciaApiError) {
    return error;
  }

  if (
    status === 401 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    status === 403
  ) {
    return new EvenciaApiError(
      'Your Gemini API key appears invalid or lacks permission.',
      {
        status: 401,
        code: 'INVALID_API_KEY',
        hint: 'Double-check GEMINI_API_KEY in your .env file and ensure the key is active in Google AI Studio, then restart the backend.',
      }
    );
  }

  if (
    status === 429 ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('too many requests')
  ) {
    return new EvenciaApiError(
      'Gemini API rate limit or quota has been reached.',
      {
        status: 429,
        code: 'RATE_LIMIT_OR_QUOTA',
        hint: 'Wait a moment and try again, or check your quota and billing settings in Google AI Studio.',
      }
    );
  }

  if (
    status === 503 ||
    lower.includes('service_unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return new EvenciaApiError(
      `The Gemini model "${model}" is temporarily experiencing high demand.`,
      {
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
        hint: 'Please try again in a moment, or set GEMINI_MODEL=gemini-3.5-flash-lite in your .env file for faster availability.',
      }
    );
  }

  if (
    status === 404 ||
    lower.includes('not found') ||
    lower.includes('model') && (lower.includes('deprecated') || lower.includes('unsupported') || lower.includes('not supported') || lower.includes('unavailable'))
  ) {
    return new EvenciaApiError(
      `The configured Gemini model "${model}" is unavailable or unsupported.`,
      {
        status: 404,
        code: 'MODEL_UNAVAILABLE',
        hint: 'Update GEMINI_MODEL in your .env file to a current supported model such as gemini-3.8-flash and restart the backend.',
      }
    );
  }

  if (
    lower.includes('abort') ||
    lower.includes('timeout') ||
    lower.includes('timed out')
  ) {
    return new EvenciaApiError(
      'The Gemini request timed out before finishing.',
      {
        status: 504,
        code: 'TIMEOUT',
        hint: 'Please try sending your message again. If this repeats, try a shorter request or check your internet connection.',
      }
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('network')
  ) {
    return new EvenciaApiError(
      'Unable to reach the Google Gemini API due to a network issue.',
      {
        status: 502,
        code: 'NETWORK_ERROR',
        hint: 'Check that the machine running the backend has internet access and can reach generativelanguage.googleapis.com.',
      }
    );
  }

  if (rawMessage === 'EMPTY_MODEL_RESPONSE') {
    return new EvenciaApiError(
      'Gemini returned an empty response. Please rephrase and try again.',
      {
        status: 502,
        code: 'EMPTY_RESPONSE',
        hint: 'Try sending a slightly more specific event-planning message.',
      }
    );
  }

  if (status === 400 || lower.includes('invalid_argument')) {
    return new EvenciaApiError(
      'Gemini rejected the request format or model configuration.',
      {
        status: 400,
        code: 'INVALID_REQUEST',
        hint: 'Check that GEMINI_MODEL in .env is a valid text model (e.g. gemini-3.8-flash) and that @google/genai is up to date.',
      }
    );
  }

  return new EvenciaApiError(
    'Evencia could not generate a response from Gemini right now.',
    {
      status: 502,
      code: 'GEMINI_ERROR',
      hint: rawMessage ? `Details: ${rawMessage.slice(0, 180)}` : 'Please check the backend terminal logs and try again.',
    }
  );
}

/**
 * Generates an Evencia chat response via the official @google/genai Interactions API.
 */
export async function generateEvenciaReply({
  message,
  history = [],
  eventContext = {},
  checklist = [],
  schedule = [],
  budget = null,
  gaps = [],
  preferredCurrency = 'INR',
  attachment = null,
}) {
  const config = getConfig();

  if (!config.hasApiKey) {
    throw new EvenciaApiError(
      'Gemini API key is not configured on the backend yet.',
      {
        status: 503,
        code: 'MISSING_API_KEY',
        hint: 'Copy .env.example to .env, set GEMINI_API_KEY to your real key from Google AI Studio, and restart the backend server.',
      }
    );
  }

  if (config.isDeprecatedModel) {
    throw new EvenciaApiError(
      `Configured model "${config.model}" is deprecated.`,
      {
        status: 400,
        code: 'DEPRECATED_MODEL',
        hint: `Set GEMINI_MODEL=${config.defaultModel} in your .env file and restart the backend server.`,
      }
    );
  }

  const client = new GoogleGenAI({ apiKey: config.apiKey });

  const inputText = buildInteractionInput({
    history,
    latestMessage: message,
    eventContext,
    checklist,
    schedule,
    budget,
    preferredCurrency,
    attachment,
    maxHistoryMessages: config.maxHistoryMessages,
  });

  const modelsToTry = [config.model, ...(config.fallbackModels || [])];
  let lastMappedError = null;

  for (const model of modelsToTry) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), config.requestTimeoutMs);

    try {
      const interaction = await client.interactions.create(
        {
          model,
          system_instruction: EVENCIA_SYSTEM_INSTRUCTION,
          input: inputText,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EVENCIA_RESPONSE_SCHEMA,
          },
          generation_config: {
            max_output_tokens: 4096,
          },
        },
        {
          signal: abortController.signal,
          retries: { strategy: 'none' },
        }
      );

      const rawText = interaction?.output_text || '';
      if (!rawText.trim()) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      const enriched = parseAndEnrichResponse({
        rawText,
        currentContext: eventContext,
        existingChecklist: checklist,
        existingSchedule: schedule,
        existingBudget: budget,
        existingGaps: gaps,
        preferredCurrency,
      });

      return {
        ...enriched,
        model,
        usedFallbackModel: model !== config.model,
      };
    } catch (error) {
      const mapped = mapGeminiError(error, model);
      lastMappedError = mapped;

      const isTransientModelIssue =
        mapped.code === 'SERVICE_UNAVAILABLE' || mapped.code === 'TIMEOUT';

      if (isTransientModelIssue && model !== modelsToTry[modelsToTry.length - 1]) {
        console.warn(
          `[Evencia] Model "${model}" returned ${mapped.code}; retrying with fallback model.`
        );
        continue;
      }

      throw mapped;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastMappedError;
}
