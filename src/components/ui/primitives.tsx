"use client";

import { cn } from "@/lib/utils";
import { ReactNode } from "react";

// --- Verdict Badge ---
type VerdictType = "GREENLIGHT" | "GO" | "FIX" | "KILL";

const verdictStyles: Record<VerdictType, string> = {
  GREENLIGHT: "bg-emerald-100 text-emerald-800 border-emerald-300",
  GO: "bg-blue-100 text-blue-800 border-blue-300",
  FIX: "bg-amber-100 text-amber-800 border-amber-300",
  KILL: "bg-red-100 text-red-800 border-red-300",
};

const verdictLabels: Record<VerdictType, string> = {
  GREENLIGHT: "🚀 GREENLIGHT",
  GO: "✅ GO",
  FIX: "⚠️ FIX",
  KILL: "❌ KILL",
};

export function VerdictBadge({
  type,
  size = "md",
}: {
  type: VerdictType;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-2 font-bold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-semibold",
        verdictStyles[type],
        sizeClasses[size]
      )}
    >
      {verdictLabels[type]}
    </span>
  );
}

// --- Score Ring ---
export function ScoreRing({
  score,
  size = 80,
}: {
  score: number;
  size?: number;
}) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80
      ? "#059669"
      : score >= 65
      ? "#0284c7"
      : score >= 50
      ? "#d97706"
      : "#dc2626";

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="6"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>
          {score}
        </span>
      </div>
    </div>
  );
}

// --- Dimension Bar ---
export function DimensionBar({
  label,
  labelZh,
  score,
  category,
}: {
  label: string;
  labelZh: string;
  score: number;
  category: "core" | "crossborder";
}) {
  const barColor =
    score >= 70
      ? "bg-emerald-500"
      : score >= 50
      ? "bg-amber-500"
      : "bg-red-500";

  return (
    <div className="mb-2">
      <div className="flex justify-between items-center mb-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-800">{labelZh}</span>
          <span className="text-xs text-gray-500">{label}</span>
          {category === "crossborder" && (
            <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">
              跨境
            </span>
          )}
        </div>
        <span className="text-sm font-bold tabular-nums" style={{ color: score >= 70 ? "#059669" : score >= 50 ? "#d97706" : "#dc2626" }}>
          {score}
        </span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-1000", barColor)}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

// --- Card ---
export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-gray-200 bg-white p-6 shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

// --- Button ---
export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  disabled,
  ...props
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const variants = {
    primary: "bg-brand-900 text-white hover:bg-brand-800",
    secondary: "bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-300",
    ghost: "text-gray-700 hover:bg-gray-100",
    danger: "bg-red-600 text-white hover:bg-red-700",
  };

  const sizes = {
    sm: "text-sm px-3 py-1.5",
    md: "text-base px-5 py-2.5",
    lg: "text-lg px-8 py-3.5",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
