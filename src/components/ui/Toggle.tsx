"use client";

import { cn } from "../../lib/utils";

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function Toggle({ checked, onChange, label, disabled, size = "md", className }: ToggleProps) {
  const track = size === "sm" ? "w-8 h-4" : "w-11 h-6";
  const thumb = size === "sm" ? "w-3 h-3 translate-x-0.5" : "w-5 h-5 translate-x-0.5";
  const thumbOn = size === "sm" ? "translate-x-4" : "translate-x-5";

  return (
    <label className={cn("inline-flex items-center gap-3 cursor-pointer select-none", disabled && "opacity-50 cursor-not-allowed", className)}>
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => !disabled && onChange(e.target.checked)}
          disabled={disabled}
        />
        <div
          className={cn(
            "rounded-full transition-colors duration-200",
            track,
            checked ? "bg-brand-600" : "bg-gray-300"
          )}
        />
        <div
          className={cn(
            "absolute top-0.5 rounded-full bg-white shadow transition-transform duration-200",
            thumb,
            checked && thumbOn
          )}
        />
      </div>
      {label && <span className="text-sm font-medium text-gray-700">{label}</span>}
    </label>
  );
}
