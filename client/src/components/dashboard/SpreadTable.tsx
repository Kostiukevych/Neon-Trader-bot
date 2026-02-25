import { useSpreads } from "@/hooks/use-bot-api";
import { CyberCard } from "@/components/ui/cyber-card";
import { RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

export function SpreadTable({ realTimeData, isBotRunning }: { realTimeData: any[], isBotRunning: boolean }) {
  const { data: staticSpreads, isLoading } = useSpreads();
  const displayData = isBotRunning ? realTimeData : (staticSpreads || []);

  return (
    <CyberCard title="SPREAD_ANALYSIS_MATRIX" variant="purple">
      {!isBotRunning && !isLoading && (
         <div className="absolute top-2 right-2 px-2 py-0.5 text-[10px] border border-white/20 text-white/40 font-mono">
           SLEEP_MODE
         </div>
      )}
      {isLoading && !isBotRunning ? (
        <div className="flex justify-center items-center py-8">
          <RefreshCw className="w-6 h-6 text-[#b026ff] animate-spin" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead>
              <tr className="border-b border-[#b026ff]/30 text-[#b026ff]/80">
                <th className="py-3 px-4 font-normal">ПАРА (PAIR)</th>
                <th className="py-3 px-4 font-normal">БИРЖА 1 (NODE_A)</th>
                <th className="py-3 px-4 font-normal">БИРЖА 2 (NODE_B)</th>
                <th className="py-3 px-4 font-normal text-right">СПРЕД % (DELTA)</th>
              </tr>
            </thead>
            <tbody>
              {displayData.map((spread, i) => (
                <motion.tr 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={spread.id || spread.pair + i} 
                  className="border-b border-[#b026ff]/10 hover:bg-[#b026ff]/5 transition-colors"
                >
                  <td className="py-3 px-4 font-bold text-white">{spread.pair}</td>
                  <td className="py-3 px-4 text-[#00ffff]">{spread.exchange1}</td>
                  <td className="py-3 px-4 text-[#00ffff]">{spread.exchange2}</td>
                  <td className="py-3 px-4 text-right">
                    <span className="px-2 py-1 bg-[#00ff00]/10 border border-[#00ff00]/30 rounded-sm neon-text-green font-bold">
                      +{spread.spreadPercent || spread.spread}%
                    </span>
                  </td>
                </motion.tr>
              ))}
              {displayData.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#b026ff]/50">
                    {isBotRunning ? "WAITING FOR DATA..." : "SLEEPING. START BOT TO INITIALIZE."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </CyberCard>
  );
}
