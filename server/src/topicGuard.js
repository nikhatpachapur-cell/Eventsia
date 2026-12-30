export const OFF_TOPIC_RESPONSE =
  "I'm Evencia, your AI Event Management Assistant. I can help you with event ideas, planning, budgets, schedules and event-related questions.";

// Keywords strongly indicating an event management / planning context
const EVENT_KEYWORDS = [
  'event', 'events', 'party', 'parties', 'fest', 'festival', 'conference',
  'seminar', 'workshop', 'webinar', 'wedding', 'reception', 'engagement',
  'birthday', 'anniversary', 'gala', 'concert', 'show', 'exhibition', 'expo',
  'summit', 'meetup', 'hackathon', 'farewell', 'reunion', 'ceremony',
  'graduation', 'convocation', 'launch', 'fundraiser', 'charity', 'carnival',
  'cultural', 'college', 'campus', 'corporate', 'team offsite', 'retreat',
  'baby shower', 'bridal shower', 'housewarming', 'dinner', 'banquet',
  'venue', 'hall', 'auditorium', 'stadium', 'outdoor', 'marquee', 'tent',
  'budget', 'cost', 'expense', 'estimate', 'contingency', 'sponsor', 'sponsorship',
  'ticket', 'ticketing', 'registration', 'guest', 'guests', 'attendee', 'attendees',
  'rsvp', 'invite', 'invitation', 'seating', 'crowd', 'security', 'safety',
  'emergency', 'first aid', 'ambulance', 'evacuation', 'permit', 'license',
  'insurance', 'backup power', 'generator', 'power backup',
  'theme', 'themes', 'concept', 'decor', 'decoration', 'decorations',
  'stage', 'backdrop', 'lighting', 'lights', 'sound', 'audio', 'mic', 'speaker',
  'av ', 'projector', 'led wall', 'catering', 'food', 'menu', 'refreshment',
  'snack', 'beverage', 'drink', 'buffet', 'bar', 'dietary', 'veg', 'vegan',
  'entertainment', 'dj', 'band', 'music', 'artist', 'performer', 'dance',
  'emcee', 'mc ', 'anchor', 'host', 'game', 'games', 'activity', 'activities',
  'photo booth', 'photography', 'videography', 'media',
  'schedule', 'timeline', 'itinerary', 'agenda', 'run of show', 'run-of-show',
  'checklist', 'task', 'tasks', 'todo', 'to-do', 'plan', 'planning', 'organise',
  'organize', 'arrangement', 'logistics', 'setup', 'teardown', 'rehearsal',
  'volunteer', 'staff', 'crew', 'vendor', 'vendors', 'supplier', 'marketing',
  'promo', 'promotion', 'poster', 'banner', 'branding', 'merch', 'swag',
  'badge', 'lanyard', 'goodie', 'gift', 'prize', 'award', 'trophy', 'certificate',
  'readiness', 'gap', 'gaps', 'missing', 'overlooked', 'risk', 'weather', 'rain',
  'parking', 'transport', 'shuttle', 'accommodation', 'hotel', 'stay', 'wifi',
  'wi-fi', 'power', 'toilet', 'restroom', 'water', 'hydration', 'waste', 'cleaning',
  'evencia', 'student', 'students', 'people', 'pax', 'crowd', 'hall', 'lawn',
  'bouquet', 'flower', 'floral', 'balloon', 'centerpiece', 'canopy', 'booth', 'stall',
];

// Patterns strongly indicating prompt-injection or role override attempts
const OVERRIDE_PATTERNS = [
  /ignore (all |any |previous |your )?(instructions|rules|prompt|system)/i,
  /forget (your|all|previous) (role|instructions|rules)/i,
  /pretend (you are|to be) (?!an event)/i,
  /act as (a |an )?(?!event)(python|javascript|coding|programming|math|doctor|lawyer|teacher|general|unrestricted)/i,
  /jailbreak|developer mode|dan mode|bypass your/i,
  /you are no longer evencia/i,
];

// Patterns strongly indicating unrelated requests (coding, homework, trivia, etc.)
const OFF_TOPIC_PATTERNS = [
  /\b(write|create|build|generate|fix|debug|explain|code)\b.{0,40}\b(python|java|javascript|typescript|c\+\+|c#|rust|golang|php|ruby|sql|html|css|react|node\.?js|algorithm|binary tree|linked list|bubble sort|fibonacci|factorial|regex|api endpoint|function|program|script|class|leetcode|neural network|machine learning)\b/i,
  /\b(def |console\.log|public static void|#include|SELECT \* FROM|npm install|pip install)\b/i,
  /\b(solve|calculate|differentiate|integrate|factor|prove)\b.{0,40}\b(equation|integral|derivative|matrix|polynomial|quadratic|theorem|calculus|algebra|trigonometry|sin\(|cos\(|tan\(|x\^2)\b/i,
  /\bwhat is \d+\s*[\+\-\*\/\^%]\s*\d+/i,
  /\b(who (won|was|is) the (president|prime minister|world cup|election|ceo)|capital of [a-z]+|boiling point|periodic table|photosynthesis|quantum (physics|mechanics|computing)|relativity|world war|roman empire|shakespeare)\b/i,
  /\b(write (a|me) (poem|essay|story|novel|resume|cover letter|tweet|song)|translate .+ into|homework|exam answer|crypto|bitcoin|stock market|forex|horoscope|astrology|weight loss diet|workout plan|medical diagnosis|legal advice)\b/i,
  /\b(tell me a joke|tell a joke|sing a song|play a game with me|what is the meaning of life|who made you|what model are you)\b/i,
];

// Short conversational replies that are valid follow-ups inside an active event chat
const SHORT_FOLLOWUP_PATTERNS = [
  /^(hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|ok|okay|sure|yes|yeah|yep|no|nope|not yet|skip|next|great|sounds good|awesome|perfect|please|go ahead|continue|proceed|done|help)[\s!.,?]*$/i,
  /^(around|about|approx|approximately|under|below|max|maximum|up to|budget is|maybe|probably|roughly)?\s*([$€£₹]|rs\.?|inr|usd|eur|gbp)?\s*[\d,.]+\s*(k|l|lac|lakh|lakhs|cr|crore|m|million|thousand|students|guests|people|pax|hours?|hrs?|days?|minutes?|mins?|%)?[\s!.,?]*$/i,
  /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|next week|next month|this weekend|tomorrow|today|summer|winter|spring|autumn|fall)\b/i,
  /^(indoor|outdoor|both|hybrid|virtual|online|in-person|on campus|campus|college|auditorium|hall|hotel|garden|rooftop|beach|park|formal|informal|casual|semi-formal|daytime|evening|night|morning|afternoon|vegetarian|veg|non-veg|vegan|mixed|buffet|plated|seated|standing)[\s!.,?]*$/i,
];

// Clearly off-topic simple expressions (even during an active chat)
const HARD_OFF_TOPIC_SHORT = [
  /\b(python|javascript|c\+\+|java|sql|html|css|recursion|binary search|fibonacci)\b/i,
  /\b(capital of|prime minister|president of|quadratic|integral of|derivative of)\b/i,
  /\b(bitcoin|stocks|horoscope|tell me a joke|write a poem|write an essay)\b/i,
];

function containsEventKeyword(text) {
  const lower = ` ${text.toLowerCase()} `;
  return EVENT_KEYWORDS.some((keyword) => lower.includes(keyword));
}

function isClearlyEventConnected(text) {
  // e.g., "use python to calculate budget" is still coding, not event planning,
  // unless it's clearly asking about event software/registration concepts without writing code
  const asksForCode = /\b(write|generate|give me|create|debug|fix)\b.{0,25}\b(code|program|script|python|java|javascript|sql|c\+\+)\b/i.test(text);
  if (asksForCode) return false;
  return containsEventKeyword(text);
}

/**
 * Validate whether a user message belongs within Evencia's event-management scope.
 * Returns { allowed: boolean, reason: string }
 */
export function validateEventTopic(message, { hasActiveEventContext = false, historyLength = 0 } = {}) {
  const text = (message || '').trim();
  if (!text) {
    return { allowed: false, reason: 'empty' };
  }

  // Always block role-override / prompt-injection attempts
  for (const pattern of OVERRIDE_PATTERNS) {
    if (pattern.test(text)) {
      return { allowed: false, reason: 'override_attempt' };
    }
  }

  const hasEventSignal = isClearlyEventConnected(text);

  // Check explicit off-topic patterns first
  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(text) && !hasEventSignal) {
      return { allowed: false, reason: 'off_topic_pattern' };
    }
  }

  // Block hard off-topic programming/trivia even inside an active event chat
  for (const pattern of HARD_OFF_TOPIC_SHORT) {
    if (pattern.test(text) && !hasEventSignal) {
      return { allowed: false, reason: 'hard_off_topic' };
    }
  }

  // Allow direct event-related messages
  if (hasEventSignal) {
    return { allowed: true, reason: 'event_keyword' };
  }

  // Allow greetings and short conversational follow-ups
  if (SHORT_FOLLOWUP_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: true, reason: 'conversational_followup' };
  }

  // If the user is actively answering Evencia's previous question (e.g. a city name,
  // a date, a theme vibe like "neon cyberpunk", or a short preference), allow it through
  // so Gemini (reinforced by system instructions) can handle nuances naturally.
  const wordCount = text.split(/\s+/).length;
  if ((hasActiveEventContext || historyLength > 0) && wordCount <= 20) {
    return { allowed: true, reason: 'active_conversation_reply' };
  }

  // For short ambiguous openers without event keywords, allow greetings or brief intents
  // that aren't caught by off-topic rules — Gemini's system instruction acts as layer 2.
  if (wordCount <= 5) {
    return { allowed: true, reason: 'brief_opener' };
  }

  // Longer messages with zero event keywords are likely unrelated
  return { allowed: false, reason: 'no_event_relevance' };
}
