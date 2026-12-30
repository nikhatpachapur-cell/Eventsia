const CONVERSATIONS_KEY = 'evencia_conversations_v1';
const ACTIVE_CHAT_KEY = 'evencia_active_chat_v1';
const SETTINGS_KEY = 'evencia_settings_v1';

export const DEFAULT_SETTINGS = {
  preferredCurrency: 'INR',
  showTimestamps: true,
};

export function createNewConversation(title = 'New event chat') {
  const now = new Date().toISOString();
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
    eventContext: {},
    checklist: [],
    schedule: [],
    budget: null,
    gaps: [],
    readiness: null,
  };
}

export function loadConversations() {
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages));
  } catch {
    return [];
  }
}

export function saveConversations(conversations) {
  try {
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveChatId() {
  try {
    return window.localStorage.getItem(ACTIVE_CHAT_KEY) || null;
  } catch {
    return null;
  }
}

export function saveActiveChatId(id) {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CHAT_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
  } catch {
    // Ignore storage quota errors silently in helper
  }
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function clearAllEvenciaData() {
  try {
    window.localStorage.removeItem(CONVERSATIONS_KEY);
    window.localStorage.removeItem(ACTIVE_CHAT_KEY);
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // ignore
  }
}
