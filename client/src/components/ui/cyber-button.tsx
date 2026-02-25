import { ReactNode, ButtonHTMLAttributes } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CyberButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "cyan" | "purple" | "green" | "red";
  size?: "sm" | "md" | "lg";
}

export function CyberButton({ 
  children, 
  className, 
  variant = "cyan", 
  size = "md",
  disabled,
  ...props 
}: CyberButtonProps) {
  const variantStyles = {
    cyan: "border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff]/10 shadow-[0_0_10px_rgba(0,255,255,0.2)] hover:shadow-[0_0_15px_rgba(0,255,255,0.4)]",
    purple: "border-[#b026ff] text-[#b026ff] hover:bg-[#b026ff]/10 shadow-[0_0_10px_rgba(176,38,255,0.2)] hover:shadow-[0_0_15px_rgba(176,38,255,0.4)]",
    green: "border-[#00ff00] text-[#00ff00] hover:bg-[#00ff00]/10 shadow-[0_0_10px_rgba(0,255,0,0.2)] hover:shadow-[0_0_15px_rgba(0,255,0,0.4)]",
    red: "border-[#ff003c] text-[#ff003c] hover:bg-[#ff003c]/10 shadow-[0_0_10px_rgba(255,0,60,0.2)] hover:shadow-[0_0_15px_rgba(255,0,60,0.4)]",
  };

  const sizes = {
    sm: "px-3 py-1 text-xs",
    md: "px-6 py-2 text-sm",
    lg: "px-8 py-3 text-base",
  };

  return (
    <button
      className={cn(
        "relative font-display font-bold uppercase tracking-wider border-2 rounded-sm transition-all duration-300",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:shadow-none",
        "active:scale-[0.98]",
        "hover-elevate", // Applies the requested hover-elevate utility
        variantStyles[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      <span className="relative z-10">{children}</span>
      {/* Decorative scanline overlay on button */}
      <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20"></div>
    </button>
  );
}
