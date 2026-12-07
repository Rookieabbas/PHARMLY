import { useState, useEffect, useMemo } from "react";
import { motion as Motion } from "framer-motion";
import {
  AlertTriangle,
  AlertOctagon,
  Clock,
  Trash2,
  CheckCircle2,
  PackagePlus,
  RefreshCw,
} from "lucide-react";
import { api } from "../utils/api";
import { invalidateMedicineCache } from "../utils/medicineCache";
import { usePharmacy } from "../utils/usePharmacy";
import {
  TactileButton,
  TactileCard,
  StatusPill,
  EmptyState,
} from "../components/ui/TactileUI";
import toast from "react-hot-toast";

function Alerts() {
  const { refreshMedicines } = usePharmacy();
  const [expired, setExpired] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [allMedicines, setAllMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [restockingId, setRestockingId] = useState(null);

  const fetchAllAlerts = async () => {
    try {
      setLoading(true);
      const [expData, lowData, medData] = await Promise.all([
        api.get("/expired-medicines"),
        api.get("/low-stock"),
        api.get("/medicines"),
      ]);
      setExpired(Array.isArray(expData) ? expData : []);
      setLowStock(Array.isArray(lowData) ? lowData : []);
      setAllMedicines(Array.isArray(medData) ? medData : []);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      toast.error("Failed to load inventory alerts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAlerts();
  }, []);

  const expiringSoon = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return allMedicines
      .filter((med) => {
        if (!med.expiryDate) return false;
        const exp = new Date(med.expiryDate);
        const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays > 0 && diffDays <= 30;
      })
      .map((med) => {
        const exp = new Date(med.expiryDate);
        const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return { ...med, daysLeft: diffDays };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [allMedicines]);

  const removeExpiredMedicine = async (med) => {
    if (
      !window.confirm(
        `Are you sure you want to dispose and remove "${med.name}" from inventory?`
      )
    ) {
      return;
    }

    try {
      setDeletingId(med._id);
      await api.delete(`/medicine/${med._id}`);
      toast.success(`${med.name} disposed and removed`);
      invalidateMedicineCache();
      refreshMedicines(true);
      await fetchAllAlerts();
    } catch (error) {
      console.error("Error deleting medicine:", error);
      toast.error(error.message || "Failed to delete medicine.");
    } finally {
      setDeletingId(null);
    }
  };

  const quickRestock = async (med, addUnits = 25) => {
    try {
      setRestockingId(med._id);
      const nextQty = (Number(med.quantity) || 0) + addUnits;
      await api.put(`/medicine/${med._id}`, { quantity: nextQty });
      toast.success(`Restocked ${med.name} (+${addUnits} → ${nextQty} units)`);
      invalidateMedicineCache();
      refreshMedicines(true);
      await fetchAllAlerts();
    } catch (error) {
      console.error("Error restocking medicine:", error);
      toast.error(error.message || "Failed to restock medicine.");
    } finally {
      setRestockingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Alerts &amp; Expiries
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Severity-grouped batches requiring immediate disposal, expiry review, or restock.
          </p>
        </div>

        <TactileButton
          variant="secondary"
          size="md"
          icon={RefreshCw}
          onClick={fetchAllAlerts}
        >
          Refresh Alerts
        </TactileButton>
      </div>

      {/* Severity Overview Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TactileCard className="p-4 flex items-center justify-between border-rose-200/80 dark:border-rose-500/25 bg-rose-50/40 dark:bg-rose-950/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertOctagon size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">Critical / Expired</p>
              <p className="text-[11px] text-[var(--text-muted)]">Dispose immediately</p>
            </div>
          </div>
          <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
            {expired.length}
          </span>
        </TactileCard>

        <TactileCard className="p-4 flex items-center justify-between border-amber-200/80 dark:border-amber-500/25 bg-amber-50/40 dark:bg-amber-950/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <Clock size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">Expiring Soon</p>
              <p className="text-[11px] text-[var(--text-muted)]">Within next 30 days</p>
            </div>
          </div>
          <span className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
            {expiringSoon.length}
          </span>
        </TactileCard>

        <TactileCard className="p-4 flex items-center justify-between border-orange-200/80 dark:border-orange-500/25 bg-orange-50/40 dark:bg-orange-950/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center">
              <AlertTriangle size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">Low Stock</p>
              <p className="text-[11px] text-[var(--text-muted)]">Under 10 units</p>
            </div>
          </div>
          <span className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 tabular-nums">
            {lowStock.length}
          </span>
        </TactileCard>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. CRITICAL / EXPIRED */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertOctagon size={17} className="text-rose-500" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Critical / Expired Batches
              </h2>
              <StatusPill variant={expired.length > 0 ? "rose" : "stone"}>
                {expired.length} {expired.length === 1 ? "item" : "items"}
              </StatusPill>
            </div>

            {expired.length === 0 ? (
              <TactileCard>
                <EmptyState
                  icon={CheckCircle2}
                  title="No expired medicines"
                  description="All stocked batches are within valid shelf-life dates."
                  className="py-8"
                />
              </TactileCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {expired.map((med) => (
                  <Motion.div
                    key={med._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-800/40 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {med.name}
                        </p>
                        <StatusPill variant="rose">Expired</StatusPill>
                      </div>
                      <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
                        Expired:{" "}
                        {med.expiryDate ? String(med.expiryDate).split("T")[0] : "—"} •{" "}
                        {med.quantity} units remaining
                      </p>
                    </div>

                    <TactileButton
                      size="sm"
                      variant="danger"
                      loading={deletingId === med._id}
                      icon={Trash2}
                      onClick={() => removeExpiredMedicine(med)}
                      className="shrink-0"
                    >
                      Dispose
                    </TactileButton>
                  </Motion.div>
                ))}
              </div>
            )}
          </section>

          {/* 2. EXPIRING SOON */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock size={17} className="text-amber-600" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Expiring Soon (Next 30 Days)
              </h2>
              <StatusPill variant={expiringSoon.length > 0 ? "amber" : "stone"}>
                {expiringSoon.length} {expiringSoon.length === 1 ? "item" : "items"}
              </StatusPill>
            </div>

            {expiringSoon.length === 0 ? (
              <TactileCard>
                <EmptyState
                  icon={CheckCircle2}
                  title="No batches expiring within 30 days"
                  description="Upcoming inventory shelf life looks healthy."
                  className="py-8"
                />
              </TactileCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {expiringSoon.map((med) => (
                  <div
                    key={med._id}
                    className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {med.name}
                        </p>
                        <StatusPill variant="amber" className="tabular-nums">
                          {med.daysLeft}d left
                        </StatusPill>
                      </div>
                      <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 tabular-nums">
                        Expires: {String(med.expiryDate).split("T")[0]} • Stock:{" "}
                        {med.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. LOW STOCK */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={17} className="text-orange-500" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Low &amp; Depleted Stock
              </h2>
              <StatusPill variant={lowStock.length > 0 ? "orange" : "stone"}>
                {lowStock.length} {lowStock.length === 1 ? "item" : "items"}
              </StatusPill>
            </div>

            {lowStock.length === 0 ? (
              <TactileCard>
                <EmptyState
                  icon={CheckCircle2}
                  title="Stock levels are healthy"
                  description="Every SKU currently has 10 or more units on hand."
                  className="py-8"
                />
              </TactileCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lowStock.map((med) => (
                  <div
                    key={med._id}
                    className="p-4 rounded-2xl bg-orange-50/65 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-800/40 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {med.name}
                        </p>
                        <StatusPill
                          variant={med.quantity === 0 ? "rose" : "orange"}
                          className="tabular-nums"
                        >
                          {med.quantity === 0 ? "Out of stock" : `${med.quantity} left`}
                        </StatusPill>
                      </div>
                      <p className="text-xs text-orange-800 dark:text-orange-300 mt-1 tabular-nums">
                        {med.code || "NO-SKU"} • Unit price: ₹{Number(med.price).toFixed(2)}
                      </p>
                    </div>

                    <TactileButton
                      size="sm"
                      variant="secondary"
                      loading={restockingId === med._id}
                      icon={PackagePlus}
                      onClick={() => quickRestock(med, 25)}
                      className="shrink-0"
                    >
                      +25 Stock
                    </TactileButton>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default Alerts;
