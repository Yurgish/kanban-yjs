import { cn } from "cn";
import type { ComponentProps } from "react";

interface AvatarProps extends ComponentProps<"span"> {
  name: string;
  color: string;
  /** Faded, for someone who is not online. */
  dimmed?: boolean;
  size?: "sm" | "md";
}

/** Initials on a colored circle; the full name is the tooltip and the label. */
export function Avatar({
  name,
  color,
  dimmed = false,
  size = "md",
  className,
  title,
  ...rest
}: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return (
    <span
      role="img"
      aria-label={title ?? name}
      title={title ?? name}
      style={{ backgroundColor: color }}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white",
        size === "md" ? "size-7 text-xs" : "size-5 text-[10px]",
        dimmed && "opacity-35 grayscale",
        className,
      )}
      {...rest}
    >
      {initials}
    </span>
  );
}
