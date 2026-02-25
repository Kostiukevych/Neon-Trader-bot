import { ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CyberCardProps {
  children: ReactNode;
  className?: string;
  variant?: "cyan" | "purple" | "green" | "red" | "default";
  title?: string;
}

export function CyberCard({ children, className, variant = "default", title }: CyberCardProps) {
  const variantStyles = {
    default: "border-border bg-card",
    cyan: "neon-border-cyan bg-[#001a1a]/40",
    purple: "neon-border-purple bg-[#1a0033]/40",
    green: "neon-border-green bg-[#001a00]/40",
    red: "neon-border-red bg-[#330000]/40",
  };

  const textStyles = {
    default: "text-foreground",
    cyan: "neon-text-cyan",
    purple: "neon-text-purple",
    green: "neon-text-green",
    red: "neon-text-red",
  };

  return (
    <div className={cn(
      "relative border-2 rounded-sm backdrop-blur-sm overflow-hidden",
      variantStyles[variant],
      className
    )}>
      {/* Decorative corner accents */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-current opacity-50"></div>
      <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-current opacity-50"></div>
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-current opacity-50"></div>
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-current opacity-50"></div>
      
      {title && (
        <div className="px-4 py-2 border-b-2 border-current/20 bg-black/40">
          <h3 className={cn("font-display text-sm tracking-widest uppercase", textStyles[variant])}>
            {title}
          </h3>
        </div>
      )}
      
      <div className="p-4">
        {children}
      </div>
    </div>
  );
}
