import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { AlertCircle } from 'lucide-react';
import { Sidebar } from './components/Sidebar.jsx';
import { ChatHeader } from './components/ChatHeader.jsx';
import { WelcomeView } from './components/WelcomeView.jsx';
import { MessageBubble } from './components/MessageBubble.jsx';
import { TypingIndicator } from './components/TypingIndicator.jsx';
import { ChatInput } from './components/ChatInput.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { EventContextCard } from './components/cards/EventContextCard.jsx';
import {
  createNewConversation,
  loadConversations,
  saveConversations,
  loadActiveChatId,
  saveActiveChatId,
  loadSettings,
  saveSettings,
  clearAllEvenciaData,
  DEFAULT_SETTINGS,
} from './utils/storage.js';
import {
  recalculateBudgetClient,
  calculateReadinessClient,
} from './utils/eventMath.js';
import { checkBackendHealth, sendChatMessage } from './services/api.js';

function makeChatTitle(text) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return 'New event chat';
  return clean.length > 42 ? `${clean.slice(0, 42).trim()}…` : clean;
}

export default function App() {
  const [conversations, setConversations] = useState(() => {
    const saved = loadConversations();
    if (saved.length > 0) return saved;
    return [createNewConversation()];
  });

  const [activeChatId, setActiveChatId] = useState(() => {
    const savedId = loadActiveChatId();
    const savedList = loadConversations();
    if (savedId && savedList.some((c) => c.id === savedId)) {
      return savedId;
    }
    return savedList[0]?.id || null;
  });

  const [settings, setSettings] = useState(() => loadSettings());
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({
    reachable: true,
    configured: true,
    hasApiKey: true,
    model: 'gemini-3.8-flash',
    defaultModel: 'gemini-3.8-flash',
    checked: false,
  });

  const inFlightRef = useRef(false);
  const chatEndRef = useRef(null);

  // Ensure activeChatId always points to an existing conversation
  const activeChat = useMemo(() => {
    const found = conversations.find((c) => c.id === activeChatId);
    return found || conversations[0] || null;
  }, [conversations, activeChatId]);

  useEffect(() => {
    if (activeChat && activeChat.id !== activeChatId) {
      setActiveChatId(activeChat.id);
    }
  }, [activeChat, activeChatId]);

  // Persist conversations, active chat, and settings to localStorage
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    if (activeChat?.id) saveActiveChatId(activeChat.id);
  }, [activeChat?.id]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Health check on mount
  const refreshBackendStatus = useCallback(async () => {
    const status = await checkBackendHealth();
    setBackendStatus({ ...status, checked: true });
  }, []);

  useEffect(() => {
    refreshBackendStatus();
  }, [refreshBackendStatus]);

  // Auto-scroll smoothly when messages or typing state change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat?.messages?.length, isLoading]);

  const updateChat = useCallback((chatId, updater) => {
    setConversations((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        return updater(chat);
      })
    );
  }, []);

  const handleNewChat = () => {
    const newChat = createNewConversation();
    setConversations((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setInputValue('');
    setIsSidebarOpen(false);
  };

  const handleSelectChat = (chatId) => {
    setActiveChatId(chatId);
    setInputValue('');
    setIsSidebarOpen(false);
  };

  const handleRenameChat = (chatId, newTitle) => {
    updateChat(chatId, (chat) => ({
      ...chat,
      title: newTitle,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteChat = (chatId) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== chatId);
      if (remaining.length === 0) {
        const fresh = createNewConversation();
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === chatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleClearAllData = () => {
    clearAllEvenciaData();
    const fresh = createNewConversation();
    setConversations([fresh]);
    setActiveChatId(fresh.id);
    setSettings({ ...DEFAULT_SETTINGS });
    setInputValue('');
  };

  // Interactive checklist toggle — recalculates live Readiness Score immediately in JS
  const handleToggleTask = useCallback(
    (taskId) => {
      if (!activeChat) return;
      updateChat(activeChat.id, (chat) => {
        const updatedChecklist = (chat.checklist || []).map((item) =>
          item.id === taskId ? { ...item, completed: !item.completed } : item
        );
        const updatedReadiness = calculateReadinessClient({
          eventContext: chat.eventContext || {},
          checklist: updatedChecklist,
          schedule: chat.schedule || [],
          budget: chat.budget || null,
          gaps: chat.gaps || [],
        });
        return {
          ...chat,
          checklist: updatedChecklist,
          readiness: updatedReadiness,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [activeChat, updateChat]
  );

  // Add custom checklist task — recalculates live Readiness Score immediately in JS
  const handleAddTask = useCallback(
    (taskText) => {
      if (!activeChat) return;
      updateChat(activeChat.id, (chat) => {
        const newTask = {
          id: `custom-${Date.now()}`,
          category: 'Custom',
          task: taskText,
          priority: 'medium',
          completed: false,
        };
        const updatedChecklist = [...(chat.checklist || []), newTask];
        const updatedReadiness = calculateReadinessClient({
          eventContext: chat.eventContext || {},
          checklist: updatedChecklist,
          schedule: chat.schedule || [],
          budget: chat.budget || null,
          gaps: chat.gaps || [],
        });
        return {
          ...chat,
          checklist: updatedChecklist,
          readiness: updatedReadiness,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [activeChat, updateChat]
  );

  // Inline budget edit — recalculates totals, shares, remaining & warnings immediately in JS
  const handleUpdateBudgetAmount = useCallback(
    (itemId, newAmount) => {
      if (!activeChat) return;
      updateChat(activeChat.id, (chat) => {
        if (!chat.budget?.items) return chat;
        const updatedItems = chat.budget.items.map((item) =>
          item.id === itemId ? { ...item, estimatedAmount: newAmount } : item
        );
        const updatedBudget = recalculateBudgetClient(
          { ...chat.budget, items: updatedItems },
          chat.eventContext?.budgetAmount
        );
        return {
          ...chat,
          budget: updatedBudget,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [activeChat, updateChat]
  );

  // Send message to backend
  const handleSend = useCallback(
    async (rawText, attachment = null, { retryErrorId = null } = {}) => {
      const text = String(rawText || '').trim();
      if (!text || !activeChat || inFlightRef.current) return;

      inFlightRef.current = true;
      setIsLoading(true);
      if (!retryErrorId) setInputValue('');

      const targetChatId = activeChat.id;
      const nowIso = new Date().toISOString();

      // Build clean history BEFORE appending this message (excludes error bubbles)
      const baseMessages = (activeChat.messages || []).filter(
        (m) => !m.isError && (m.role === 'user' || m.role === 'assistant')
      );
      const historySource =
        retryErrorId &&
        baseMessages.length > 0 &&
        baseMessages[baseMessages.length - 1].role === 'user' &&
        baseMessages[baseMessages.length - 1].content === text
          ? baseMessages.slice(0, -1)
          : baseMessages;

      const historyForApi = historySource.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: nowIso,
        attachmentName: attachment?.name || null,
      };

      updateChat(targetChatId, (chat) => {
        const filteredMessages = retryErrorId
          ? chat.messages.filter((m) => m.id !== retryErrorId)
          : chat.messages;
        const isFirstMessage = filteredMessages.length === 0;
        return {
          ...chat,
          title:
            isFirstMessage && chat.title === 'New event chat'
              ? makeChatTitle(text)
              : chat.title,
          messages: retryErrorId ? filteredMessages : [...filteredMessages, userMsg],
          updatedAt: nowIso,
        };
      });

      try {
        const data = await sendChatMessage({
          message: text,
          history: historyForApi,
          eventContext: activeChat.eventContext || {},
          checklist: activeChat.checklist || [],
          schedule: activeChat.schedule || [],
          budget: activeChat.budget || null,
          gaps: activeChat.gaps || [],
          preferredCurrency: settings.preferredCurrency || 'INR',
          attachment: attachment ? { name: attachment.name, content: attachment.content } : null,
        });

        const cards = data.cards || {};
        const assistantMsg = {
          id: `msg-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          content: data.reply || 'Here is what I found for your event.',
          timestamp: new Date().toISOString(),
          suggestedChips: Array.isArray(data.suggestedChips) ? data.suggestedChips : [],
          cards,
          isOffTopic: Boolean(data.isOffTopic),
        };

        updateChat(targetChatId, (chat) => {
          const nextEventContext = data.eventContext || chat.eventContext || {};
          const nextChecklist = cards.checklist || chat.checklist || [];
          const nextSchedule = cards.schedule || chat.schedule || [];
          const nextBudget = cards.budget || chat.budget || null;
          const nextGaps = cards.gaps || chat.gaps || [];
          const nextReadiness =
            cards.readiness ||
            (nextChecklist.length > 0
              ? calculateReadinessClient({
                  eventContext: nextEventContext,
                  checklist: nextChecklist,
                  schedule: nextSchedule,
                  budget: nextBudget,
                  gaps: nextGaps,
                })
              : chat.readiness);

          // Auto-refine default chat title once we learn the event type
          const shouldUpdateTitle =
            nextEventContext.eventType &&
            (chat.title === 'New event chat' || chat.title.startsWith('I want to organise'));
          const nextTitle = shouldUpdateTitle
            ? nextEventContext.eventType
            : chat.title;

          return {
            ...chat,
            title: nextTitle,
            eventContext: nextEventContext,
            checklist: nextChecklist,
            schedule: nextSchedule,
            budget: nextBudget,
            gaps: nextGaps,
            readiness: nextReadiness,
            messages: [...chat.messages, assistantMsg],
            updatedAt: new Date().toISOString(),
          };
        });
      } catch (error) {
        const errorMsg = {
          id: `msg-e-${Date.now()}`,
          role: 'assistant',
          isError: true,
          content: error.message || 'Something went wrong while contacting Evencia.',
          hint: error.hint || '',
          retryText: text,
          timestamp: new Date().toISOString(),
        };

        updateChat(targetChatId, (chat) => ({
          ...chat,
          messages: [...chat.messages, errorMsg],
          updatedAt: new Date().toISOString(),
        }));

        // Refresh backend status on connection or key errors
        if (
          error.code === 'MISSING_API_KEY' ||
          error.code === 'INVALID_API_KEY' ||
          error.code === 'NETWORK_ERROR'
        ) {
          refreshBackendStatus();
        }
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [activeChat, settings.preferredCurrency, updateChat, refreshBackendStatus]
  );

  // Annotate messages so only the LATEST instance of checklist/budget/readiness uses live interactive state
  const decoratedMessages = useMemo(() => {
    const msgs = activeChat?.messages || [];
    let lastChecklistIdx = -1;
    let lastBudgetIdx = -1;
    let lastReadinessIdx = -1;
    let lastAssistantIdx = -1;

    msgs.forEach((m, i) => {
      if (m.role === 'assistant' && !m.isError) {
        lastAssistantIdx = i;
        if (m.cards?.checklist) lastChecklistIdx = i;
        if (m.cards?.budget) lastBudgetIdx = i;
        if (m.cards?.readiness) lastReadinessIdx = i;
      }
    });

    return msgs.map((m, i) => ({
      ...m,
      isLatestChecklist: i === lastChecklistIdx,
      isLatestBudget: i === lastBudgetIdx,
      isLatestReadiness: i === lastReadinessIdx,
      isLastAssistant: i === lastAssistantIdx,
    }));
  }, [activeChat?.messages]);

  const showConfigBanner =
    backendStatus.checked && (!backendStatus.reachable || !backendStatus.configured);

  return (
    <div className="app-shell">
      <Sidebar
        conversations={conversations}
        activeChatId={activeChat?.id}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="chat-main">
        <ChatHeader
          title={activeChat?.title}
          eventContext={activeChat?.eventContext}
          backendStatus={backendStatus}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {showConfigBanner && (
          <div
            className={`config-banner ${!backendStatus.reachable ? 'offline' : ''}`}
            role="alert"
          >
            <div className="config-banner-content">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                {!backendStatus.reachable ? (
                  <>
                    <strong>Backend server is not reachable.</strong> Start it with{' '}
                    <code>npm run dev:server</code> (port 5000), then click refresh in Settings.
                  </>
                ) : backendStatus.isDeprecatedModel ? (
                  <>
                    <strong>Deprecated model configured ({backendStatus.model}).</strong> Update{' '}
                    <code>GEMINI_MODEL=gemini-3.8-flash</code> in your <code>.env</code> file and
                    restart the backend.
                  </>
                ) : (
                  <>
                    <strong>Gemini API key not configured yet.</strong> Copy{' '}
                    <code>.env.example</code> to <code>.env</code>, add your real{' '}
                    <code>GEMINI_API_KEY</code>, and restart the backend server. Evencia will not
                    return fake AI responses.
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              className="chip-btn"
              onClick={refreshBackendStatus}
              style={{ flexShrink: 0 }}
            >
              Recheck
            </button>
          </div>
        )}

        <div className="chat-scroll scrollable">
          <div className="chat-container">
            {decoratedMessages.length === 0 ? (
              <WelcomeView
                onPickSuggestion={(prompt) => handleSend(prompt)}
                disabled={isLoading}
              />
            ) : (
              <>
                <EventContextCard eventContext={activeChat?.eventContext} />
                {decoratedMessages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    showTimestamps={settings.showTimestamps}
                    isLastAssistant={msg.isLastAssistant}
                    disabled={isLoading}
                    liveChecklist={activeChat?.checklist}
                    liveBudget={activeChat?.budget}
                    liveReadiness={activeChat?.readiness}
                    onPickSuggestion={(text) => handleSend(text)}
                    onRetry={(text, errorId) => handleSend(text, null, { retryErrorId: errorId })}
                    onToggleTask={handleToggleTask}
                    onAddTask={handleAddTask}
                    onUpdateBudgetAmount={handleUpdateBudgetAmount}
                  />
                ))}
                {isLoading && <TypingIndicator />}
              </>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>

        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSend={(text, attachment) => handleSend(text, attachment)}
          disabled={false}
          isLoading={isLoading}
        />
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        backendStatus={backendStatus}
        onRecheckBackend={refreshBackendStatus}
        onClearAllData={handleClearAllData}
      />
    </div>
  );
}
