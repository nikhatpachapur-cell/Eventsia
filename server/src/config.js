import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from project root .env first, then server/.env if present
const rootEnvPath = path.resolve(__dirname, '../../.env');
const serverEnvPath = path.resolve(__dirname, '../.env');

if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath, override: false });
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
export const DEFAULT_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
export const DEPRECATED_MODEL_PREFIXES = [
  'gemini-1.0',
  'gemini-1.5',
  'gemini-2.0',
  'gemini-2.5',
];

export function isPlaceholderKey(key) {
  if (!key || typeof key !== 'string') return true;
  const trimmed = key.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower === 'your_gemini_api_key_here' ||
    lower === 'your-api-key' ||
    lower === 'replace_me' ||
    lower.includes('placeholder')
  );
}

export function getConfig() {
  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  const configuredModel = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  const port = Number.parseInt(process.env.PORT || '5000', 10) || 5000;
  const clientOriginRaw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const clientOrigins = clientOriginRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const isDeprecatedModel = DEPRECATED_MODEL_PREFIXES.some((prefix) =>
    configuredModel.toLowerCase().startsWith(prefix)
  );

  const configuredFallback = (process.env.GEMINI_FALLBACK_MODEL || '').trim();
  const primaryModel = configuredModel || DEFAULT_GEMINI_MODEL;
  const fallbackModels = [
    ...(configuredFallback ? [configuredFallback] : []),
    ...DEFAULT_FALLBACK_MODELS,
  ].filter(
    (candidate, idx, arr) =>
      candidate &&
      candidate !== primaryModel &&
      arr.indexOf(candidate) === idx &&
      !DEPRECATED_MODEL_PREFIXES.some((prefix) => candidate.toLowerCase().startsWith(prefix))
  );

  return {
    apiKey: rawKey,
    hasApiKey: !isPlaceholderKey(rawKey),
    model: primaryModel,
    fallbackModels,
    defaultModel: DEFAULT_GEMINI_MODEL,
    isDeprecatedModel,
    port,
    clientOrigins,
    maxHistoryMessages: 16,
    maxMessageLength: 4000,
    requestTimeoutMs: 60000,
  };
}
