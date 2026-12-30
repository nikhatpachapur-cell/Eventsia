import React, { useRef, useState, useEffect } from 'react';
import { Send, Mic, MicOff, Paperclip, X } from 'lucide-react';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  mapSpeechError,
} from '../utils/speech.js';

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.csv', '.json'];
const MAX_FILE_BYTES = 200 * 1024;

export function ChatInput({ value, onChange, onSend, disabled, isLoading }) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'info' | 'error', text: string }
  const [attachment, setAttachment] = useState(null); // { name, content }
  const baseTextBeforeVoiceRef = useRef('');

  const speechSupported = isSpeechRecognitionSupported();

  // Auto-resize textarea cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [value]);

  // Cleanup active speech recognition on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
      setNotice({ type: 'info', text: 'Voice captured — review your message before sending.' });
      return;
    }

    if (!speechSupported) {
      setNotice({
        type: 'error',
        text: 'Voice input is not supported in this browser. Please try Chrome, Edge, or Safari, or type your message.',
      });
      return;
    }

    const SpeechRecognition = getSpeechRecognitionConstructor();
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = true;

      baseTextBeforeVoiceRef.current = value ? `${value.trimEnd()} ` : '';
      let finalTranscript = '';

      recognition.onstart = () => {
        setIsRecording(true);
        setNotice({ type: 'info', text: 'Listening… click the mic button again to stop and review.' });
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += `${chunk} `;
          } else {
            interim += chunk;
          }
        }
        const combined = `${baseTextBeforeVoiceRef.current}${finalTranscript}${interim}`.trimStart();
        onChange(combined);
      };

      recognition.onerror = (event) => {
        const message = mapSpeechError(event.error);
        if (message) {
          setNotice({ type: 'error', text: message });
        }
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsRecording(false);
      setNotice({
        type: 'error',
        text: 'Could not start microphone recognition. Please check your browser microphone permissions.',
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setNotice({
        type: 'error',
        text: 'Please attach a plain-text event file (.txt, .md, .csv, or .json).',
      });
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setNotice({
        type: 'error',
        text: 'File is too large. Please keep event brief or guest-list files under 200 KB.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setNotice({ type: 'error', text: 'The selected file is empty.' });
        return;
      }
      setAttachment({ name: file.name, content });
      setNotice({ type: 'info', text: `Attached "${file.name}". Send your message to share it with Evencia.` });
    };
    reader.onerror = () => {
      setNotice({ type: 'error', text: 'Could not read the selected file.' });
    };
    reader.readAsText(file);
  };

  const handleSubmit = () => {
    if (disabled || isLoading) return;
    const trimmed = value.trim();
    if (!trimmed) {
      setNotice({ type: 'error', text: 'Please type a message about your event before sending.' });
      return;
    }
    if (isRecording) stopRecording();
    setNotice(null);
    onSend(trimmed, attachment);
    setAttachment(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="composer-area">
      <div className="composer-inner">
        {notice && (
          <div
            className={`composer-notice ${notice.type === 'error' ? 'error' : ''}`}
            role="status"
          >
            <span>{notice.text}</span>
            <button
              type="button"
              className="icon-btn-subtle"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="composer-box">
          {attachment && (
            <div className="attachment-chip">
              <Paperclip size={13} />
              <span>{attachment.name}</span>
              <button
                type="button"
                className="icon-btn-subtle"
                style={{ width: 20, height: 20 }}
                onClick={() => setAttachment(null)}
                aria-label={`Remove ${attachment.name}`}
              >
                <X size={12} />
              </button>
            </div>
          )}

          <div className="composer-row">
            <textarea
              ref={textareaRef}
              className="composer-textarea"
              placeholder="Tell Evencia about your event, budget, theme, or schedule…"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                if (notice?.type === 'error') setNotice(null);
              }}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={4000}
              disabled={isLoading}
              aria-label="Message Evencia"
            />

            <div className="composer-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.json"
                onChange={handleFileChange}
                hidden
                aria-hidden="true"
              />
              <button
                type="button"
                className="composer-icon-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                title="Attach event brief or notes (.txt, .md, .csv, .json)"
                aria-label="Attach event brief or notes"
              >
                <Paperclip size={18} />
              </button>

              <button
                type="button"
                className={`composer-icon-btn ${isRecording ? 'recording' : ''}`}
                onClick={toggleRecording}
                disabled={isLoading}
                title={
                  !speechSupported
                    ? 'Voice input unsupported in this browser'
                    : isRecording
                      ? 'Stop recording'
                      : 'Speak your message'
                }
                aria-label={isRecording ? 'Stop voice recording' : 'Start voice input'}
                aria-pressed={isRecording}
              >
                {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
              </button>

              <button
                type="button"
                className="send-btn"
                onClick={handleSubmit}
                disabled={disabled || isLoading || !value.trim()}
                aria-label="Send message"
                title="Send message (Enter)"
              >
                <Send size={17} />
              </button>
            </div>
          </div>
        </div>

        <div className="composer-footer-hint">
          Enter to send · Shift + Enter for new line · Budget figures are estimates, not confirmed quotes
        </div>
      </div>
    </div>
  );
}
