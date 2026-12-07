import React, { useState, useRef, useEffect } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
  Sparkles,
  ShoppingCart,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import { usePharmacy } from "../utils/usePharmacy";
import { cn } from "../utils/cn";

const VOICE_COMMAND_EXAMPLES = [
  {
    phrase: '"Add 3 paracetamol 650 and 2 amx 250"',
    desc: "Multi-item & abbreviations",
    tag: "Multi",
  },
  {
    phrase: '"Add dolo"',
    desc: "Quick-add Dolo 650 to cart",
    tag: "Add",
  },
  {
    phrase: '"Remove Dolo 650"',
    desc: "Remove item from cart",
    tag: "Remove",
  },
  {
    phrase: '"Check stock of cetri"',
    desc: "Live inventory count",
    tag: "Stock",
  },
  {
    phrase: '"Search azithro 500"',
    desc: "Jump to medicine in catalog",
    tag: "Search",
  },
  {
    phrase: '"Clear cart" / "Generate bill"',
    desc: "Empty or complete sale",
    tag: "POS",
  },
];

const WAVE_BARS = [0.4, 0.85, 0.55, 1.0, 0.65, 0.9, 0.45];

export default function VoiceDock() {
  const {
    isListening,
    isSupported,
    interimText,
    voiceError,
    toggleListening,
    voiceFeedback,
    setVoiceFeedback,
    cart,
    totalItems,
    setVoiceCartOpen,
  } = usePharmacy();

  const [showHelp, setShowHelp] = useState(false);
  const helpRef = useRef(null);
  const location = useLocation();

  const isOnPos = location.pathname === "/billing" || location.pathname === "/pos";

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (helpRef.current && !helpRef.current.contains(e.target)) {
        setShowHelp(false);
      }
    };
    if (showHelp) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showHelp]);

  const feedbackStyles = {
    success: {
      icon: CheckCircle2,
      ring: "border-[var(--accent-sage)]/45 bg-[var(--bg-surface)]",
      iconColor: "text-[var(--accent-sage)]",
    },
    warning: {
      icon: AlertTriangle,
      ring: "border-amber-400/60 bg-[var(--bg-surface)]",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    error: {
      icon: AlertTriangle,
      ring: "border-rose-400/60 bg-[var(--bg-surface)]",
      iconColor: "text-rose-600 dark:text-rose-400",
    },
    info: {
      icon: Info,
      ring: "border-[var(--accent-primary)]/35 bg-[var(--bg-surface)]",
      iconColor: "text-[var(--accent-primary)]",
    },
  };

  const activeFeedbackStyle =
    feedbackStyles[voiceFeedback?.type] || feedbackStyles.info;
  const FeedbackIcon = activeFeedbackStyle.icon;

  return (
    <div
      ref={helpRef}
      className="no-print fixed left-1/2 -translate-x-1/2 bottom-[76px] md:bottom-5 z-50 flex flex-col items-center gap-2.5 w-max max-w-[calc(100vw-24px)] pointer-events-none"
    >
      {/* 1. Voice Commands Help Popover */}
      <AnimatePresence>
        {showHelp && (
          <Motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="pointer-events-auto w-[350px] max-w-[calc(100vw-24px)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] p-4"
          >
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#FDF0EC] dark:bg-[#F0643B]/20 text-[var(--accent-dock)] flex items-center justify-center">
                  <Sparkles size={14} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    Voice Commands (en-IN)
                  </h4>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Supports multi-item &amp; pharmacy shorthand
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                aria-label="Close voice help"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
              {VOICE_COMMAND_EXAMPLES.map((cmd) => (
                <div
                  key={cmd.phrase}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {cmd.phrase}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {cmd.desc}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-surface)] text-[var(--accent-dock)] border border-[var(--border-default)]">
                    {cmd.tag}
                  </span>
                </div>
              ))}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* 2. Live Transcript / Confirmation Pill above the dock */}
      <AnimatePresence mode="wait">
        {voiceError ? (
          <Motion.div
            key="voice-error"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-rose-50 dark:bg-rose-950/90 border border-rose-300 dark:border-rose-800/60 shadow-xl text-xs text-rose-800 dark:text-rose-200 max-w-full"
          >
            <AlertTriangle size={14} className="shrink-0 text-rose-500" />
            <span className="truncate font-medium">{voiceError}</span>
          </Motion.div>
        ) : isListening && interimText ? (
          <Motion.div
            key="interim"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--accent-dock)]/50 shadow-xl text-xs max-w-full"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--accent-dock)] animate-pulse shrink-0" />
            <span className="text-[var(--text-muted)] shrink-0">Hearing:</span>
            <span className="font-semibold text-[var(--text-primary)] truncate">
              &ldquo;{interimText}&rdquo;
            </span>
          </Motion.div>
        ) : voiceFeedback ? (
          <Motion.div
            key={voiceFeedback.timestamp}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className={cn(
              "pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full border shadow-xl text-xs max-w-full",
              activeFeedbackStyle.ring
            )}
          >
            <FeedbackIcon size={15} className={cn("shrink-0", activeFeedbackStyle.iconColor)} />
            <span className="font-semibold text-[var(--text-primary)] truncate">
              {voiceFeedback.text}
            </span>
            {cart.length > 0 && !isOnPos && (
              <button
                type="button"
                onClick={() => setVoiceCartOpen(true)}
                className="ml-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] text-[10px] font-bold hover:opacity-90 transition-opacity shrink-0 cursor-pointer tabular-nums"
              >
                Cart ({totalItems})
              </button>
            )}
            <button
              type="button"
              onClick={() => setVoiceFeedback(null)}
              className="p-0.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
              aria-label="Dismiss voice notification"
            >
              <X size={12} />
            </button>
          </Motion.div>
        ) : null}
      </AnimatePresence>

      {/* 3. High-Contrast Burnt Terracotta / Vermilion Floating Voice Dock */}
      <Motion.div
        layout
        className={cn(
          "pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-2.5 py-2 rounded-full text-white shadow-2xl dock-elevated ring-2 ring-[#FFFDF9]/90 dark:ring-[#1C1A18]/90 border border-white/20 transition-colors duration-200",
          isListening
            ? "bg-[#B83B1B] dark:bg-[#E04D24]"
            : "bg-[var(--accent-dock)] hover:bg-[var(--accent-dock-hover)]"
        )}
      >
        {/* Prominent Crisp White Mic Button with Pulsing Ring */}
        <div className="relative shrink-0">
          {isListening && (
            <>
              <Motion.span
                animate={{ scale: [1, 1.45, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full bg-white pointer-events-none"
              />
              <Motion.span
                animate={{ scale: [1, 1.75, 1], opacity: [0.3, 0, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.35 }}
                className="absolute inset-0 rounded-full bg-white pointer-events-none"
              />
            </>
          )}
          <Motion.button
            type="button"
            onClick={toggleListening}
            whileTap={{ scale: 0.92 }}
            aria-label={isListening ? "Stop voice listening" : "Start voice listening"}
            title={
              !isSupported
                ? "Voice recognition requires Chrome or Edge"
                : isListening
                ? "Tap to stop listening"
                : "Tap to speak a command"
            }
            className="relative z-10 w-11 h-11 rounded-full flex items-center justify-center bg-[#FFFDF9] text-[var(--accent-dock)] shadow-md hover:scale-[1.03] transition-transform cursor-pointer"
          >
            {isListening ? <MicOff size={19} /> : <Mic size={19} />}
          </Motion.button>
        </div>

        {/* Center Prompt or Live Audio Waveform */}
        {isListening ? (
          <div className="flex items-center gap-3 pr-1 min-w-0">
            <div className="flex items-center gap-1 h-6 px-1" aria-hidden="true">
              {WAVE_BARS.map((heightFactor, i) => (
                <Motion.span
                  key={i}
                  animate={{
                    scaleY: [0.3, heightFactor, 0.25, heightFactor * 0.85, 0.3],
                  }}
                  transition={{
                    duration: 0.9 + (i % 3) * 0.15,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.08,
                  }}
                  className="w-1 h-5 rounded-full bg-white origin-center"
                />
              ))}
            </div>
            <div className="flex flex-col min-w-0 max-w-[160px] sm:max-w-[220px]">
              <span className="text-xs font-bold text-white leading-tight">
                Listening...
              </span>
              <span className="text-[11px] text-white/85 truncate">
                {interimText || "Speak medicine or command"}
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={toggleListening}
            className="text-left pr-1 min-w-0 cursor-pointer group"
          >
            <p className="text-xs font-bold text-white truncate max-w-[180px] sm:max-w-xs">
              Tap &amp; say &lsquo;Add Dolo 650&rsquo;...
            </p>
            <p className="text-[10px] text-white/85 hidden sm:block">
              Voice AI • Multi-item &amp; shorthand supported
            </p>
          </button>
        )}

        {/* Quick Cart Pill when items in cart & not on POS */}
        {cart.length > 0 && !isOnPos && (
          <Motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setVoiceCartOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white text-[#153B2E] text-xs font-extrabold hover:bg-white/90 transition-colors cursor-pointer shrink-0 tabular-nums shadow-xs"
            title="Open Live Voice Cart"
          >
            <ShoppingCart size={13} />
            <span>{totalItems}</span>
          </Motion.button>
        )}

        {/* Help '?' Popover Toggle */}
        <Motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowHelp((prev) => !prev)}
          aria-label="Show voice commands"
          title="Voice command examples"
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border",
            showHelp
              ? "bg-white text-[var(--accent-dock)] border-transparent"
              : "bg-white/18 text-white hover:bg-white/28 border-white/25"
          )}
        >
          <HelpCircle size={16} />
        </Motion.button>
      </Motion.div>
    </div>
  );
}
