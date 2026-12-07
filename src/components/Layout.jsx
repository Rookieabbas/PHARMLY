import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Bell,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  HeartPulse,
  Sparkles,
} from "lucide-react";
import { useTheme } from "../utils/themeContext";
import { api } from "../utils/api";
import { invalidateMedicineCache } from "../utils/medicineCache";
import { PharmacyProvider } from "../utils/pharmacyContext";
import { usePharmacy } from "../utils/usePharmacy";
import VoiceDock from "./VoiceDock";
import VoiceCartDrawer from "./VoiceCartDrawer";
import RxScannerModal from "./RxScannerModal";
import InvoiceModal from "./InvoiceModal";
import { cn } from "../utils/cn";
import toast from "react-hot-toast";

const NAV_ITEMS = [
  { name: "Dashboard", shortName: "Home", path: "/dashboard", icon: LayoutDashboard },
  { name: "Point of Sale", shortName: "POS", path: "/billing", altPath: "/pos", icon: ShoppingCart },
  { name: "Inventory", shortName: "Catalog", path: "/inventory", icon: Package },
  { name: "Alerts", shortName: "Alerts", path: "/alerts", icon: Bell },
];

function LayoutShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleTheme, isDark } = useTheme();
  const { totalItems, lastCompletedBill, setLastCompletedBill, refreshMedicines, setVoiceCartOpen } =
    usePharmacy();

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [isDemoUser] = useState(() => {
    try {
      const token = localStorage.getItem("adminToken");
      if (token === "demo-token") return true;
      const userStr = localStorage.getItem("pharmlyUser");
      if (userStr) {
        const user = JSON.parse(userStr);
        return !!user.isDemo || user.role === "demo";
      }
      return false;
    } catch {
      return false;
    }
  });

  const [userEmail] = useState(() => {
    try {
      const userStr = localStorage.getItem("pharmlyUser");
      if (userStr) {
        const user = JSON.parse(userStr);
        return user.email || (isDemoUser ? "demo@pharmly.com" : "admin@gmail.com");
      }
      return isDemoUser ? "demo@pharmly.com" : "admin@gmail.com";
    } catch {
      return "admin@gmail.com";
    }
  });

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && mobileDrawerOpen) {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileDrawerOpen]);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("pharmlyUser");
    navigate("/", { replace: true });
  };

  const handleManualReset = async () => {
    try {
      setResetting(true);
      const res = await api.post("/api/demo/reset");
      toast.success(res?.message || "Demo data reset successfully!");
      invalidateMedicineCache();
      await refreshMedicines(true);
      setTimeout(() => {
        window.location.reload();
      }, 450);
    } catch (err) {
      console.error("Reset error:", err);
      toast.error(err.message || "Failed to reset demo data");
    } finally {
      setResetting(false);
    }
  };

  const isNavItemActive = (item) =>
    location.pathname === item.path || (item.altPath && location.pathname === item.altPath);

  const currentNav = NAV_ITEMS.find(isNavItemActive) || NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden relative">
      {/* =====================================================================
          1. MOBILE SLIDE-OVER DRAWER
         ===================================================================== */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
            />
            <Motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed top-0 bottom-0 left-0 z-50 flex flex-col w-[82vw] max-w-[300px] bg-[var(--bg-surface)] border-r border-[var(--border-default)] shadow-[var(--shadow-elevated)]"
              aria-label="Mobile Menu"
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-center shadow-xs">
                    <HeartPulse size={17} />
                  </div>
                  <div>
                    <span className="font-bold text-base tracking-tight text-[var(--text-primary)]">
                      Pharmly
                    </span>
                    <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      Rx
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-5">
                <div className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Apothecary
                  </p>
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(item);
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={cn(
                          "flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                          active
                            ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={18} />
                          <span>{item.name}</span>
                        </span>
                        {item.path === "/billing" && totalItems > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] tabular-nums">
                            {totalItems}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>

                {isDemoUser && (
                  <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-sage)] animate-pulse" />
                      <span>Demo Sandbox Active</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                      Data resets automatically. Restore all 944 catalog SKUs anytime.
                    </p>
                    <button
                      type="button"
                      onClick={handleManualReset}
                      disabled={resetting}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-60"
                    >
                      <RotateCcw
                        size={13}
                        className={resetting ? "animate-spin text-[var(--accent-primary)]" : ""}
                      />
                      <span>{resetting ? "Resetting..." : "Reset Demo Data"}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3.5 border-t border-[var(--border-subtle)] space-y-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)]"
                >
                  <span className="flex items-center gap-2">
                    {isDark ? (
                      <Sun size={15} className="text-amber-400" />
                    ) : (
                      <Moon size={15} className="text-[var(--accent-primary)]" />
                    )}
                    <span>{isDark ? "Warm Alabaster Light" : "Warm Obsidian Dark"}</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">Switch</span>
                </button>

                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center text-xs font-bold shrink-0">
                      {isDemoUser ? "D" : "A"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {isDemoUser ? "Demo Sandbox" : "Admin Workspace"}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {userEmail}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    aria-label="Log out"
                  >
                    <LogOut size={17} />
                  </button>
                </div>
              </div>
            </Motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          2. DESKTOP COLLAPSIBLE SIDEBAR
         ===================================================================== */}
      <aside
        className={cn(
          "no-print hidden md:flex flex-col sticky top-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-default)] transition-all duration-200 ease-out shrink-0 z-30",
          desktopSidebarOpen ? "w-64" : "w-[76px]"
        )}
        aria-label="Desktop Sidebar"
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-subtle)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-center shadow-xs shrink-0">
              <HeartPulse size={18} />
            </div>
            {desktopSidebarOpen && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight text-[var(--text-primary)]">
                    Pharmly
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                    Rx
                  </span>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] font-medium truncate">
                  Modern Apothecary OS
                </p>
              </div>
            )}
          </div>

          {desktopSidebarOpen && (
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(false)}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <nav className="space-y-1">
            {desktopSidebarOpen && (
              <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Workspace
              </p>
            )}
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = isNavItemActive(item);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={!desktopSidebarOpen ? item.name : undefined}
                  className={cn(
                    "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors select-none",
                    !desktopSidebarOpen && "justify-center px-0",
                    isActive
                      ? "text-[#FFFDF9] dark:text-[#121110] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  )}
                >
                  {isActive && (
                    <Motion.span
                      layoutId="activeDesktopNavPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[var(--accent-primary)] shadow-xs"
                    />
                  )}
                  <Icon size={18} className="relative z-10 shrink-0" />
                  {desktopSidebarOpen && (
                    <span className="relative z-10 truncate flex-1">{item.name}</span>
                  )}
                  {desktopSidebarOpen && item.path === "/billing" && totalItems > 0 && (
                    <span
                      className={cn(
                        "relative z-10 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums",
                        isActive
                          ? "bg-white/20 text-[#FFFDF9] dark:text-[#121110]"
                          : "bg-[var(--accent-dock)] text-white"
                      )}
                    >
                      {totalItems}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {desktopSidebarOpen && (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Sparkles size={13} className="text-[var(--accent-dock)]" />
                <span>Voice-First POS</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Say &ldquo;Add 3 paracetamol 650 and 2 amx 250&rdquo; from any screen.
              </p>
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2.5 shrink-0">
          {!desktopSidebarOpen && (
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(true)}
              className="w-full flex items-center justify-center p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight size={16} />
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className={cn(
              "w-full flex items-center px-3 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer",
              desktopSidebarOpen ? "justify-between" : "justify-center px-0"
            )}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun size={15} className="text-amber-400 shrink-0" />
              ) : (
                <Moon size={15} className="text-[var(--accent-primary)] shrink-0" />
              )}
              {desktopSidebarOpen && (
                <span>{isDark ? "Alabaster Light" : "Obsidian Dark"}</span>
              )}
            </span>
            {desktopSidebarOpen && (
              <span className="w-8 h-4.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] p-0.5 flex items-center">
                <span
                  className={cn(
                    "w-3 h-3 rounded-full transition-transform",
                    isDark
                      ? "translate-x-3.5 bg-amber-400"
                      : "translate-x-0 bg-[var(--accent-primary)]"
                  )}
                />
              </span>
            )}
          </button>

          <div
            className={cn(
              "flex items-center pt-1",
              desktopSidebarOpen ? "justify-between gap-2" : "justify-center flex-col gap-2"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center text-xs font-bold shrink-0">
                {isDemoUser ? "D" : "A"}
              </div>
              {desktopSidebarOpen && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {isDemoUser ? "Demo User" : "Admin"}
                    </p>
                    <span
                      className={cn(
                        "text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase",
                        isDemoUser
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                          : "bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]"
                      )}
                    >
                      {isDemoUser ? "Demo" : "Admin"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {userEmail}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          3. MAIN WORKSPACE & STICKY TOP HEADER
         ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="no-print sticky top-0 z-20 h-16 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-default)] flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="md:hidden w-7 h-7 rounded-lg bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-center shrink-0">
                <HeartPulse size={14} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                    {currentNav.name}
                  </h2>
                  {isDemoUser && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border border-[var(--accent-sage)]/25">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-sage)] animate-pulse" />
                      Demo Sandbox
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {totalItems > 0 && !isNavItemActive(NAV_ITEMS[1]) && (
              <button
                type="button"
                onClick={() => setVoiceCartOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] text-xs font-bold shadow-xs hover:opacity-95 transition-opacity cursor-pointer tabular-nums"
              >
                <ShoppingCart size={13} />
                <span>Cart ({totalItems})</span>
              </button>
            )}

            {isDemoUser && (
              <button
                type="button"
                onClick={handleManualReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] shadow-2xs disabled:opacity-60 transition-colors cursor-pointer"
                title="Restore 944-SKU demo catalog"
              >
                <RotateCcw
                  size={13}
                  className={resetting ? "animate-spin text-[var(--accent-primary)]" : ""}
                />
                <span className="hidden sm:inline">
                  {resetting ? "Resetting..." : "Reset Demo"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shadow-2xs cursor-pointer"
              title={isDark ? "Switch to Alabaster Light" : "Switch to Obsidian Dark"}
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun size={16} className="text-amber-400" />
              ) : (
                <Moon size={16} className="text-[var(--accent-primary)]" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Content Area (Generous pb-36 / md:pb-28 so Floating Voice Dock never covers bottom cards/rows) */}
        <main className="flex-1 w-full">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-40 md:pb-28 w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* =====================================================================
          4. MOBILE BOTTOM NAVIGATION BAR
         ===================================================================== */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[var(--bg-surface)]/95 backdrop-blur-lg border-t border-[var(--border-default)] px-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(24,24,27,0.06)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = isNavItemActive(item);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-xl transition-colors",
                isActive
                  ? "text-[var(--accent-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <div className="relative">
                <Icon size={20} strokeWidth={isActive ? 2.25 : 1.85} />
                {item.path === "/billing" && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-dock)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalItems}
                  </span>
                )}
              </div>
              <span className={cn("text-[10px]", isActive ? "font-bold" : "font-medium")}>
                {item.shortName}
              </span>
              {isActive && (
                <Motion.span
                  layoutId="activeMobileTabIndicator"
                  className="absolute -top-0.5 w-8 h-0.5 rounded-full bg-[var(--accent-primary)]"
                />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* =====================================================================
          5. FLOATING VOICE DOCK, LIVE VOICE CART DRAWER & INVOICE MODAL
         ===================================================================== */}
      <VoiceDock />
      <VoiceCartDrawer />
      <RxScannerModal />
      <InvoiceModal
        bill={lastCompletedBill}
        onClose={() => setLastCompletedBill(null)}
      />
    </div>
  );
}

const Layout = () => {
  return (
    <PharmacyProvider>
      <LayoutShell />
    </PharmacyProvider>
  );
};

export default Layout;
