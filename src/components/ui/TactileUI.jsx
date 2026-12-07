import React from "react";
import { motion as Motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

export const TactileButton = ({
  variant = "secondary",
  size = "md",
  disabled = false,
  loading = false,
  children,
  onClick,
  type = "button",
  className = "",
  icon: Icon,
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center font-semibold rounded-xl transition-colors duration-150 select-none disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] cursor-pointer";

  const sizeStyles = {
    xs: "px-2.5 py-1.5 text-xs gap-1.5 min-h-[32px]",
    sm: "px-3 py-1.5 text-xs gap-1.5 min-h-[36px]",
    md: "px-4 py-2 text-sm gap-2 min-h-[40px]",
    lg: "px-5 py-2.5 text-sm gap-2 min-h-[46px]",
  };

  const variantStyles = {
    primary:
      "bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[#FFFDF9] dark:text-[#121110] shadow-[0_2px_10px_-2px_rgba(21,59,46,0.35)] border border-transparent",
    sage:
      "bg-[var(--accent-sage)] hover:opacity-95 text-white shadow-[0_2px_10px_-2px_rgba(45,122,94,0.35)] border border-transparent",
    dock:
      "bg-[var(--accent-dock)] hover:bg-[var(--accent-dock-hover)] text-white shadow-[0_4px_14px_-2px_rgba(217,84,47,0.45)] border border-transparent",
    secondary:
      "bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] shadow-2xs",
    ghost:
      "bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
    danger:
      "bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/50",
  };

  const iconSize = size === "xs" || size === "sm" ? 14 : 16;

  return (
    <Motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
      {...props}
    >
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin shrink-0" />
      ) : (
        Icon && <Icon size={iconSize} className="shrink-0" />
      )}
      {children}
    </Motion.button>
  );
};

export const TactileCard = ({ children, className = "", hover = false, onClick, ...props }) => {
  const Component = hover || onClick ? Motion.div : "div";
  const motionProps =
    hover || onClick
      ? {
          whileHover: { y: -2 },
          whileTap: onClick ? { scale: 0.99 } : undefined,
          transition: { type: "spring", stiffness: 400, damping: 28 },
        }
      : {};

  return (
    <Component
      onClick={onClick}
      className={cn(
        "rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] transition-colors duration-150",
        onClick && "cursor-pointer",
        className
      )}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
};

export const StatusPill = ({ variant = "stone", dot = false, children, className = "" }) => {
  const variants = {
    pine:
      "bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/20",
    sage:
      "bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border-[var(--accent-sage)]/25",
    amber:
      "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25",
    orange:
      "bg-orange-50 text-orange-800 border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/25",
    rose:
      "bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25",
    terracotta:
      "bg-[#FDF0EC] text-[#B84120] border-[#F6C8BA] dark:bg-[#F0643B]/15 dark:text-[#FCA990] dark:border-[#F0643B]/30",
    stone:
      "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-default)]",
  };

  const dotColors = {
    pine: "bg-[var(--accent-primary)]",
    sage: "bg-[var(--accent-sage)]",
    amber: "bg-amber-500",
    orange: "bg-orange-500",
    rose: "bg-rose-500",
    terracotta: "bg-[var(--accent-dock)]",
    stone: "bg-[var(--text-muted)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border leading-tight whitespace-nowrap",
        variants[variant] || variants.stone,
        className
      )}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColors[variant] || dotColors.stone)}
        />
      )}
      {children}
    </span>
  );
};

export const EmptyState = ({ icon: Icon, title, description, action, className = "" }) => {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-4",
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)] mb-3 shadow-2xs">
        {Icon && <Icon size={24} strokeWidth={1.75} />}
      </div>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      {description && (
        <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
