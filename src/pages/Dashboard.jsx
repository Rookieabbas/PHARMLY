import { useState, useEffect, useMemo } from "react";
import { motion as Motion } from "framer-motion";
import {
  Package,
  AlertTriangle,
  Clock,
  Receipt,
  ArrowRight,
  Plus,
  RefreshCw,
  Mic,
  ShieldAlert,
  TrendingUp,
  CheckCircle2,
  DatabaseZap,
  QrCode,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { usePharmacy } from "../utils/usePharmacy";
import {
  TactileButton,
  TactileCard,
  StatusPill,
  EmptyState,
} from "../components/ui/TactileUI";
import toast from "react-hot-toast";

function Dashboard() {
  const [medicines, setMedicines] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [expired, setExpired] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const navigate = useNavigate();
  const { sessionSales, startListening, isListening, setRxScannerOpen } = usePharmacy();

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(false);
      const [medicinesData, lowStockData, expiredData] = await Promise.all([
        api.get("/medicines"),
        api.get("/low-stock"),
        api.get("/expired-medicines"),
      ]);

      setMedicines(Array.isArray(medicinesData) ? medicinesData : []);
      setLowStock(Array.isArray(lowStockData) ? lowStockData : []);
      setExpired(Array.isArray(expiredData) ? expiredData : []);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError(true);
      toast.error("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const metrics = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    let healthy = 0;
    let outOfStock = 0;
    let lowOnly = 0;
    let expiringSoon = 0;
    let totalUnits = 0;

    for (const med of medicines) {
      const qty = Number(med.quantity) || 0;
      totalUnits += qty;

      if (qty === 0) outOfStock++;
      else if (qty < 10) lowOnly++;
      else healthy++;

      if (med.expiryDate) {
        const exp = new Date(med.expiryDate);
        const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays > 0 && diffDays <= 30) {
          expiringSoon++;
        }
      }
    }

    const sessionRevenue = sessionSales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);

    return {
      totalSkus: medicines.length,
      lowStockCount: lowStock.length,
      expiredCount: expired.length,
      expiringSoonCount: expiringSoon,
      healthyCount: healthy,
      outOfStockCount: outOfStock,
      lowOnlyCount: lowOnly,
      totalUnits,
      ordersCount: sessionSales.length,
      sessionRevenue,
    };
  }, [medicines, lowStock, expired, sessionSales]);

  const chartData = useMemo(
    () => [
      { name: "Healthy", count: metrics.healthyCount, color: "#2D7A5E" },
      { name: "Low Stock", count: metrics.lowOnlyCount, color: "#D97706" },
      { name: "Out of Stock", count: metrics.outOfStockCount, color: "#D9542F" },
      { name: "Expiring 30d", count: metrics.expiringSoonCount, color: "#65A30D" },
      { name: "Expired", count: metrics.expiredCount, color: "#DC2626" },
    ],
    [metrics]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse p-5"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-72 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse" />
          <div className="lg:col-span-5 h-72 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <TactileCard className="p-8 max-w-lg mx-auto mt-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
          <DatabaseZap size={26} />
        </div>
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          Unable to connect to database
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
          Check your backend server connection and MongoDB Atlas / local status, then retry.
        </p>
        <div className="mt-5 flex justify-center">
          <TactileButton variant="primary" icon={RefreshCw} onClick={fetchDashboardData}>
            Retry Connection
          </TactileButton>
        </div>
      </TactileCard>
    );
  }

  const kpiCards = [
    {
      title: "Total SKUs",
      value: metrics.totalSkus,
      sub: `${metrics.totalUnits.toLocaleString()} units in stock`,
      icon: Package,
      iconBg: "bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]",
      pill: { text: "Catalog", variant: "pine" },
      link: "/inventory",
    },
    {
      title: "Low Stock",
      value: metrics.lowStockCount,
      sub: `${metrics.outOfStockCount} out of stock`,
      icon: AlertTriangle,
      iconBg: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      pill: {
        text: metrics.lowStockCount > 0 ? "Needs Restock" : "Optimal",
        variant: metrics.lowStockCount > 0 ? "amber" : "sage",
      },
      link: "/alerts",
    },
    {
      title: "Expiring Soon",
      value: metrics.expiringSoonCount + metrics.expiredCount,
      sub: `${metrics.expiredCount} expired • ${metrics.expiringSoonCount} within 30d`,
      icon: Clock,
      iconBg: "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400",
      pill: {
        text: metrics.expiredCount > 0 ? "Action Needed" : "Monitored",
        variant: metrics.expiredCount > 0 ? "rose" : "sage",
      },
      link: "/alerts",
    },
    {
      title: "Sales / Orders",
      value: metrics.ordersCount,
      sub: `₹${metrics.sessionRevenue.toFixed(2)} this session`,
      icon: Receipt,
      iconBg: "bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]",
      pill: { text: "Live POS", variant: "sage" },
      link: "/billing",
    },
  ];

  const handleStartVoiceBilling = () => {
    if (!isListening) startListening();
    navigate("/billing");
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Pharmacy Overview
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Real-time inventory health, voice POS velocity, and urgent batch alerts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <TactileButton
            variant="secondary"
            size="md"
            icon={RefreshCw}
            onClick={fetchDashboardData}
          >
            Refresh
          </TactileButton>
          <TactileButton
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => navigate("/billing")}
          >
            New Sale
          </TactileButton>
        </div>
      </div>

      {/* TOP ROW: 4 Tactile KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Motion.div
              key={card.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
            >
              <TactileCard
                hover
                onClick={() => navigate(card.link)}
                className="p-5 h-full flex flex-col justify-between group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon size={20} />
                  </div>
                  <StatusPill variant={card.pill.variant}>{card.pill.text}</StatusPill>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    {card.title}
                  </p>
                  <p className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] mt-1 tabular-nums">
                    {card.value.toLocaleString()}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
                  <span className="truncate tabular-nums">{card.sub}</span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                  />
                </div>
              </TactileCard>
            </Motion.div>
          );
        })}
      </div>

      {/* MIDDLE ROW: Recharts Inventory Health + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TactileCard className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-[var(--accent-primary)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Inventory Health Distribution
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Live breakdown across {metrics.totalSkus} catalog medicines
              </p>
            </div>
            <StatusPill variant="sage" dot>
              Live Sync
            </StatusPill>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-default)"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "var(--text-muted)", fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--bg-hover)", radius: 8 }}
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-default)",
                    borderRadius: "12px",
                    boxShadow: "var(--shadow-elevated)",
                    fontSize: "12px",
                    color: "var(--text-primary)",
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 4, 4]} maxBarSize={48}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TactileCard>

        {/* Quick Actions Card */}
        <TactileCard className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Quick Actions
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Jump straight into counter operations
            </p>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            <Motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleStartVoiceBilling}
              className="w-full p-3.5 rounded-2xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-between shadow-sm hover:opacity-95 transition-opacity cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
                  <Mic size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">Start Voice Billing</p>
                  <p className="text-[11px] opacity-85 truncate">
                    Open POS with live speech mic
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="shrink-0" />
            </Motion.button>

            <Motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setRxScannerOpen(true)}
              className="w-full p-3.5 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] flex items-center justify-between transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FDF0EC] dark:bg-[#F0643B]/15 text-[var(--accent-dock)] flex items-center justify-center shrink-0">
                  <QrCode size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                    Scan Rx QR
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    Auto-fill POS cart from prescription QR
                  </p>
                </div>
              </div>
              <ArrowRight size={15} className="text-[var(--text-muted)] shrink-0" />
            </Motion.button>

            <Motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/inventory?add=true")}
              className="w-full p-3.5 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] flex items-center justify-between transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Plus size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                    Add New Medicine
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    Register SKU, ₹ price &amp; expiry batch
                  </p>
                </div>
              </div>
              <ArrowRight size={15} className="text-[var(--text-muted)] shrink-0" />
            </Motion.button>

            <Motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/alerts")}
              className="w-full p-3.5 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] flex items-center justify-between transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <ShieldAlert size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                    Review Expiries &amp; Restocks
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {metrics.expiredCount} expired • {metrics.lowStockCount} low stock
                  </p>
                </div>
              </div>
              <ArrowRight size={15} className="text-[var(--text-muted)] shrink-0" />
            </Motion.button>
          </div>
        </TactileCard>
      </div>

      {/* BOTTOM ROW: Urgent Alerts & Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TactileCard className="lg:col-span-7 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Urgent Inventory Alerts
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Expired batches &amp; critically low items requiring attention
              </p>
            </div>
            <TactileButton size="xs" variant="ghost" onClick={() => navigate("/alerts")}>
              View all
            </TactileButton>
          </div>

          {expired.length === 0 && lowStock.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All batches healthy"
              description="No expired or low-stock medicines detected right now."
              className="py-8"
            />
          ) : (
            <div className="space-y-2.5">
              {expired.slice(0, 3).map((med) => (
                <div
                  key={`exp-${med._id}`}
                  onClick={() => navigate("/alerts")}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-800/40 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {med.name}
                    </p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                      Expired on {med.expiryDate ? String(med.expiryDate).split("T")[0] : "—"}
                    </p>
                  </div>
                  <StatusPill variant="rose">Expired</StatusPill>
                </div>
              ))}

              {lowStock.slice(0, 3).map((med) => (
                <div
                  key={`low-${med._id}`}
                  onClick={() => navigate("/alerts")}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {med.name}
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 tabular-nums mt-0.5">
                      {med.quantity === 0
                        ? "Depleted (0 left)"
                        : `Only ${med.quantity} units left`}
                    </p>
                  </div>
                  <StatusPill variant={med.quantity === 0 ? "rose" : "amber"}>
                    {med.quantity === 0 ? "Out of Stock" : "Low Stock"}
                  </StatusPill>
                </div>
              ))}
            </div>
          )}
        </TactileCard>

        <TactileCard className="lg:col-span-5 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Recent POS Activity
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Bills completed in this session
              </p>
            </div>
            <StatusPill variant="pine" className="tabular-nums">
              {sessionSales.length} {sessionSales.length === 1 ? "order" : "orders"}
            </StatusPill>
          </div>

          {sessionSales.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No bills completed yet"
              description="Complete a sale in Point of Sale or say 'Generate bill' to see live receipts here."
              className="py-8"
              action={
                <TactileButton
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate("/billing")}
                >
                  Open Point of Sale
                </TactileButton>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {sessionSales.slice(0, 5).map((sale) => (
                <div
                  key={sale.invoiceId}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border-subtle)]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {sale.invoiceId}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {sale.totalItems} items •{" "}
                      {new Date(sale.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[var(--accent-sage)] tabular-nums shrink-0">
                    ₹{Number(sale.total).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TactileCard>
      </div>
    </div>
  );
}

export default Dashboard;
