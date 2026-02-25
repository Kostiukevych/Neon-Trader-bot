import { useExchanges } from "@/hooks/use-bot-api";
import { CyberCard } from "@/components/ui/cyber-card";
import { Activity } from "lucide-react";
import { motion } from "framer-motion";

export function ExchangesList() {
  const { data: exchanges, isLoading, isError } = useExchanges();

  if (isLoading) {
    return (
      <CyberCard title="EXCHANGE_NODES" variant="cyan" className="animate-pulse">
        <div className="flex items-center gap-2 text-[#00ffff]">
          <Activity className="w-4 h-4 animate-spin" />
          <span className="font-mono text-sm">SCANNING NETWORK...</span>
        </div>
      </CyberCard>
    );
  }

  if (isError) {
    return (
      <CyberCard title="EXCHANGE_NODES" variant="red">
        <span className="font-mono text-sm neon-text-red">ERROR: FAILED TO CONNECT TO RELAYS</span>
      </CyberCard>
    );
  }

  return (
    <CyberCard title="EXCHANGE_NODES" variant="cyan">
      <div className="flex flex-wrap gap-3">
        {exchanges?.map((ex, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={ex.id}
            className="flex items-center gap-2 px-4 py-2 border border-[#00ffff]/30 bg-black/60 rounded-sm hover-elevate"
          >
            <span className="font-display font-bold text-[#00ffff] text-sm uppercase">{ex.name}</span>
            <div className="w-px h-4 bg-[#00ffff]/30 mx-1"></div>
            <div className="flex items-center gap-1.5">
              {ex.status === 'online' ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-[#00ff00] shadow-[0_0_8px_#00ff00] animate-pulse"></div>
                  <span className="font-mono text-xs neon-text-green">ONLINE</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-[#ff003c] shadow-[0_0_8px_#ff003c]"></div>
                  <span className="font-mono text-xs neon-text-red">OFFLINE</span>
                </>
              )}
            </div>
          </motion.div>
        ))}
        {(!exchanges || exchanges.length === 0) && (
          <span className="font-mono text-sm text-[#00ffff]/50">No exchange nodes detected.</span>
        )}
      </div>
    </CyberCard>
  );
}
