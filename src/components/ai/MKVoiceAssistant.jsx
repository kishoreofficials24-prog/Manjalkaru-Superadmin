import React, { useEffect, useRef, useState } from "react";
import {
  isVoiceRecognitionSupported,
  startVoiceRecognition,
  stopSpeaking,
  sendMessageToAI,
} from "../../services/aiVoiceService";
import "./MKVoiceAssistant.css";

const createMessage = (role, content) => ({
  id: `${Date.now()}-${Math.random()}`,
  role,
  content,
  time: new Date(),
});

const LANGUAGE_RULES = {
  ta: "(முக்கியம்: தூய தமிழில், தமிழ் எழுத்துகளில் மட்டும் பதில் அளிக்கவும். ஆங்கிலச் சொற்களைக் கலக்க வேண்டாம்.)",
  en: "(Important: Reply only in English. Do not use any Tamil or Tanglish words.)",
};

const hasTamil = (text) => /[\u0B80-\u0BFF]/.test(text);

// Browsers do not report voice gender, so female voices are matched by name.
const FEMALE_VOICES = {
  ta: /pallavi|saranya|kani|venba|vani/i,
  en: /female|neerja|heera|zira|aria|jenny|sonia|libby|susan|hazel|samantha|veena|google us english/i,
};

const loadVoices = () =>
  new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    if (voices.length) {
      resolve(voices);
      return;
    }
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", done);
    setTimeout(done, 1500);
  });

// Bumped on every stop, so a voice still loading does not start afterwards.
let speechRun = 0;

const TTS_URL = "http://localhost:5055/tts";
let serverAudio = null;

// Used when the browser has no female voice for the language.
const speakFromServer = async (text, language, run, onMissing) => {
  try {
    const response = await fetch(TTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    if (!response.ok) throw new Error(`Voice server: ${response.status}`);
    const blob = await response.blob();
    if (run !== speechRun) return;

    const url = URL.createObjectURL(blob);
    serverAudio = new Audio(url);
    serverAudio.onended = () => URL.revokeObjectURL(url);
    await serverAudio.play();
  } catch (error) {
    if (run !== speechRun) return;
    console.error("Voice error:", error);
    onMissing?.("Voice server is not working. Run: node tts-server.mjs");
  }
};

const stopVoice = () => {
  speechRun += 1;
  serverAudio?.pause();
  serverAudio = null;
  stopSpeaking();
  window.speechSynthesis?.cancel();
};

const speakFemale = async (text, language, onMissing) => {
  if (!window.speechSynthesis) return;
  stopVoice();
  const run = speechRun;
  const voices = await loadVoices();
  if (run !== speechRun) return;

  const voice = voices.find(
    (item) =>
      item.lang.toLowerCase().startsWith(language) &&
      FEMALE_VOICES[language].test(item.name)
  );

  const cleanText = text.replace(/[*#_`]/g, "");

  if (!voice) {
    await speakFromServer(cleanText, language, run, onMissing);
    return;
  }

  // Short pieces, because Chrome can cut off long speech.
  const parts = cleanText.match(/[^.!?\n]+[.!?]*/g) || [];
  parts.forEach((part) => {
    if (!part.trim()) return;
    const utterance = new SpeechSynthesisUtterance(part.trim());
    utterance.voice = voice;
    utterance.lang = voice.lang;
    window.speechSynthesis.speak(utterance);
  });
};

export default function MKVoiceAssistant({
  productName = "Manj",
  enabled = true,
  defaultLanguage = "en",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState(defaultLanguage);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceError, setVoiceError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const messagesRef = useRef([]);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);
  const thinkingRef = useRef(false);
  const voiceEnabledRef = useRef(true);
  const isOpenRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    messagesRef.current = messages;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    isOpenRef.current = isOpen;
  }, [voiceEnabled, isOpen]);

  useEffect(() => {
    return () => {
      // Ignore any reply that arrives after unmount.
      requestIdRef.current += 1;
      thinkingRef.current = false;
      stopVoice();
      const current = recognitionRef.current;
      recognitionRef.current = null;
      try {
        current?.abort?.();
      } catch (error) {
        // Recognition may already be stopped.
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const addMessage = (role, content) => {
    const newMessage = createMessage(role, content);
    setMessages((previous) => [...previous, newMessage]);
    messagesRef.current = [...messagesRef.current, newMessage];
    return newMessage;
  };

  const cancelListening = () => {
    const current = recognitionRef.current;
    recognitionRef.current = null;
    try {
      current?.abort?.();
    } catch (error) {
      // Recognition may already be stopped.
    }
    setListening(false);
  };

  const sendMessage = async (text, forcedLanguage) => {
    const command = text.trim();
    // Tamil script gets a Tamil reply; otherwise follow the dropdown.
    const replyLanguage =
      forcedLanguage || (hasTamil(command) ? "ta" : language);

    if (!command || thinkingRef.current) return;

    const requestId = ++requestIdRef.current;
    thinkingRef.current = true;
    cancelListening();
    stopVoice();
    setVoiceError("");
    setMessage("");

    const history = messagesRef.current.map((item) => ({
      role: item.role,
      content: item.content,
    }));

    addMessage("user", command);
    setThinking(true);

    try {
      const response = await sendMessageToAI({
        message: `${command}\n\n${LANGUAGE_RULES[replyLanguage]}`,
        language: replyLanguage,
        history,
      });

      // The chat was cleared while we were waiting.
      if (requestId !== requestIdRef.current) return;

      if (!response || !response.trim()) {
        throw new Error("Empty response received.");
      }

      addMessage("assistant", response);

      if (voiceEnabledRef.current && isOpenRef.current) {
        speakFemale(response, replyLanguage, setVoiceError);
      }
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      console.error("Manj error:", error);
      setVoiceError(
        error.message || "Unable to connect. Please try again."
      );
      // Put the text back so the user can retry.
      setMessage(command);
    } finally {
      if (requestId === requestIdRef.current) {
        thinkingRef.current = false;
        setThinking(false);
      }
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(message);
  };

  const handleVoiceInput = () => {
    setVoiceError("");

    if (!isVoiceRecognitionSupported()) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Chrome."
      );
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    cancelListening();
    stopVoice();

    try {
      let recognition = null;
      recognition = startVoiceRecognition({
        language,
        onResult: (transcript) => {
          if (recognitionRef.current !== recognition) return;
          setListening(false);
          if (transcript?.trim()) {
            sendMessage(transcript);
          }
        },
        onError: (error) => {
          if (recognitionRef.current !== recognition) return;
          setListening(false);
          setVoiceError(
            typeof error === "string"
              ? error
              : "Voice recognition failed. Please try again."
          );
        },
        onEnd: () => {
          if (recognitionRef.current === recognition) {
            setListening(false);
          }
        },
      });

      recognitionRef.current = recognition;
      setListening(true);
    } catch (error) {
      setListening(false);
      setVoiceError("Could not start the microphone.");
    }
  };

  const handleListen = (text) => {
    stopVoice();
    // Read each reply in its own language, whatever is selected now.
    speakFemale(text, hasTamil(text) ? "ta" : "en", setVoiceError);
  };

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch (error) {
      setVoiceError("Unable to copy. Please try again.");
    }
  };

  const clearConversation = () => {
    requestIdRef.current += 1;
    thinkingRef.current = false;
    setThinking(false);
    cancelListening();
    stopVoice();
    setMessages([]);
    messagesRef.current = [];
    setVoiceError("");
    setCopiedId(null);
  };

  const closeAssistant = () => {
    isOpenRef.current = false;
    cancelListening();
    stopVoice();
    setIsOpen(false);
  };

  const suggestions = [
    {
      icon: "✦",
      title: "Improve my English",
      prompt: "Help me improve my English communication skills.",
    },
    {
      icon: "Aa",
      title: "Correct my writing",
      prompt: "Help me correct my English grammar and writing.",
    },
    {
      icon: "✉",
      title: "Write a professional email",
      prompt: "Help me write a professional business email.",
    },
    {
      icon: "அ",
      title: "Explain in Tamil",
      prompt: "ஒரு தலைப்பை எனக்கு எளிய தமிழில் விளக்குங்கள்.",
      language: "ta",
    },
  ];

  if (!enabled) return null;

  return (
    <div className="mk-ai-root">
      {!isOpen && (
        <button
          className="mk-ai-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open Manj"
        >
          <span className="mk-launcher-mark">M</span>
          <span className="mk-launcher-text">Ask Manj</span>
          <span className="mk-launcher-spark">{"\u2734\uFE0E"}</span>
        </button>
      )}

      {isOpen && (
        <section className="mk-ai-panel">
          <header className="mk-ai-header">
            <div className="mk-ai-brand">
              <div className="mk-ai-logo">M</div>
              <div className="mk-ai-brand-copy">
                <h3>Manj</h3>
                <div className="mk-ai-status">
                  <span className="mk-status-dot" />
                  Your intelligent workspace
                </div>
              </div>
            </div>

            <div className="mk-ai-header-actions">
              <button
                className="mk-header-icon"
                onClick={clearConversation}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                ↻
              </button>
              <button
                className="mk-header-icon"
                onClick={closeAssistant}
                title="Close assistant"
                aria-label="Close assistant"
              >
                ×
              </button>
            </div>
          </header>

          <div className="mk-ai-context">
            <span className="mk-context-label">WORKSPACE</span>
            <span className="mk-context-name">{productName}</span>

            <select
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value);
                setVoiceError("");
              }}
              aria-label="Select language"
              className="mk-language-select"
            >
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </div>

          <main className="mk-ai-messages">
            {messages.length === 0 ? (
              <div className="mk-ai-welcome">
                <div className="mk-welcome-emblem">
                  <span>M</span>
                  <i>✦</i>
                </div>

                <div className="mk-welcome-eyebrow">
                  INTELLIGENCE, REDEFINED
                </div>

                <h2>
                  How can I help
                  <br />
                  <span>you today?</span>
                </h2>

                <p>
                  Ask anything. Let's make your work simpler,
                  smarter and more productive.
                </p>

                <div className="mk-suggestion-heading">
                  TRY ASKING
                </div>

                <div className="mk-suggestions">
                  {suggestions.map((item) => (
                    <button
                      key={item.title}
                      className="mk-suggestion"
                      onClick={() => {
                        if (item.language) setLanguage(item.language);
                        sendMessage(item.prompt, item.language);
                      }}
                      disabled={thinking}
                    >
                      <span className="mk-suggestion-icon">
                        {item.icon}
                      </span>
                      <span>{item.title}</span>
                      <span className="mk-suggestion-arrow">↗</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mk-message-list">
                {messages.map((item) => (
                  <div
                    key={item.id}
                    className={`mk-message-row ${
                      item.role === "user" ? "is-user" : "is-assistant"
                    }`}
                  >
                    {item.role === "assistant" && (
                      <div className="mk-message-avatar">M</div>
                    )}

                    <div className="mk-message-content">
                      <div className="mk-message-meta">
                        {item.role === "assistant"
                          ? "MANJ"
                          : "YOU"}
                        <span>
                          {item.time.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="mk-message-bubble">
                        {item.content}
                      </div>

                      {item.role === "assistant" && (
                        <div className="mk-message-tools">
                          <button
                            onClick={() => handleCopy(item)}
                            title="Copy response"
                          >
                            {copiedId === item.id ? "✓ Copied" : "▢ Copy"}
                          </button>
                          <button
                            onClick={() => handleListen(item.content)}
                            title="Listen to response"
                          >
                            ♫ Listen
                          </button>
                        </div>
                      )}
                    </div>

                    {item.role === "user" && (
                      <div className="mk-user-avatar">Y</div>
                    )}
                  </div>
                ))}

                {thinking && (
                  <div className="mk-message-row is-assistant">
                    <div className="mk-message-avatar">M</div>
                    <div className="mk-message-content">
                      <div className="mk-message-meta">
                        MANJ
                      </div>
                      <div className="mk-typing-bubble">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </main>

          {voiceError && (
            <div className="mk-ai-error">
              <span>!</span>
              {voiceError}
              <button onClick={() => setVoiceError("")}>×</button>
            </div>
          )}

          {listening && (
            <div className="mk-listening-indicator">
              <span className="mk-listening-pulse" />
              Listening... Speak now
              <button
                onClick={() => recognitionRef.current?.stop()}
              >
                Stop
              </button>
            </div>
          )}

          <footer className="mk-ai-footer">
            <div className="mk-composer-topline">
              <span>YOUR AI ASSISTANT</span>
              <button
                className={`mk-voice-toggle ${
                  voiceEnabled ? "active" : ""
                }`}
                onClick={() => {
                  if (voiceEnabled) stopVoice();
                  voiceEnabledRef.current = !voiceEnabled;
                  setVoiceEnabled(!voiceEnabled);
                }}
                title="Toggle voice responses"
              >
                <span>{voiceEnabled ? "♫" : "◌"}</span>
                Voice {voiceEnabled ? "On" : "Off"}
              </button>
            </div>

            <form className="mk-ai-composer" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Message Manj..."
                rows={1}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    handleSubmit(event);
                  }
                }}
                disabled={thinking}
              />

              <div className="mk-composer-actions">
                <div className="mk-composer-buttons">
                  <button
                    type="button"
                    className={`mk-mic-button ${
                      listening ? "listening" : ""
                    }`}
                    onClick={handleVoiceInput}
                    title="Speak to Manj"
                    aria-label="Voice input"
                    disabled={thinking}
                  >
                    {listening ? "■" : "🎙"}
                  </button>

                  <button
                    type="submit"
                    className="mk-send-button"
                    disabled={!message.trim() || thinking}
                    title="Send message"
                    aria-label="Send message"
                  >
                    ↑
                  </button>
                </div>
              </div>
            </form>

            <div className="mk-ai-disclaimer">
              Manj can make mistakes. Verify important information.
            </div>
          </footer>
        </section>
      )}
    </div>
  );
}