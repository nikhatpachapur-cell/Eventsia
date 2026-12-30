# EVENCIA — AI-Powered Event Management Chatbot

**Evencia** is a standalone conversational AI Event Management Assistant built with **React + Vite**, **Node.js + Express**, and the official current **Google Gen AI SDK (`@google/genai`)** powered by Gemini.

It guides users naturally from their first event idea to event-day execution — with strict event-only topic validation, progressive requirement discovery, real JavaScript budget arithmetic, interactive checklists, event-day schedules, gap analysis, live event readiness scoring, venue/vendor criteria guidance, browser voice input, and local chat persistence.

---

## Features

- **Conversational AI Assistant (Gemini API)** via `@google/genai` Interactions API (`gemini-3.8-flash` default, configurable with `GEMINI_MODEL`).
- **Strict Event-Only Guardrails**: Lightweight backend topic-validation layer (`server/src/topicGuard.js`) + reinforced Gemini system instructions.
- **Smart Event Understanding**: Progressively tracks event type, date, location, guests, budget, purpose, preferences, chosen theme, and special requirements without re-asking.
- **Theme & Idea Generator**: Curated concepts with explanations, activities, entertainment, and decor ideas.
- **Smart Budget Estimator**: Real JavaScript arithmetic (`eventMath.js`) computes totals, shares, contingency reserves (auto-added at 10% if omitted), remaining budget, and over-budget/tight warnings. Inline editable category amounts. Clearly labeled as planning estimates — never confirmed vendor prices.
- **Interactive Event Checklist**: Categorized tasks with priority badges, check-off toggles, and custom task creation.
- **Event-Day Schedule Generator**: Clean timeline card with time, activity, duration, responsible team, and notes.
- **Event Gap Detector**: Surfaces overlooked items (crowd safety, emergency plans, backup power, weather, permits) with severity & suggestions.
- **Live Event Readiness Score**: Calculated strictly in JavaScript (40% defined plan criteria + 60% actual checklist completion). Updates instantly when tasks are toggled.
- **Venue & Vendor Criteria**: Suggests vendor categories, questions to ask, and venue criteria (no fake bookings or live availability claims).
- **Conversation History**: Multiple chats, New Chat, search, rename, delete, and `localStorage` persistence with bounded backend context window + preserved event memory.
- **Voice Input**: Real browser Web Speech API microphone button (review transcript before sending, clear permission & unsupported-browser alerts).
- **Text Attachment Support**: Attach plain-text event briefs or guest notes (`.txt`, `.md`, `.csv`, `.json`, max 200 KB).

---

## Folder Structure

```text
Evensia/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── index.js           # Express server, CORS, rate limiting, API routes
│   │   ├── config.js          # Environment config & deprecated model guard
│   │   ├── topicGuard.js      # Backend event-only topic validation layer
│   │   ├── prompt.js          # Evencia system prompt, JSON schema, context window
│   │   ├── geminiService.js   # Official @google/genai SDK integration & error mapper
│   │   ├── eventMath.js       # Real JS budget & readiness calculations
│   │   ├── responseParser.js  # Defensively validates & enriches Gemini output
│   │   └── uploadParser.js    # Safe text attachment validator/sanitizer
│   └── test/
│       └── backend.test.js    # Node built-in unit tests for backend logic
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js         # Vite config with /api proxy to port 5000
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── services/
        │   └── api.js
        ├── utils/
        │   ├── storage.js
        │   ├── eventMath.js
        │   └── speech.js
        └── components/
            ├── EvenciaLogo.jsx
            ├── Sidebar.jsx
            ├── ChatHeader.jsx
            ├── WelcomeView.jsx
            ├── MessageBubble.jsx
            ├── TypingIndicator.jsx
            ├── ChatInput.jsx
            ├── SettingsModal.jsx
            └── cards/
                ├── EventContextCard.jsx
                ├── ThemesCard.jsx
                ├── BudgetCard.jsx
                ├── ChecklistCard.jsx
                ├── ScheduleCard.jsx
                ├── GapsCard.jsx
                ├── ReadinessCard.jsx
                └── VendorsCard.jsx
```

---

## Setup & Installation

### Prerequisites
- **Node.js** >= 20
- A **Google Gemini API Key** from Google AI Studio

### 1. Install Dependencies

From the project root (`c:\Evensia`):

```bash
npm run install:all
```

Or manually:

```bash
npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

(On Windows PowerShell: `Copy-Item .env.example .env`)

Edit `.env` and set your real API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

> **Security:** Never commit `.env` to GitHub. `.gitignore` already excludes it. The API key is read strictly by the Node.js backend and is never sent to or bundled in the frontend.

---

## Running the Application

Open two terminal windows from the project root:

**Terminal 1 — Start the Backend (port 5000):**
```bash
npm run dev:server
```

**Terminal 2 — Start the Frontend (port 5173):**
```bash
npm run dev:client
```

Open **http://localhost:5173** in your browser.

---

## Testing

### 1. Run Backend Unit Tests
```bash
npm run test:server
```

### 2. Verify Health Endpoint
```bash
curl http://localhost:5000/api/health
```

Expected response when configured:
```json
{
  "status": "ok",
  "service": "evencia-backend",
  "configured": true,
  "hasApiKey": true,
  "isDeprecatedModel": false,
  "model": "gemini-3.8-flash"
}
```

### 3. Test Live Gemini Integration & Demo Flow

Try the demonstration flow in the UI:
1. Send: `"I want to organise a college fest for 500 students."`
2. Answer Evencia's progressive follow-up questions (date, location, budget, vibe/preferences).
3. Ask for:
   - Theme ideas
   - A budget estimate (try editing a category amount inline to see real JS recalculations)
   - A planning checklist (tick off tasks and watch the Readiness Score update live)
   - An event-day schedule
   - Overlooked gaps
   - Venue criteria & vendor categories
4. Test the strict topic boundary:
   - Send: `"Write a Python program for binary search."`
   - Evencia responds with: `"I'm Evencia, your AI Event Management Assistant. I can help you with event ideas, planning, budgets, schedules and event-related questions."`

---

## Known Limitations

- **No live bookings or pricing**: Evencia provides planning estimates, checklists, and venue/vendor criteria only — it does not connect to live booking APIs or confirm market quotes.
- **Browser speech recognition**: Relies on the browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which works best in Chrome, Edge, and Safari and may require internet connectivity. Unsupported browsers display a clear notice.
- **Attachment scope**: Only plain-text files (`.txt`, `.md`, `.csv`, `.json` up to 200 KB) are supported for event briefs and guest notes.
- **Local storage persistence**: Chat history is saved locally in your browser (not synced across devices or backed by a database).
