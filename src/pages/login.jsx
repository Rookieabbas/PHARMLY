import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import { api } from "../utils/api";
import toast from "react-hot-toast";
import {
  Loader2,
  Sun,
  Moon,
  Mic,
  ShieldCheck,
  Zap,
  HeartPulse,
  ArrowRight,
  Sparkles,
  UserCheck,
  PackageCheck,
} from "lucide-react";
import { useTheme } from "../utils/themeContext";
import { TactileButton } from "../components/ui/TactileUI";

const FEATURE_PILLS = [
  {
    icon: Mic,
    label: "Voice-First POS",
    sub: "Multi-item en-IN speech",
    color: "text-[var(--accent-dock)] bg-[#FDF0EC] dark:bg-[#F0643B]/15",
  },
  {
    icon: PackageCheck,
    label: "944+ SKU Catalog",
    sub: "Fuzzy & alias matching",
    color: "text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]",
  },
  {
    icon: ShieldCheck,
    label: "Expiry Guardrails",
    sub: "Blocks expired dispensing",
    color: "text-[var(--accent-sage)] bg-[var(--accent-sage-soft)]",
  },
];

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState(null);
  const navigate = useNavigate();
  const { toggleTheme, isDark } = useTheme();

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (token) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const performLogin = async (loginEmail, loginPassword, mode = "manual") => {
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();

    if (!cleanEmail || !cleanPassword) {
      toast.error("Please enter both email and password");
      return;
    }

    if (mode === "manual") setLoading(true);
    else setQuickLoading(mode);

    try {
      const response = await api.post("/api/auth/login", {
        email: cleanEmail,
        password: cleanPassword,
      });

      if (response && response.success) {
        localStorage.setItem("adminToken", response.token);
        localStorage.setItem(
          "pharmlyUser",
          JSON.stringify({
            email: response.email || cleanEmail,
            role: response.role || (response.isDemo ? "demo" : "admin"),
            isDemo: !!response.isDemo,
          })
        );
        toast.success(
          response.isDemo ? "Welcome to Pharmly Demo Sandbox!" : "Welcome back, Admin!"
        );
        navigate("/dashboard", { replace: true });
      } else {
        toast.error(response?.message || "Invalid email or password");
      }
    } catch (error) {
      console.error("Login failed:", error);
      if (error.status === 401) {
        toast.error("Invalid credentials. Try Quick Demo Access below.");
      } else if (
        error.name === "TypeError" ||
        error.message?.includes("Failed to fetch") ||
        error.message?.includes("NetworkError")
      ) {
        toast.error("Cannot connect to server. Please check backend connection.");
      } else {
        toast.error(error.message || "Login failed. Please check credentials.");
      }
    } finally {
      setLoading(false);
      setQuickLoading(null);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    performLogin(email, password, "manual");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative flex flex-col justify-center overflow-x-hidden">
      {/* Subtle Warm Apothecary Ambient Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#153B2E]/8 blur-3xl dark:bg-[#4EA885]/10" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#D9542F]/8 blur-3xl dark:bg-[#F0643B]/10" />
      </div>

      {/* Top-right theme toggle */}
      <div className="fixed top-4 right-4 z-20">
        <button
          type="button"
          onClick={toggleTheme}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-2xs transition-colors cursor-pointer"
          title={isDark ? "Switch to Alabaster Light" : "Switch to Obsidian Dark"}
          aria-label="Toggle theme"
        >
          {isDark ? (
            <Sun size={17} className="text-amber-400" />
          ) : (
            <Moon size={17} className="text-[var(--accent-primary)]" />
          )}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT SIDE */}
          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-2xs">
              <div className="w-6 h-6 rounded-lg bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-center">
                <HeartPulse size={14} />
              </div>
              <span className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                Pharmly Apothecary OS
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FDF0EC] text-[var(--accent-dock)] dark:bg-[#F0643B]/20">
                Voice-First
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                Voice-First{" "}
                <span className="text-[var(--accent-primary)]">
                  Pharmacy Operations
                </span>
              </h1>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Manage 944+ pharmaceutical SKUs, dispense via multi-item voice billing in ₹,
                and catch expiring batches before they ever reach the counter.
              </p>
            </div>

            {/* 3 Tactile Feature Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {FEATURE_PILLS.map((pill) => {
                const Icon = pill.icon;
                return (
                  <div
                    key={pill.label}
                    className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] text-left flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${pill.color}`}
                    >
                      <Icon size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {pill.label}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {pill.sub}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Voice Command Preview Pill (Desktop) */}
            <div className="hidden lg:flex items-center justify-between p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] max-w-md">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[var(--accent-dock)] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Mic size={16} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Try saying in POS
                  </p>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    &ldquo;Add 3 paracetamol 650 and 2 amx 250&rdquo;
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                ✓ Auto-Cart
              </span>
            </div>
          </Motion.div>

          {/* RIGHT SIDE: Login Card + Quick Demo Access */}
          <Motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-6 w-full max-w-md mx-auto"
          >
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                  Sign in to apothecary
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Enter credentials or jump straight in with Quick Demo Access.
                </p>
              </div>

              {/* Quick Demo Access Cards */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Sparkles size={12} className="text-[var(--accent-dock)]" />
                  <span>Quick Demo Access (1-Click)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    whileHover={{ y: -1 }}
                    disabled={!!quickLoading || loading}
                    onClick={() => performLogin("demo@pharmly.com", "demo123", "demo")}
                    className="group p-3.5 rounded-2xl bg-[var(--accent-primary-soft)] hover:opacity-95 border border-[var(--accent-primary)]/25 text-left transition-all cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="w-7 h-7 rounded-lg bg-[var(--accent-primary)] text-[#FFFDF9] dark:text-[#121110] flex items-center justify-center">
                        {quickLoading === "demo" ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Zap size={14} />
                        )}
                      </span>
                      <ArrowRight
                        size={14}
                        className="text-[var(--accent-primary)] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                      />
                    </div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      Demo Sandbox
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Protected • Auto-resetting
                    </p>
                  </Motion.button>

                  <Motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    whileHover={{ y: -1 }}
                    disabled={!!quickLoading || loading}
                    onClick={() => performLogin("admin@gmail.com", "123456", "admin")}
                    className="group p-3.5 rounded-2xl bg-[var(--accent-sage-soft)] hover:opacity-95 border border-[var(--accent-sage)]/25 text-left transition-all cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="w-7 h-7 rounded-lg bg-[var(--accent-sage)] text-white flex items-center justify-center">
                        {quickLoading === "admin" ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <UserCheck size={14} />
                        )}
                      </span>
                      <ArrowRight
                        size={14}
                        className="text-[var(--accent-sage)] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                      />
                    </div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      Admin Demo
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Full CRUD &amp; catalog control
                    </p>
                  </Motion.button>
                </div>
              </div>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[var(--border-default)]" />
                <span className="px-3 text-[11px] font-medium text-[var(--text-muted)]">
                  or sign in manually
                </span>
                <div className="flex-grow border-t border-[var(--border-default)]" />
              </div>

              {/* Credential Form */}
              <form className="space-y-4" onSubmit={handleLogin}>
                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="demo@pharmly.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]/60 focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all min-h-[44px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]/60 focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all min-h-[44px]"
                  />
                </div>

                <TactileButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={!!quickLoading}
                  className="w-full"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </TactileButton>
              </form>

              <div className="pt-1 text-center text-[11px] text-[var(--text-muted)] font-mono">
                Demo: <span className="text-[var(--text-primary)] font-semibold">demo@pharmly.com</span> / <span className="text-[var(--text-primary)] font-semibold">demo123</span>
              </div>
            </div>
          </Motion.div>
        </div>
      </div>
    </div>
  );
};

export default Login;
