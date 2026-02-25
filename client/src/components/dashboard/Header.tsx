import { useState } from "react";
import { CyberButton } from "@/components/ui/cyber-button";

export function Header() {
  const [activeTab, setActiveTab] = useState<"signal" | "trade">("trade");

  return (
    <header className="py-6 border-b border-[#00ffff]/20 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-20 bg-[#00ffff]/5 blur-[100px] pointer-events-none"></div>
      
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex-1">
          <h1 className="text-3xl md:text-5xl font-display font-black tracking-widest text-center md:text-left glitch-effect neon-text-cyan" data-text="CYBER_TRADER_OS">
            CYBER_TRADER_OS
          </h1>
          <p className="text-xs md:text-sm text-[#00ffff]/70 mt-2 text-center md:text-left font-mono uppercase tracking-widest">
            System Status: <span className="neon-text-green">ONLINE</span> | Secure Connection Established
          </p>
        </div>
        
        <div className="flex bg-black/40 p-1 rounded-sm border border-white/10">
          <button
            onClick={() => setActiveTab("signal")}
            className={`px-6 py-2 font-display text-sm md:text-base transition-all ${
              activeTab === "signal" 
                ? "bg-[#b026ff]/20 neon-text-purple border-b-2 border-[#b026ff]" 
                : "text-muted-foreground hover:text-white"
            }`}
          >
            СИГНАЛЬНЫЙ БОТ
          </button>
          <button
            onClick={() => setActiveTab("trade")}
            className={`px-6 py-2 font-display text-sm md:text-base transition-all ${
              activeTab === "trade" 
                ? "bg-[#00ffff]/20 neon-text-cyan border-b-2 border-[#00ffff]" 
                : "text-muted-foreground hover:text-white"
            }`}
          >
            ТОРГОВЫЙ БОТ
          </button>
        </div>
      </div>
    </header>
  );
}
