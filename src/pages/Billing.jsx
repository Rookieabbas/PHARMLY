import { useState, useMemo, useRef } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  ShoppingCart,
  Sparkles,
  Mic,
  MicOff,
  Package,
  ArrowDown,
  X,
  QrCode,
} from "lucide-react";
import { api } from "../utils/api";
import { usePharmacy } from "../utils/usePharmacy";
import SubstituteAlertBanner from "../components/SubstituteAlertBanner";
import {
  TactileButton,
  TactileCard,
  StatusPill,
  EmptyState,
} from "../components/ui/TactileUI";
import { cn } from "../utils/cn";
import toast from "react-hot-toast";

function Billing() {
  const {
    cart,
    total,
    totalItems,
    allMedicines,
    medicinesLoading,
    addMedicineDirect,
    updateCartQty,
    removeMedicine,
    clearCart,
    generateBill,
    submittingBill,
    suggestions,
    setSuggestions,
    recentlyAddedIds,
    setRxScannerOpen,
    isListening,
    toggleListening,
  } = usePharmacy();

  const [query, setQuery] = useState("");
  const [searchingRemote, setSearchingRemote] = useState(false);
  const inputRef = useRef(null);
  const cartPanelRef = useRef(null);

  const filteredMedicines = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      return [...allMedicines]
        .sort((a, b) => (Number(b.quantity) || 0) - (Number(a.quantity) || 0))
        .slice(0, 18);
    }
    return allMedicines
      .filter(
        (m) =>
          (m.name && m.name.toLowerCase().includes(clean)) ||
          (m.code && m.code.toLowerCase().includes(clean)) ||
          (m.genericName && m.genericName.toLowerCase().includes(clean)) ||
          (m.salt && m.salt.toLowerCase().includes(clean)) ||
          (m.brand && m.brand.toLowerCase().includes(clean))
      )
      .slice(0, 24);
  }, [allMedicines, query]);

  const handleManualAdd = async () => {
    if (!query.trim()) return;
    try {
      setSearchingRemote(true);
      const data = await api.get(`/search?name=${encodeURIComponent(query.trim())}`);
      if (!data || data.length === 0) {
        toast.error("Medicine not found in inventory.");
        return;
      }
      const added = addMedicineDirect(data[0], 1);
      if (added) {
        setQuery("");
        setSuggestions([]);
      }
      if (inputRef.current) inputRef.current.focus();
    } catch (err) {
      console.error("Error searching medicine:", err);
      toast.error("Error searching medicine");
    } finally {
      setSearchingRemote(false);
    }
  };

  const getMedStatus = (med) => {
    const today = new Date();
    const expiry = med.expiryDate ? new Date(med.expiryDate) : null;
    if (expiry && expiry < today) {
      return { label: "Expired", variant: "rose", disabled: true };
    }
    const qty = Number(med.quantity) || 0;
    if (qty <= 0) {
      return { label: "Out of stock", variant: "rose", disabled: false, outOfStock: true };
    }
    if (qty < 10) {
      return { label: `Low (${qty})`, variant: "amber", disabled: false };
    }
    return { label: `${qty} in stock`, variant: "sage", disabled: false };
  };

  const scrollToCart = () => {
    cartPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Point of Sale
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Search, tap quick-add cards, or speak multi-item commands to build the receipt.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <TactileButton
            variant="secondary"
            size="md"
            icon={QrCode}
            onClick={() => setRxScannerOpen(true)}
          >
            Scan Rx QR
          </TactileButton>
          <TactileButton
            variant={isListening ? "dock" : "secondary"}
            size="md"
            icon={isListening ? MicOff : Mic}
            onClick={toggleListening}
          >
            {isListening ? "Listening..." : "Voice Add"}
          </TactileButton>
        </div>
      </div>

      {/* Mobile Sticky "View Cart" Summary Bar */}
      {cart.length > 0 && (
        <div className="lg:hidden sticky top-[68px] z-10">
          <Motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={scrollToCart}
            className="w-full px-4 py-3 rounded-2xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] shadow-lg flex items-center justify-between text-xs font-bold cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart size={16} />
              <span className="tabular-nums">
                View Cart ({totalItems} {totalItems === 1 ? "item" : "items"})
              </span>
            </span>
            <span className="flex items-center gap-1.5 tabular-nums text-sm">
              <span>₹{total.toFixed(2)}</span>
              <ArrowDown size={14} />
            </span>
          </Motion.button>
        </div>
      )}

      {/* Two-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-4">
          <TactileCard className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search by medicine name or SKU (e.g. Dolo 650, PCM500)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleManualAdd();
                    }
                  }}
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]/70 focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all min-h-[44px]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <TactileButton
                variant="primary"
                size="md"
                loading={searchingRemote}
                icon={Plus}
                onClick={handleManualAdd}
                className="min-h-[44px] shrink-0"
              >
                <span className="hidden sm:inline">Quick Add</span>
              </TactileButton>
            </div>

            {/* Voice Match Suggestions */}
            {suggestions.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <p className="text-[11px] font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                  <Sparkles size={12} className="text-[var(--accent-dock)]" />
                  Closest Inventory Matches
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((sug) => (
                    <Motion.button
                      key={sug._id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        addMedicineDirect(sug, 1);
                        setSuggestions([]);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer tabular-nums"
                    >
                      + {sug.name} (₹{Number(sug.price).toFixed(2)})
                    </Motion.button>
                  ))}
                </div>
              </div>
            )}
          </TactileCard>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {query.trim() ? "Matching Medicines" : "Quick-Add Catalog"}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {filteredMedicines.length} shown
              </span>
            </div>

            {medicinesLoading && allMedicines.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredMedicines.length === 0 ? (
              <TactileCard>
                <EmptyState
                  icon={Package}
                  title="No matching medicines"
                  description="Try a different keyword or SKU code, or speak the medicine name."
                  className="py-10"
                />
              </TactileCard>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredMedicines.map((med) => {
                  const status = getMedStatus(med);
                  const inCart = cart.find((c) => c._id === med._id);
                  return (
                    <Motion.button
                      key={med._id}
                      type="button"
                      whileTap={status.disabled ? undefined : { scale: 0.98 }}
                      whileHover={status.disabled ? undefined : { y: -1 }}
                      disabled={status.disabled}
                      onClick={() => addMedicineDirect(med, 1)}
                      className={cn(
                        "p-3.5 rounded-2xl bg-[var(--bg-surface)] border text-left transition-all flex flex-col justify-between gap-2.5 shadow-[var(--shadow-card)]",
                        status.disabled
                          ? "opacity-55 cursor-not-allowed border-[var(--border-default)]"
                          : inCart
                          ? "border-[var(--accent-primary)]/60 ring-1 ring-[var(--accent-primary)]/20 cursor-pointer"
                          : "border-[var(--border-default)] hover:border-[var(--accent-primary)]/45 cursor-pointer"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {med.name}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                            {med.code || "NO-SKU"}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums shrink-0">
                          ₹{Number(med.price).toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between w-full pt-1">
                        <StatusPill variant={status.variant}>{status.label}</StatusPill>
                        <span className="text-[11px] font-semibold text-[var(--accent-primary)] flex items-center gap-1 tabular-nums">
                          {status.outOfStock ? (
                            <span className="text-amber-700 dark:text-amber-400">Find substitute</span>
                          ) : inCart ? (
                            <>In cart: {inCart.qty}</>
                          ) : (
                            <>
                              <Plus size={12} /> Add
                            </>
                          )}
                        </span>
                      </div>
                    </Motion.button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Cart & Billing Panel */}
        <div ref={cartPanelRef} id="pos-cart-panel" className="lg:col-span-5 lg:sticky lg:top-24">
          <TactileCard className="overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                  <Receipt size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Current Receipt
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {totalItems} {totalItems === 1 ? "unit" : "units"} • {cart.length}{" "}
                    {cart.length === 1 ? "SKU" : "SKUs"}
                  </p>
                </div>
              </div>

              {cart.length > 0 && (
                <TactileButton
                  size="xs"
                  variant="ghost"
                  icon={Trash2}
                  onClick={clearCart}
                >
                  Clear
                </TactileButton>
              )}
            </div>

            <div className="p-4 max-h-[420px] overflow-y-auto space-y-2.5">
              <SubstituteAlertBanner />
              {cart.length === 0 ? (
                <EmptyState
                  icon={ShoppingCart}
                  title="Your counter cart is empty"
                  description="Tap any medicine card or say 'Add 3 paracetamol 650 and 2 amx 250'."
                  className="py-10"
                />
              ) : (
                <AnimatePresence initial={false}>
                  {cart.map((item, index) => {
                    const isFresh = recentlyAddedIds.includes(item._id);
                    return (
                      <Motion.div
                        key={item._id || item.name}
                        layout
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -16, scale: 0.96 }}
                        transition={{ duration: 0.18 }}
                        className={cn(
                          "p-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors",
                          isFresh
                            ? "bg-[var(--accent-sage-soft)] border-[var(--accent-sage)]/45"
                            : "bg-[var(--bg-subtle)]/70 border-[var(--border-subtle)]"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                            ₹{item.price.toFixed(2)} each • {item.stock} avail
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => updateCartQty(item._id, item.qty - 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus size={13} />
                          </Motion.button>

                          <span className="w-7 text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                            {item.qty}
                          </span>

                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => updateCartQty(item._id, item.qty + 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus size={13} />
                          </Motion.button>
                        </div>

                        <div className="text-right shrink-0 min-w-[60px]">
                          <p className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                            ₹{(item.qty * item.price).toFixed(2)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeMedicine(index)}
                            className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline mt-0.5 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </Motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>

            <div className="p-5 border-t border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)]/40 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Itemized Subtotal</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    ₹{total.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-subtle)]">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    Grand Total
                  </span>
                  <span className="text-2xl font-extrabold tracking-tight text-[var(--accent-primary)] tabular-nums">
                    ₹{total.toFixed(2)}
                  </span>
                </div>
              </div>

              <TactileButton
                variant="primary"
                size="lg"
                loading={submittingBill}
                disabled={cart.length === 0 || submittingBill}
                onClick={generateBill}
                icon={Receipt}
                className="w-full"
              >
                {submittingBill ? "Completing Sale..." : "Generate Bill"}
              </TactileButton>
            </div>
          </TactileCard>
        </div>
      </div>
    </div>
  );
}

export default Billing;
