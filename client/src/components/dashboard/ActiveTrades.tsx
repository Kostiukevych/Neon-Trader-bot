import { useTrades, useStartTrade, useStopTrade } from "@/hooks/use-bot-api";
import { CyberCard } from "@/components/ui/cyber-card";
import { CyberButton } from "@/components/ui/cyber-button";
import { Play, Square, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function ActiveTrades() {
  const { data: trades, isLoading } = useTrades();
  const { mutate: startTrade, isPending: isStarting } = useStartTrade();
  const { mutate: stopTrade, isPending: isStopping } = useStopTrade();

  const handleStartRandomTrade = () => {
    // Generate a random pair for the demo
    const pairs = ["BTC/USDT", "ETH/USDT", "SOL/USDT", "ADA/USDT", "XRP/USDT"];
    const randomPair = pairs[Math.floor(Math.random() * pairs.length)];
    startTrade(randomPair);
  };

  return (
    <CyberCard title="ACTIVE_OPERATIONS" variant="default" className="border-white/20">
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-mono text-sm text-muted-foreground uppercase tracking-widest">
          Executing Algorithms
        </h4>
        <CyberButton 
          variant="cyan" 
          size="sm" 
          onClick={handleStartRandomTrade}
          disabled={isStarting}
          className="flex items-center gap-2"
        >
          {isStarting ? (
            <span className="animate-pulse">INITIALIZING...</span>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" /> СТАРТ АВТО-ТОРГОВЛИ
            </>
          )}
        </CyberButton>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="h-20 bg-white/5 animate-pulse rounded border border-white/10"></div>
        ) : (
          <AnimatePresence>
            {trades?.map((trade) => (
              <motion.div
                key={trade.id}
                initial={{ opacity: 0, height: 0, scale: 0.95 }}
                animate={{ opacity: 1, height: "auto", scale: 1 }}
                exit={{ opacity: 0, height: 0, scale: 0.95 }}
                className={`p-4 border-l-4 bg-black/40 rounded-r-sm hover-elevate flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                  trade.status === 'active' ? 'border-l-[#00ffff]' : 'border-l-[#ff003c]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-lg text-white">{trade.pair}</span>
                    {trade.status === 'active' ? (
                      <span className="px-2 py-0.5 text-[10px] bg-[#00ffff]/10 border border-[#00ffff]/30 neon-text-cyan rounded-sm uppercase">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] bg-[#ff003c]/10 border border-[#ff003c]/30 neon-text-red rounded-sm uppercase">
                        HALTED
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-xs text-muted-foreground mt-1">
                    ID: {trade.id.toString().padStart(6, '0')} | INIT: {new Date(trade.startTime || '').toLocaleTimeString()}
                  </div>
                </div>

                <div className="flex items-center gap-6 w-full md:w-auto">
                  <div className="flex flex-col items-end flex-1 md:flex-none">
                    <span className="font-mono text-[10px] text-muted-foreground uppercase">Profit/Loss</span>
                    <div className="flex items-center gap-1 neon-text-green font-bold text-lg">
                      <TrendingUp className="w-4 h-4" />
                      {trade.profit} USDT
                    </div>
                  </div>
                  
                  {trade.status === 'active' && (
                    <CyberButton 
                      variant="red" 
                      size="sm" 
                      onClick={() => stopTrade(trade.id)}
                      disabled={isStopping}
                    >
                      <Square className="w-3 h-3 fill-current mr-1 inline" /> СТОП
                    </CyberButton>
                  )}
                </div>
              </motion.div>
            ))}
            {(!trades || trades.length === 0) && (
              <div className="py-12 text-center border border-dashed border-white/20 rounded bg-white/5">
                <span className="font-mono text-muted-foreground">IDLE_STATE. AWAITING_COMMAND.</span>
              </div>
            )}
          </AnimatePresence>
        )}
      </div>
    </CyberCard>
  );
}
