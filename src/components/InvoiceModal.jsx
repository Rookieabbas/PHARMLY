import React from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Printer, X, Receipt, Calendar, Hash, MessageCircle } from "lucide-react";
import { TactileButton } from "./ui/TactileUI";

export default function InvoiceModal({ bill, onClose }) {
  if (!bill) return null;

  const formattedDate = new Date(bill.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const handleShareWhatsApp = () => {
    const lines = bill.items.map(
      (item) =>
        `• ${item.name} × ${item.qty} = ₹${(item.qty * item.price).toFixed(2)}`
    );
    const text = [
      `*Pharmly Apothecary — Receipt*`,
      `Invoice: ${bill.invoiceId}`,
      `Date: ${formattedDate}`,
      ``,
      ...lines,
      ``,
      `Total Units: ${bill.totalItems}`,
      `*Grand Total: ₹${Number(bill.total).toFixed(2)}*`,
      ``,
      `Thank you for visiting Pharmly!`,
    ].join("\n");

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-950/55 backdrop-blur-xs">
        <Motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          className="relative w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] overflow-hidden"
        >
          {/* Top celebratory header */}
          <div className="no-print px-6 pt-6 pb-4 bg-[var(--accent-sage-soft)]/70 border-b border-[var(--border-subtle)] flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 450, damping: 18, delay: 0.08 }}
                className="w-11 h-11 rounded-2xl bg-[var(--accent-sage)] text-white flex items-center justify-center shadow-md"
              >
                <CheckCircle2 size={24} />
              </Motion.div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Payment &amp; Sale Complete
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Inventory updated in real time
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              aria-label="Close invoice"
            >
              <X size={18} />
            </button>
          </div>

          {/* Printable Receipt Content */}
          <div id="printable-invoice" className="px-6 py-5 space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-[var(--border-default)] pb-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <Receipt size={15} className="text-[var(--accent-primary)]" />
                  <span>Pharmly Apothecary</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 mt-1">
                  <Calendar size={11} />
                  {formattedDate}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] tabular-nums">
                  <Hash size={11} />
                  {bill.invoiceId}
                </span>
              </div>
            </div>

            {/* Itemized list */}
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {bill.items.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--border-subtle)] last:border-b-0"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-[var(--text-primary)] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {item.qty} × ₹{Number(item.price).toFixed(2)}
                    </p>
                  </div>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                    ₹{(item.qty * item.price).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="pt-3 border-t border-dashed border-[var(--border-default)] space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Total Units</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {bill.totalItems}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Amount Paid
                </span>
                <span className="text-2xl font-extrabold text-[var(--accent-sage)] tabular-nums">
                  ₹{Number(bill.total).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="no-print px-6 pb-6 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <TactileButton
              variant="secondary"
              className="flex-1"
              icon={Printer}
              onClick={() => window.print()}
            >
              Print
            </TactileButton>
            <TactileButton
              variant="sage"
              className="flex-1"
              icon={MessageCircle}
              onClick={handleShareWhatsApp}
            >
              Share on WhatsApp
            </TactileButton>
            <TactileButton variant="primary" className="sm:px-5" onClick={onClose}>
              Done
            </TactileButton>
          </div>
        </Motion.div>
      </div>
    </AnimatePresence>
  );
}
