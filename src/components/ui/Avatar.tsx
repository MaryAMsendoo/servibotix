import { cn, initials } from "../../lib/utils";

interface AvatarProps {
  name?: string;
  src?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-7 h-7 text-xs",
  md: "w-9 h-9 text-sm",
  lg: "w-12 h-12 text-base",
};

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name ?? "Avatar"}
        className={cn("rounded-full object-cover flex-shrink-0", SIZE_CLASSES[size], className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full bg-brand-100 text-brand-800 font-semibold flex items-center justify-center flex-shrink-0",
        SIZE_CLASSES[size],
        className
      )}
      aria-label={name}
    >
      {initials(name)}
    </div>
  );
}
