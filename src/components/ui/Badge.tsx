import { cn } from "../../lib/utils";

type BadgeVariant = "success" | "danger" | "warning" | "info" | "brand" | "default";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20",
  danger:  "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20",
  warning: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  info:    "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20",
  brand:   "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-600/20",
  default: "bg-gray-50 text-gray-600 ring-1 ring-inset ring-gray-500/20",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-green-500",
  danger:  "bg-red-500",
  warning: "bg-amber-500",
  info:    "bg-blue-500",
  brand:   "bg-brand-500",
  default: "bg-gray-400",
};

export function Badge({ variant = "default", children, className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {dot && (
        <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", DOT_CLASSES[variant])} />
      )}
      {children}
    </span>
  );
}
