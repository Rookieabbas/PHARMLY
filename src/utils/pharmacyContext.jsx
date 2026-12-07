import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import confetti from "canvas-confetti";
import toast from "react-hot-toast";
import { Package, Plus } from "lucide-react";
import { api } from "./api";
import { getMedicines, invalidateMedicineCache } from "./medicineCache";
import { useVoiceRecognition } from "./useVoiceRecognition";
import { parseVoiceCommands } from "./voiceParser";
import { parseRxQrPayload } from "./rxQrParser";
import { findSubstituteMedicines } from "./substituteFinder";
import { PharmacyContext } from "./usePharmacy";

const SALES_STORAGE_KEY = "pharmly_session_sales";

function loadSessionSales() {
  try {
    const raw = sessionStorage.getItem(SALES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function PharmacyProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState([]);
  const cartRef = useRef(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const [allMedicines, setAllMedicines] = useState([]);
  const allMedicinesRef = useRef(allMedicines);
  useEffect(() => {
    allMedicinesRef.current = allMedicines;
  }, [allMedicines]);

  const [medicinesLoading, setMedicinesLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [submittingBill, setSubmittingBill] = useState(false);
  const [lastCompletedBill, setLastCompletedBill] = useState(null);
  const [voiceFeedback, setVoiceFeedback] = useState(null);
  const [sessionSales, setSessionSales] = useState(loadSessionSales);

  // Live Voice Cart Drawer, Rx QR Scanner Modal & Out-of-Stock Substitute Alerts
  const [voiceCartOpen, setVoiceCartOpen] = useState(false);
  const [rxScannerOpen, setRxScannerOpen] = useState(false);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState([]);
  const [stockAlerts, setStockAlerts] = useState([]);

  const feedbackTimerRef = useRef(null);
  const highlightTimerRef = useRef(null);

  const isOnPos = location.pathname === "/billing" || location.pathname === "/pos";

  const pushVoiceFeedback = useCallback((feedback) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setVoiceFeedback({ ...feedback, timestamp: Date.now() });
    feedbackTimerRef.current = setTimeout(() => {
      setVoiceFeedback(null);
    }, 6000);
  }, []);

  const markRecentlyAdded = useCallback((ids) => {
    if (!ids || ids.length === 0) return;
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setRecentlyAddedIds(ids);
    highlightTimerRef.current = setTimeout(() => {
      setRecentlyAddedIds([]);
    }, 4500);
  }, []);

  const refreshMedicines = useCallback(async (force = false) => {
    try {
      setMedicinesLoading(true);
      if (force) invalidateMedicineCache();
      const meds = await getMedicines(force);
      if (Array.isArray(meds)) {
        setAllMedicines(meds);
        allMedicinesRef.current = meds;
      }
      return meds || [];
    } catch {
      return [];
    } finally {
      setMedicinesLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMedicines(false);
  }, [refreshMedicines]);

  const dismissStockAlert = useCallback((alertId) => {
    setStockAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  const recordStockShortage = useCallback(
    (med, requestedQty, reason) => {
      const substitutes = findSubstituteMedicines(med, allMedicinesRef.current, 3);
      const alertObj = {
        id: `${med._id || med.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        medicine: med,
        requestedQty,
        availableQty: Number(med.quantity) || 0,
        reason,
        substitutes,
      };
      setStockAlerts((prev) => {
        const withoutSame = prev.filter((a) => a.medicine._id !== med._id);
        return [alertObj, ...withoutSame].slice(0, 4);
      });
      if (!isOnPos) {
        setVoiceCartOpen(true);
      }
    },
    [isOnPos]
  );

  const addMedicineDirect = useCallback(
    (med, qty = 1, options = {}) => {
      const { silentToast = false } = options;
      const today = new Date();
      const expiry = new Date(med.expiryDate);

      if (med.expiryDate && expiry < today) {
        toast.error(`${med.name} is expired and cannot be sold!`);
        return false;
      }

      if ((Number(med.quantity) || 0) <= 0) {
        toast.error(`${med.name} is out of stock!`);
        recordStockShortage(med, qty, "out_of_stock");
        return false;
      }

      const existingInCart = cartRef.current.find(
        (item) => item._id === med._id || item.name === med.name
      );
      const currentCartQty = existingInCart ? existingInCart.qty : 0;

      if (currentCartQty + qty > med.quantity) {
        toast.error(`Only ${med.quantity} ${med.name} available in stock`);
        recordStockShortage(med, qty, "insufficient_stock");
        return false;
      }

      if (med.quantity < 10) {
        toast(`Low stock alert: only ${med.quantity} ${med.name} left`, {
          icon: "⚠️",
          duration: 3500,
        });
      }

      const nextCart = existingInCart
        ? cartRef.current.map((item) =>
            item._id === med._id || item.name === med.name
              ? { ...item, qty: item.qty + qty }
              : item
          )
        : [
            ...cartRef.current,
            {
              _id: med._id,
              name: med.name,
              code: med.code,
              price: Number(med.price) || 0,
              qty: qty,
              stock: Number(med.quantity) || 0,
            },
          ];

      cartRef.current = nextCart;
      setCart(nextCart);

      if (!silentToast) {
        toast.success(`Added ${med.name} (×${qty})`);
      }
      return true;
    },
    [recordStockShortage]
  );

  const addSubstituteFromAlert = useCallback(
    (alertId, substituteMed, qty = 1) => {
      const ok = addMedicineDirect(substituteMed, qty);
      if (ok) {
        markRecentlyAdded([substituteMed._id]);
        dismissStockAlert(alertId);
      }
    },
    [addMedicineDirect, dismissStockAlert, markRecentlyAdded]
  );

  const updateCartQty = useCallback((itemId, nextQty) => {
    setCart((prevCart) => {
      const target = prevCart.find((i) => i._id === itemId);
      if (!target) return prevCart;
      if (nextQty <= 0) {
        return prevCart.filter((i) => i._id !== itemId);
      }
      if (nextQty > target.stock) {
        toast.error(`Only ${target.stock} ${target.name} available in stock`);
        return prevCart;
      }
      return prevCart.map((i) =>
        i._id === itemId ? { ...i, qty: nextQty } : i
      );
    });
  }, []);

  const removeMedicine = useCallback((indexOrId) => {
    setCart((prev) =>
      prev.filter((item, i) =>
        typeof indexOrId === "number" ? i !== indexOrId : item._id !== indexOrId
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    cartRef.current = [];
    setCart([]);
    setStockAlerts([]);
    toast.success("Cart cleared");
  }, []);

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  const generateBill = useCallback(async () => {
    const currentCart = cartRef.current;
    if (currentCart.length === 0) return null;

    const billTotal = currentCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const billItemCount = currentCart.reduce((sum, item) => sum + item.qty, 0);

    setSubmittingBill(true);
    const loadingToast = toast.loading("Processing transaction...");
    try {
      for (const item of currentCart) {
        await api.put(`/sell/${item._id}`, {
          quantity: item.qty,
        });
      }

      const invoiceRecord = {
        invoiceId: `INV-${Date.now().toString().slice(-6)}`,
        items: currentCart.map((i) => ({ ...i })),
        total: billTotal,
        totalItems: billItemCount,
        createdAt: new Date().toISOString(),
      };

      toast.success(`Bill Generated! Total: ₹${billTotal.toFixed(2)}`, {
        id: loadingToast,
        duration: 4500,
      });

      cartRef.current = [];
      setCart([]);
      setStockAlerts([]);
      setVoiceCartOpen(false);
      setLastCompletedBill(invoiceRecord);

      setSessionSales((prev) => {
        const updated = [invoiceRecord, ...prev].slice(0, 20);
        try {
          sessionStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage error
        }
        return updated;
      });

      try {
        confetti({
          particleCount: 65,
          spread: 60,
          origin: { y: 0.65 },
          colors: ["#153B2E", "#2D7A5E", "#D9542F", "#D97706"],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti errors
      }

      invalidateMedicineCache();
      refreshMedicines(true);

      return invoiceRecord;
    } catch (error) {
      console.error("Error generating bill:", error);
      toast.error(error?.message || "Failed to generate bill. Please try again.", {
        id: loadingToast,
      });
      return null;
    } finally {
      setSubmittingBill(false);
    }
  }, [refreshMedicines]);

  const showClosestMatchToast = useCallback(
    (queryText, closestMeds, qty = 1) => {
      toast.custom(
        (t) => (
          <div
            className={`max-w-sm w-full p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] space-y-2.5 text-xs ${
              t.visible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div>
              <p className="font-bold text-[var(--text-primary)]">
                Couldn&apos;t find &ldquo;{queryText}&rdquo;
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Tap a close match to add (×{qty}):
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {closestMeds.slice(0, 3).map((med) => (
                <button
                  key={med._id}
                  type="button"
                  onClick={() => {
                    const ok = addMedicineDirect(med, qty);
                    if (ok) {
                      markRecentlyAdded([med._id]);
                      if (!isOnPos) {
                        setVoiceCartOpen(true);
                      }
                    }
                    toast.dismiss(t.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold hover:opacity-90 transition-opacity cursor-pointer tabular-nums"
                >
                  <Plus size={12} />
                  <span>{med.name}</span>
                  <span className="opacity-75">₹{Number(med.price).toFixed(0)}</span>
                </button>
              ))}
            </div>
          </div>
        ),
        { duration: 6000 }
      );
    },
    [addMedicineDirect, isOnPos, markRecentlyAdded]
  );

  // Process scanned Rx QR payload and auto-populate POS cart
  const processRxQrText = useCallback(
    (rawText) => {
      const { meta, matchedEntries, unmatchedLabels } = parseRxQrPayload(
        rawText,
        allMedicinesRef.current
      );

      if (matchedEntries.length === 0 && unmatchedLabels.length === 0) {
        toast.error("QR code did not contain recognizable prescription items.");
        return { addedCount: 0, unmatchedCount: 0 };
      }

      const addedNames = [];
      const addedIds = [];

      for (const entry of matchedEntries) {
        const ok = addMedicineDirect(entry.medicine, entry.qty, {
          silentToast: true,
        });
        if (ok) {
          addedNames.push(`${entry.medicine.name} ×${entry.qty}`);
          addedIds.push(entry.medicine._id);
        }
      }

      if (addedNames.length > 0) {
        const prefix = meta?.rxId ? `Rx ${meta.rxId}: ` : "Rx Scanned: ";
        toast.success(`${prefix}Added ${addedNames.join(", ")}`, {
          duration: 4500,
        });
        markRecentlyAdded(addedIds);
        if (!isOnPos) {
          setVoiceCartOpen(true);
        }
      }

      if (unmatchedLabels.length > 0) {
        const firstUnmatched = unmatchedLabels[0];
        if (firstUnmatched.suggestions?.length > 0) {
          showClosestMatchToast(
            firstUnmatched.label,
            firstUnmatched.suggestions,
            firstUnmatched.qty
          );
        } else {
          toast.error(`Not found in catalog: ${unmatchedLabels.map((u) => u.label).join(", ")}`);
        }
      }

      return {
        addedCount: addedNames.length,
        unmatchedCount: unmatchedLabels.length,
      };
    },
    [addMedicineDirect, isOnPos, markRecentlyAdded, showClosestMatchToast]
  );

  const stopListeningRef = useRef(() => {});

  const handleFinalSpeech = useCallback(
    (speechText) => {
      if (!speechText || !speechText.trim()) return;

      const actions = parseVoiceCommands(speechText, allMedicines);
      if (actions.length === 0) return;

      const addedItemsSummary = [];
      const addedIds = [];
      let allSuggestions = [];

      for (const parsed of actions) {
        if (parsed.suggestions?.length) {
          allSuggestions = parsed.suggestions;
        }

        if (parsed.command === "clear") {
          clearCart();
          pushVoiceFeedback({
            type: "info",
            text: "Cleared cart",
            heard: speechText,
          });
          continue;
        }

        if (parsed.command === "bill") {
          if (cartRef.current.length > 0) {
            generateBill();
            pushVoiceFeedback({
              type: "success",
              text: "Generating bill...",
              heard: speechText,
            });
          } else {
            toast.error("Cart is empty");
            pushVoiceFeedback({
              type: "warning",
              text: "Cart is empty — add items first",
              heard: speechText,
            });
          }
          continue;
        }

        if (parsed.command === "stop") {
          stopListeningRef.current();
          toast("Microphone turned off", { icon: "🎙️" });
          pushVoiceFeedback({
            type: "info",
            text: "Stopped listening",
            heard: speechText,
          });
          continue;
        }

        if (parsed.medicine) {
          const med = parsed.medicine;

          if (parsed.command === "check_stock") {
            toast.custom(
              (t) => (
                <div
                  className={`p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] flex items-center gap-3 text-xs ${
                    t.visible ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Package size={18} />
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{med.name}</p>
                    <p className="text-[var(--text-muted)] mt-0.5 tabular-nums">
                      Stock:{" "}
                      <span
                        className={
                          med.quantity < 10
                            ? "text-amber-600 dark:text-amber-400 font-semibold"
                            : "text-[var(--accent-sage)] font-semibold"
                        }
                      >
                        {med.quantity} available
                      </span>{" "}
                      {med.code ? `• ${med.code}` : ""}
                    </p>
                  </div>
                </div>
              ),
              { duration: 5000 }
            );
            pushVoiceFeedback({
              type: "info",
              text: `${med.name}: ${med.quantity} in stock`,
              heard: speechText,
            });
            continue;
          }

          if (parsed.command === "remove") {
            const exists = cartRef.current.some(
              (item) => item._id === med._id || item.name === med.name
            );
            if (exists) {
              const filtered = cartRef.current.filter(
                (item) => item._id !== med._id && item.name !== med.name
              );
              cartRef.current = filtered;
              setCart(filtered);
              toast.success(`Removed ${med.name} from cart`);
              pushVoiceFeedback({
                type: "info",
                text: `Removed ${med.name} from cart`,
                heard: speechText,
              });
            } else {
              toast.error(`${med.name} is not in the cart`);
              pushVoiceFeedback({
                type: "warning",
                text: `${med.name} is not in cart`,
                heard: speechText,
              });
            }
            continue;
          }

          if (parsed.command === "search") {
            toast.success(`Found ${med.name} in inventory`);
            pushVoiceFeedback({
              type: "info",
              text: `Found ${med.name} (₹${Number(med.price).toFixed(2)})`,
              heard: speechText,
            });
            navigate(`/inventory?q=${encodeURIComponent(med.name)}`);
            continue;
          }

          const qty = parsed.quantity || 1;
          const added = addMedicineDirect(med, qty, {
            silentToast: actions.length > 1,
          });
          if (added) {
            addedItemsSummary.push(`${med.name} ×${qty}`);
            addedIds.push(med._id);
          } else {
            pushVoiceFeedback({
              type: "warning",
              text: `${med.name} unavailable — see alternatives`,
              heard: speechText,
            });
          }
        } else {
          if (parsed.suggestions && parsed.suggestions.length > 0) {
            showClosestMatchToast(
              parsed.query || parsed.rawText,
              parsed.suggestions,
              parsed.quantity || 1
            );
            pushVoiceFeedback({
              type: "warning",
              text: `Did you mean "${parsed.suggestions[0].name}"?`,
              heard: speechText,
            });
          } else {
            toast.error(`No medicine found matching "${parsed.query || parsed.rawText}"`);
            pushVoiceFeedback({
              type: "error",
              text: "No matching medicine found",
              heard: speechText,
            });
          }
        }
      }

      setSuggestions(allSuggestions);

      if (addedItemsSummary.length > 0) {
        if (actions.length > 1) {
          toast.success(`Added ${addedItemsSummary.join(", ")}`, { duration: 4000 });
        }
        pushVoiceFeedback({
          type: "success",
          text: `✓ Added ${addedItemsSummary.join(" + ")}`,
          heard: speechText,
        });
        markRecentlyAdded(addedIds);

        if (!isOnPos) {
          setVoiceCartOpen(true);
        }
      }
    },
    [
      allMedicines,
      clearCart,
      generateBill,
      addMedicineDirect,
      navigate,
      pushVoiceFeedback,
      markRecentlyAdded,
      isOnPos,
      showClosestMatchToast,
    ]
  );

  const handleAutoStop = useCallback(() => {
    pushVoiceFeedback({
      type: "info",
      text: "Stopped listening",
    });
  }, [pushVoiceFeedback]);

  const {
    isListening,
    isSupported,
    interimText,
    finalText,
    error: voiceError,
    startListening,
    stopListening,
    toggleListening,
  } = useVoiceRecognition({
    onFinalSpeech: handleFinalSpeech,
    onAutoStop: handleAutoStop,
    lang: "en-IN",
    debounceMs: 300,
    silenceTimeoutMs: 3500,
  });

  useEffect(() => {
    stopListeningRef.current = stopListening;
  }, [stopListening]);

  return (
    <PharmacyContext.Provider
      value={{
        cart,
        total,
        totalItems,
        allMedicines,
        medicinesLoading,
        refreshMedicines,
        addMedicineDirect,
        updateCartQty,
        removeMedicine,
        clearCart,
        generateBill,
        submittingBill,
        lastCompletedBill,
        setLastCompletedBill,
        sessionSales,
        suggestions,
        setSuggestions,
        voiceCartOpen,
        setVoiceCartOpen,
        rxScannerOpen,
        setRxScannerOpen,
        processRxQrText,
        recentlyAddedIds,
        stockAlerts,
        dismissStockAlert,
        addSubstituteFromAlert,
        // Voice state & controls
        isListening,
        isSupported,
        interimText,
        finalText,
        voiceError,
        startListening,
        stopListening,
        toggleListening,
        voiceFeedback,
        setVoiceFeedback,
      }}
    >
      {children}
    </PharmacyContext.Provider>
  );
}
