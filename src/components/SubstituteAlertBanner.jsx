import React from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Plus, X, ArrowRightLeft } from "lucide-react";
import { usePharmacy } from "../utils/usePharmacy";

export default function SubstituteAlertBanner() {
  const { stockAlerts, dismissStockAlert, addSubstituteFromAlert } = usePharmacy();

  if (!stockAlerts || stockAlerts.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <AnimatePresence initial={false}>
        {stockAlerts.map((alert) => (
          <Motion.div
            key={alert.id}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/50 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle
                  size={16}
                  className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-amber-950 dark:text-amber-100">
                    {alert.reason === "out_of_stock"
                      ? `${alert.medicine.name} is out of stock`
                      : `Only ${alert.availableQty} ${alert.medicine.name} available (requested ${alert.requestedQty})`}
                  </p>
                  {alert.substitutes && alert.substitutes.length > 0 ? (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5 flex items-center gap-1">
                      <ArrowRightLeft size={11} className="shrink-0" />
                      <span>Available in-stock alternatives:</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                      No direct in-stock substitute found in catalog.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissStockAlert(alert.id)}
                className="p-1 rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-200/50 dark:hover:bg-amber-800/40 shrink-0 cursor-pointer"
                aria-label="Dismiss stock alert"
              >
                <X size={14} />
              </button>
            </div>

            {alert.substitutes && alert.substitutes.length > 0 && (
              <div className="space-y-1.5">
                {alert.substitutes.map((sub) => {
                  const safeQty = Math.min(alert.requestedQty || 1, Number(sub.quantity) || 1);
                  return (
                    <div
                      key={sub._id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-amber-200/80 dark:border-amber-800/40"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {sub.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {sub.quantity} in stock • ₹{Number(sub.price).toFixed(2)}
                        </p>
                      </div>

                      <Motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => addSubstituteFromAlert(alert.id, sub, safeQty)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] text-[11px] font-bold hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Alternative</span>
                      </Motion.button>
                    </div>
                  );
                })}
              </div>
            )}
          </Motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
