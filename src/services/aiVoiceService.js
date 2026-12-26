const API_URL =
  process.env.REACT_APP_AI_API_URL || "http://localhost:5000";

// The page uses "en" / "ta". Chrome needs "en-IN" / "ta-IN".
const isTamil = (language) => String(language || "").toLowerCase().startsWith("ta");
const speechLanguage = (language) => (isTamil(language) ? "ta-IN" : "en-IN");

/* ---------- MICROPHONE ---------- */

const getSpeechRecognition = () =>
  window.SpeechRecognition || window.webkitSpeechRecognition || null;

export const isVoiceRecognitionSupported = () => Boolean(getSpeechRecognition());
export const isSpeechSupported = isVoiceRecognitionSupported;

const MIC_ERRORS = {
  "not-allowed": "Microphone permission denied. Allow microphone access.",
  "audio-capture": "Microphone not found. Check your microphone.",
  "no-speech": "No speech detected. Please speak clearly and try again.",
  network: "Speech recognition network error. Check your internet.",
  "service-not-allowed": "Speech recognition service unavailable.",
  "language-not-supported": "This language is not supported for voice input.",
};

// Measures the sound from the microphone, to tell "nobody spoke" from "the mic is muted".
const watchMicrophone = () => {
  const mic = { name: "", loudest: null, stop: () => {} };
  let stopped = false;
  mic.stop = () => {
    stopped = true;
  };

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const close = () => {
      stream.getTracks().forEach((track) => track.stop());
      context.close().catch(() => {});
    };
    if (stopped) {
      close();
      return;
    }

    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    mic.name = stream.getAudioTracks()[0]?.label || "";

    const timer = setInterval(() => {
      if (context.state !== "running") return;
      analyser.getFloatTimeDomainData(samples);
      const level = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
      mic.loudest = Math.max(mic.loudest || 0, level);
    }, 40);

    mic.stop = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      close();
    };
  };

  // Voice input still works when the sound level cannot be measured.
  if (navigator.mediaDevices?.getUserMedia) start().catch(() => {});
  return mic;
};

let recognition = null;

export const startVoiceRecognition = ({
  onStart,
  onInterim,
  onResult,
  onError,
  onEnd,
  language = "en",
} = {}) => {
  const SpeechRecognition = getSpeechRecognition();

  if (!SpeechRecognition) {
    onError?.("Speech recognition is not supported. Use Google Chrome.");
    return null;
  }

  recognition?.abort();

  const current = new SpeechRecognition();
  recognition = current;
  let mic = null;

  current.lang = speechLanguage(language);
  current.continuous = false;
  current.interimResults = true;
  current.maxAlternatives = 1;

  current.onstart = () => {
    mic = watchMicrophone();
    onStart?.();
  };

  current.onresult = (event) => {
    let interim = "";
    let finalText = "";

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const { transcript } = event.results[i][0];
      if (event.results[i].isFinal) finalText += transcript;
      else interim += transcript;
    }

    if (interim) onInterim?.(interim);
    if (finalText.trim()) onResult?.(finalText.trim());
  };

  current.onerror = (event) => {
    if (event.error === "aborted") return;
    console.error("Microphone error:", event.error);

    if (event.error === "no-speech" && mic && mic.loudest !== null && mic.loudest < 0.004) {
      const name = mic.name ? ` "${mic.name}"` : "";
      onError?.(`No sound is coming from the microphone${name}. Unmute it, or choose another microphone in Chrome.`);
      return;
    }

    onError?.(MIC_ERRORS[event.error] || `Voice error: ${event.error}`);
  };

  current.onend = () => {
    mic?.stop();
    // An older recording must not switch off the new one.
    if (recognition !== current) return;
    recognition = null;
    onEnd?.();
  };

  try {
    current.start();
  } catch (error) {
    recognition = null;
    onError?.("Unable to start microphone. Please try again.");
    return null;
  }

  // The Stop button needs this.
  return current;
};

export const stopVoiceRecognition = () => {
  recognition?.stop();
};

/* ---------- VOICE ---------- */

const findVoice = (language) => {
  const wanted = speechLanguage(language).toLowerCase();
  const code = wanted.slice(0, 2);
  const clean = (voice) => voice.lang.toLowerCase().replace("_", "-");
  const voices = window.speechSynthesis.getVoices().filter((voice) => clean(voice).startsWith(code));
  const local = voices.filter((voice) => clean(voice) === wanted);
  const natural = /natural|google|neerja|pallavi|heera|zira/i;

  return (
    local.find((voice) => natural.test(voice.name)) ||
    local[0] ||
    voices.find((voice) => natural.test(voice.name)) ||
    voices[0] ||
    null
  );
};

// Load the list of voices early. Chrome fills it a moment later.
window.speechSynthesis?.getVoices();

export const speakText = (text, language = "en") => {
  if (!window.speechSynthesis || !text) return;

  window.speechSynthesis.cancel();

  // Tamil letters need a Tamil voice, also when the panel is set to English.
  const spoken = /[\u0B80-\u0BFF]/.test(text) ? "ta" : language;
  const utterance = new SpeechSynthesisUtterance(text.replace(/[*#`_]+/g, ""));
  const voice = findVoice(spoken);

  utterance.lang = speechLanguage(spoken);
  if (voice) utterance.voice = voice;
  utterance.rate = 1;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
};

export const stopSpeaking = () => {
  window.speechSynthesis?.cancel();
};

/* ---------- AI SERVER ---------- */

// Works with sendMessageToAI("text") and sendMessageToAI({ message, language, history }).
export const sendMessageToAI = async (input) => {
  const { message, language = "en", history = [] } =
    typeof input === "string" ? { message: input } : input || {};

  if (!message?.trim()) throw new Error("Please enter a message.");

  let response;
  try {
    response = await fetch(`${API_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: message.trim(),
        language: isTamil(language) ? "ta" : "en",
        history: history.slice(-20), // the server accepts 20 at most
      }),
    });
  } catch (error) {
    throw new Error("AI server is not running. Start the server and try again.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Server error: ${response.status}`);
  }

  const reply = data.message || data.reply || data.response || data.data?.message;
  if (!reply) throw new Error("AI response is empty.");

  return reply;
};