import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#161618] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-neon-indigo text-white hover:bg-neon-indigo/90 focus-visible:ring-neon-indigo",
        destructive:
          "bg-neon-rose text-white hover:bg-neon-rose/90 focus-visible:ring-neon-rose",
        outline:
          "border border-[rgb(55,55,60)] bg-transparent hover:bg-[rgb(35,35,38)] hover:text-white focus-visible:ring-[rgb(99,102,241)]",
        secondary:
          "bg-[rgb(35,35,38)] text-white hover:bg-[rgb(45,45,50)] focus-visible:ring-[rgb(55,55,60)]",
        ghost: "hover:bg-[rgb(35,35,38)] hover:text-white focus-visible:ring-[rgb(55,55,60)]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
