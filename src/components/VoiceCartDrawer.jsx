import React from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePharmacy } from "../utils/usePharmacy";
import { TactileButton, EmptyState } from "./ui/TactileUI";
import SubstituteAlertBanner from "./SubstituteAlertBanner";
import { cn } from "../utils/cn";

export default function VoiceCartDrawer() {
  const navigate = useNavigate();
  const {
    cart,
    total,
    totalItems,
    voiceCartOpen,
    setVoiceCartOpen,
    recentlyAddedIds,
    updateCartQty,
    removeMedicine,
    clearCart,
    generateBill,
    submittingBill,
  } = usePharmacy();

  return (
    <AnimatePresence>
      {voiceCartOpen && (
        <div className="no-print fixed inset-0 z-[60] flex justify-end">
          {/* Backdrop */}
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setVoiceCartOpen(false)}
            className="fixed inset-0 bg-stone-950/45 backdrop-blur-xs"
          />

          {/* Slide-over Live Voice Cart Panel */}
          <Motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative z-10 w-full max-w-md h-full bg-[var(--bg-surface)] border-l border-[var(--border-default)] shadow-[var(--shadow-elevated)] flex flex-col"
            aria-label="Live Voice Cart Drawer"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-subtle)]/55">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                  <ShoppingCart size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Live Voice Cart
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                      <Sparkles size={10} />
                      Updated
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {totalItems} {totalItems === 1 ? "unit" : "units"} • {cart.length}{" "}
                    {cart.length === 1 ? "SKU" : "SKUs"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setVoiceCartOpen(false)}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                aria-label="Close voice cart"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              <SubstituteAlertBanner />
              {cart.length === 0 ? (
                <EmptyState
                  icon={ShoppingCart}
                  title="Cart is empty"
                  description="Tap the terracotta voice dock and say 'Add 2 Dolo 650'."
                  className="py-16"
                />
              ) : (
                <AnimatePresence initial={false}>
                  {cart.map((item, idx) => {
                    const isFresh = recentlyAddedIds.includes(item._id);
                    return (
                      <Motion.div
                        key={item._id || item.name}
                        layout
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 20, scale: 0.96 }}
                        className={cn(
                          "p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors",
                          isFresh
                            ? "bg-[var(--accent-sage-soft)] border-[var(--accent-sage)]/45"
                            : "bg-[var(--bg-subtle)]/65 border-[var(--border-subtle)]"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {item.name}
                            </p>
                            {isFresh && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[var(--accent-sage)] text-white shrink-0">
                                New
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                            ₹{item.price.toFixed(2)} each • {item.stock} avail
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => updateCartQty(item._id, item.qty - 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus size={13} />
                          </Motion.button>
                          <span className="w-6 text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                            {item.qty}
                          </span>
                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => updateCartQty(item._id, item.qty + 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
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
                            onClick={() => removeMedicine(idx)}
                            className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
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

            {/* Footer */}
            <div className="p-5 border-t border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)]/45 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Subtotal ({totalItems} units)
                </span>
                <span className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
                  ₹{total.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <TactileButton
                  variant="primary"
                  size="lg"
                  loading={submittingBill}
                  disabled={cart.length === 0 || submittingBill}
                  onClick={generateBill}
                  icon={Receipt}
                  className="flex-1"
                >
                  {submittingBill ? "Generating..." : "Generate Bill"}
                </TactileButton>
                {cart.length > 0 && (
                  <TactileButton
                    variant="ghost"
                    size="lg"
                    icon={Trash2}
                    onClick={clearCart}
                    title="Clear cart"
                    aria-label="Clear cart"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setVoiceCartOpen(false);
                  navigate("/billing");
                }}
                className="w-full py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span>Open Full Point of Sale</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          </Motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
