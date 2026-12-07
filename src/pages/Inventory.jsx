import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  X,
  Package,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Trash2,
  Pencil,
  RotateCw,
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
import { cn } from "../utils/cn";
import toast from "react-hot-toast";

const ITEMS_PER_PAGE = 25;

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "in_stock", label: "In Stock" },
  { id: "low_stock", label: "Low Stock" },
  { id: "expiring", label: "Expiring Soon" },
];

function Inventory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshMedicines } = usePharmacy();

  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState(() => searchParams.get("q") || "");
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [modalMode, setModalMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchMedicines = async (initialQuery = "") => {
    try {
      setLoading(true);
      const q = initialQuery.trim();
      const data = q
        ? await api.get(`/search?name=${encodeURIComponent(q)}`)
        : await api.get("/medicines");
      setMedicines(Array.isArray(data) ? data : []);
      setCurrentPage(1);
    } catch (error) {
      console.error("Failed to fetch medicines:", error);
      toast.error("Failed to fetch medicines");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get("q") || "";
    const addParam = searchParams.get("add");
    setSearch(q);
    fetchMedicines(q);
    if (addParam === "true") {
      openAddModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!search.trim()) {
      setSearchParams({});
      fetchMedicines("");
      return;
    }
    setSearchParams({ q: search.trim() });
    fetchMedicines(search.trim());
  };

  const clearSearch = () => {
    setSearch("");
    setSearchParams({});
    fetchMedicines("");
  };

  const getExpiryMeta = (med) => {
    if (!med.expiryDate) return { isExpired: false, isExpiringSoon: false, daysLeft: null };
    const expiry = new Date(med.expiryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return {
      isExpired: diffDays <= 0,
      isExpiringSoon: diffDays > 0 && diffDays <= 30,
      daysLeft: diffDays,
    };
  };

  const getStatusTags = (med) => {
    const tags = [];
    const qty = Number(med.quantity) || 0;

    if (qty === 0) {
      tags.push({ key: "stock-out", text: "Out of stock", variant: "rose" });
    } else if (qty < 10) {
      tags.push({ key: "stock-low", text: `Low (${qty})`, variant: "amber" });
    } else {
      tags.push({ key: "stock-in", text: "In stock", variant: "sage" });
    }

    const { isExpired, isExpiringSoon } = getExpiryMeta(med);
    if (isExpired) {
      tags.push({ key: "exp-expired", text: "Expired", variant: "rose" });
    } else if (isExpiringSoon) {
      tags.push({ key: "exp-soon", text: "Expiring soon", variant: "orange" });
    }

    return tags;
  };

  const filteredMedicines = useMemo(() => {
    return medicines.filter((med) => {
      const qty = Number(med.quantity) || 0;
      const { isExpired, isExpiringSoon } = getExpiryMeta(med);

      if (activeFilter === "in_stock") return qty >= 10;
      if (activeFilter === "low_stock") return qty < 10;
      if (activeFilter === "expiring") return isExpired || isExpiringSoon;
      return true;
    });
  }, [medicines, activeFilter]);

  const filterCounts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let expiring = 0;
    for (const med of medicines) {
      const qty = Number(med.quantity) || 0;
      const { isExpired, isExpiringSoon } = getExpiryMeta(med);
      if (qty >= 10) inStock++;
      else lowStock++;
      if (isExpired || isExpiringSoon) expiring++;
    }
    return {
      all: medicines.length,
      in_stock: inStock,
      low_stock: lowStock,
      expiring,
    };
  }, [medicines]);

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    setName("");
    setCode("");
    setPrice("");
    setQuantity("");
    setExpiryDate("");
  };

  const openEditModal = (med) => {
    setModalMode("edit");
    setEditingId(med._id);
    setName(med.name || "");
    setCode(med.code || "");
    setPrice(med.price !== undefined ? String(med.price) : "");
    setQuantity(med.quantity !== undefined ? String(med.quantity) : "");
    setExpiryDate(med.expiryDate ? String(med.expiryDate).substring(0, 10) : "");
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
  };

  const validateForm = () => {
    if (!name.trim()) {
      toast.error("Medicine name is required");
      return false;
    }
    const numPrice = Number(price);
    if (!price || isNaN(numPrice) || numPrice <= 0) {
      toast.error("Please enter a valid positive price");
      return false;
    }
    const numQty = Number(quantity);
    if (quantity === "" || isNaN(numQty) || numQty < 0 || !Number.isInteger(numQty)) {
      toast.error("Please enter a valid non-negative integer for quantity");
      return false;
    }
    if (!expiryDate) {
      toast.error("Expiry date is required");
      return false;
    }
    return true;
  };

  const handleSaveMedicine = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: name.trim(),
      code: code.trim() || undefined,
      price: Number(price),
      quantity: Number(quantity),
      expiryDate,
    };

    try {
      setSubmitting(true);
      if (modalMode === "edit" && editingId) {
        await api.put(`/medicine/${editingId}`, payload);
        toast.success(`${payload.name} updated`);
      } else {
        await api.post("/medicine", payload);
        toast.success(`${payload.name} added to inventory`);
      }

      closeModal();
      invalidateMedicineCache();
      refreshMedicines(true);
      fetchMedicines(search);
    } catch (error) {
      console.error("Failed to save medicine:", error);
      toast.error(error?.message || "Failed to save medicine");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMedicine = async (med) => {
    if (!window.confirm(`Are you sure you want to delete "${med.name}"?`)) {
      return;
    }
    try {
      setDeletingId(med._id);
      await api.delete(`/medicine/${med._id}`);
      toast.success(`${med.name} deleted`);
      invalidateMedicineCache();
      refreshMedicines(true);
      fetchMedicines(search);
    } catch (error) {
      console.error("Failed to delete medicine:", error);
      toast.error(error.message || "Failed to delete medicine");
    } finally {
      setDeletingId(null);
    }
  };

  const getStockBarProps = (qty) => {
    const n = Number(qty) || 0;
    const pct = Math.min(100, Math.round((n / 150) * 100));
    const color =
      n === 0
        ? "bg-rose-500"
        : n < 10
        ? "bg-amber-500"
        : "bg-[var(--accent-sage)]";
    return { pct: n === 0 ? 4 : Math.max(8, pct), color };
  };

  const totalPages = Math.ceil(filteredMedicines.length / ITEMS_PER_PAGE) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredMedicines.length);
  const currentItems = useMemo(
    () => filteredMedicines.slice(startIndex, endIndex),
    [filteredMedicines, startIndex, endIndex]
  );

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Inventory Catalog
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Browse stock levels, ₹ pricing, and batch expiries across{" "}
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {medicines.length}
            </span>{" "}
            SKUs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <TactileButton
            variant="secondary"
            size="md"
            icon={RotateCw}
            onClick={() => fetchMedicines(search)}
          >
            Sync
          </TactileButton>
          <TactileButton
            variant="primary"
            size="md"
            icon={Plus}
            onClick={openAddModal}
          >
            Add Medicine
          </TactileButton>
        </div>
      </div>

      {/* Sticky Search & Filter Toolbar */}
      <div className="sticky top-[68px] z-10 bg-[var(--bg-canvas)]/90 backdrop-blur-md py-2 -mx-1 px-1 space-y-3">
        <TactileCard className="p-3 sm:p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search by medicine name or SKU code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]/70 focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all min-h-[42px]"
              />
              {search && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <TactileButton type="submit" variant="secondary" size="md" className="min-h-[42px]">
              Search
            </TactileButton>
          </form>

          {/* Bold Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <Motion.button
                    key={tab.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setActiveFilter(tab.id);
                      setCurrentPage(1);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border",
                      isActive
                        ? "bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] border-transparent shadow-2xs"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-default)]"
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded-full text-[10px] tabular-nums",
                        isActive
                          ? "bg-white/20 text-[#FFFDF9] dark:text-[#121110]"
                          : "bg-[var(--bg-surface)] text-[var(--text-muted)]"
                      )}
                    >
                      {filterCounts[tab.id]}
                    </span>
                  </Motion.button>
                );
              })}
            </div>

            <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
              {filteredMedicines.length === 0
                ? "0 results"
                : `${startIndex + 1}–${endIndex} of ${filteredMedicines.length}`}
            </span>
          </div>
        </TactileCard>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredMedicines.length === 0 ? (
        <TactileCard>
          <EmptyState
            icon={Package}
            title="No medicines found"
            description={
              search
                ? "No items match your search or active filter."
                : "Your catalog is empty. Add your first medicine to begin tracking stock."
            }
            action={
              search ? (
                <TactileButton variant="secondary" size="sm" onClick={clearSearch}>
                  Clear Search
                </TactileButton>
              ) : (
                <TactileButton variant="primary" size="sm" icon={Plus} onClick={openAddModal}>
                  Add Medicine
                </TactileButton>
              )
            }
          />
        </TactileCard>
      ) : (
        <>
          {/* DESKTOP TABLE */}
          <TactileCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/80 border-b border-[var(--border-default)] text-[var(--text-muted)] uppercase tracking-wider text-[11px] font-bold">
                    <th className="px-5 py-3.5 w-[28%]">Medicine</th>
                    <th className="px-4 py-3.5 w-[12%]">SKU</th>
                    <th className="px-4 py-3.5 w-[20%]">Status</th>
                    <th className="px-4 py-3.5 w-[16%]">Stock Level</th>
                    <th className="px-4 py-3.5 text-right w-[10%]">Price</th>
                    <th className="px-4 py-3.5 w-[14%]">Expiry</th>
                    <th className="px-4 py-3.5 text-right w-[10%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {currentItems.map((med) => {
                    const tags = getStatusTags(med);
                    const bar = getStockBarProps(med.quantity);
                    return (
                      <tr
                        key={med._id || med.code}
                        className="hover:bg-[var(--bg-hover)]/60 transition-colors group"
                      >
                        <td className="px-5 py-3.5 font-bold text-[var(--text-primary)]">
                          {med.name}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {med.code || "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {tags.map((tag) => (
                              <StatusPill key={tag.key} variant={tag.variant}>
                                {tag.text}
                              </StatusPill>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden min-w-[60px]">
                              <div
                                className={cn("h-full rounded-full transition-all", bar.color)}
                                style={{ width: `${bar.pct}%` }}
                              />
                            </div>
                            <span className="font-bold text-[var(--text-primary)] tabular-nums w-8 text-right">
                              {med.quantity}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[var(--text-primary)] tabular-nums">
                          ₹{Number(med.price).toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[var(--text-secondary)] tabular-nums">
                          {med.expiryDate ? String(med.expiryDate).substring(0, 10) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(med)}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer"
                              title="Edit / Restock"
                              aria-label={`Edit ${med.name}`}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedicine(med)}
                              disabled={deletingId === med._id}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
                              title="Delete medicine"
                              aria-label={`Delete ${med.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TactileCard>

          {/* MOBILE CARDS */}
          <div className="md:hidden space-y-3">
            {currentItems.map((med) => {
              const tags = getStatusTags(med);
              const bar = getStockBarProps(med.quantity);
              return (
                <TactileCard key={med._id || med.code} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {med.name}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                        {med.code || "NO-SKU"} • Exp:{" "}
                        {med.expiryDate ? String(med.expiryDate).substring(0, 10) : "—"}
                      </p>
                    </div>
                    <span className="text-base font-extrabold text-[var(--text-primary)] tabular-nums shrink-0">
                      ₹{Number(med.price).toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text-muted)] font-medium">Stock level</span>
                      <span className="font-bold text-[var(--text-primary)] tabular-nums">
                        {med.quantity} units
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", bar.color)}
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] gap-2">
                    <div className="flex flex-wrap gap-1">
                      {tags.map((tag) => (
                        <StatusPill key={tag.key} variant={tag.variant}>
                          {tag.text}
                        </StatusPill>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <TactileButton
                        size="xs"
                        variant="secondary"
                        icon={Pencil}
                        onClick={() => openEditModal(med)}
                      >
                        Restock
                      </TactileButton>
                      <button
                        type="button"
                        onClick={() => handleDeleteMedicine(med)}
                        disabled={deletingId === med._id}
                        className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 cursor-pointer"
                        aria-label={`Delete ${med.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </TactileCard>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <TactileCard className="px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-muted)] tabular-nums">
              Showing{" "}
              <strong className="text-[var(--text-primary)]">{startIndex + 1}</strong> to{" "}
              <strong className="text-[var(--text-primary)]">{endIndex}</strong> of{" "}
              <strong className="text-[var(--text-primary)]">
                {filteredMedicines.length}
              </strong>{" "}
              medicines
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goToPage(1)}
                disabled={safePage === 1}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                aria-label="First page"
              >
                <ChevronsLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => goToPage(safePage - 1)}
                disabled={safePage === 1}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] font-bold text-[var(--text-primary)] tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(safePage + 1)}
                disabled={safePage === totalPages}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => goToPage(totalPages)}
                disabled={safePage === totalPages}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer"
                aria-label="Last page"
              >
                <ChevronsRight size={16} />
              </button>
            </div>
          </TactileCard>
        </>
      )}

      {/* ADD / EDIT MODAL */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-stone-950/55 backdrop-blur-xs">
            <Motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {modalMode === "edit" ? "Edit / Restock Medicine" : "Add New Medicine"}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {modalMode === "edit"
                      ? "Update stock quantity, unit price (₹), or batch expiry"
                      : "Register a new SKU in your pharmacy inventory"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveMedicine} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Medicine Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Paracetamol 500mg"
                      autoFocus
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Code / SKU
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="e.g. PCM500"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm font-mono uppercase text-[var(--text-primary)] focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] tabular-nums focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Quantity in Stock *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] tabular-nums focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Expiry Date *
                    </label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <TactileButton variant="secondary" onClick={closeModal}>
                    Cancel
                  </TactileButton>
                  <TactileButton
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    icon={modalMode === "edit" ? Pencil : Plus}
                  >
                    {submitting
                      ? "Saving..."
                      : modalMode === "edit"
                      ? "Save Changes"
                      : "Add to Catalog"}
                  </TactileButton>
                </div>
              </form>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Inventory;
