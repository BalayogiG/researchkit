import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./utils";
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50",
  {
    variants: {
      variant: { default: "primary", outline: "border", ghost: "ghost" },
      size: { default: "px-4 py-2", icon: "size-10" },
    },
    defaultVariants: { variant: "outline", size: "default" },
  },
);
export function Button({
  asChild,
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const C = asChild ? Slot.Root : "button";
  return (
    <C className={cn(variants({ variant, size }), className)} {...props} />
  );
}
