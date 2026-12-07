import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Custom React hook for robust, leak-free Web Speech API recognition.
 * Includes automatic stop after `silenceTimeoutMs` (default 3500ms) of silence.
 */
export function useVoiceRecognition({
  onFinalSpeech,
  onInterimSpeech,
  onAutoStop,
  lang = "en-IN",
  debounceMs = 300,
  silenceTimeoutMs = 3500,
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [finalText, setFinalText] = useState("");
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const onFinalSpeechRef = useRef(onFinalSpeech);
  const onInterimSpeechRef = useRef(onInterimSpeech);
  const onAutoStopRef = useRef(onAutoStop);

  useEffect(() => {
    onFinalSpeechRef.current = onFinalSpeech;
  }, [onFinalSpeech]);

  useEffect(() => {
    onInterimSpeechRef.current = onInterimSpeech;
  }, [onInterimSpeech]);

  useEffect(() => {
    onAutoStopRef.current = onAutoStop;
  }, [onAutoStop]);

  const isSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const cleanupSession = useCallback((rec) => {
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    rec.onstart = null;
    try {
      rec.abort();
    } catch {
      // Safe ignore
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (recognitionRef.current) {
      cleanupSession(recognitionRef.current);
      recognitionRef.current = null;
    }

    setIsListening(false);
    setInterimText("");
  }, [cleanupSession, clearSilenceTimer]);

  const resetSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    if (!silenceTimeoutMs || silenceTimeoutMs <= 0) return;

    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      const rec = recognitionRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onstart = null;
        try {
          rec.stop();
        } catch {
          try {
            rec.abort();
          } catch {
            // Safe ignore
          }
        }
        recognitionRef.current = null;
      }
      setIsListening(false);
      setInterimText("");
      if (onAutoStopRef.current) {
        onAutoStopRef.current();
      }
    }, silenceTimeoutMs);
  }, [clearSilenceTimer, silenceTimeoutMs]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setError("Speech recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    stopListening();
    setError(null);
    setInterimText("");
    setFinalText("");

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      resetSilenceTimer();
    };

    recognition.onresult = (event) => {
      // Reset 3.5s silence timer whenever any speech is detected
      resetSilenceTimer();

      let currentInterim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcriptChunk = result[0]?.transcript || "";

        if (result.isFinal) {
          const trimmed = transcriptChunk.trim();
          if (trimmed) {
            setFinalText(trimmed);
            setInterimText("");

            if (debounceTimerRef.current) {
              clearTimeout(debounceTimerRef.current);
            }
            debounceTimerRef.current = setTimeout(() => {
              if (onFinalSpeechRef.current) {
                onFinalSpeechRef.current(trimmed);
              }
            }, debounceMs);
          }
        } else {
          currentInterim += transcriptChunk;
        }
      }

      setInterimText(currentInterim);
      if (onInterimSpeechRef.current) {
        onInterimSpeechRef.current(currentInterim);
      }
    };

    recognition.onerror = (event) => {
      console.warn("SpeechRecognition error:", event.error);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        clearSilenceTimer();
        setError("Microphone permission was denied. Please allow microphone access in your browser settings.");
        setIsListening(false);
      } else if (event.error === "no-speech") {
        // Silence timer handles clean auto-stop after 3.5s
      } else if (event.error === "audio-capture") {
        clearSilenceTimer();
        setError("No microphone detected. Please check your audio input settings.");
        setIsListening(false);
      } else if (event.error === "network") {
        clearSilenceTimer();
        setError("Network error in speech recognition service. Please check your internet connection.");
        setIsListening(false);
      } else if (event.error === "aborted") {
        // Normal stop/abort
      } else {
        setError(`Voice recognition notice: ${event.error}`);
      }
    };

    recognition.onend = () => {
      clearSilenceTimer();
      setIsListening(false);
      setInterimText("");
    };

    try {
      recognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      clearSilenceTimer();
      setError("Failed to start microphone. Please try again.");
      setIsListening(false);
    }
  }, [isSupported, lang, debounceMs, stopListening, resetSilenceTimer, clearSilenceTimer]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isListening,
    isSupported,
    interimText,
    finalText,
    error,
    startListening,
    stopListening,
    toggleListening,
    reset: () => {
      setInterimText("");
      setFinalText("");
      setError(null);
    },
  };
}
