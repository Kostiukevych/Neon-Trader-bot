import { Header } from "@/components/dashboard/Header";
import { ExchangesList } from "@/components/dashboard/ExchangesList";
import { SpreadTable } from "@/components/dashboard/SpreadTable";
import { ActiveTrades } from "@/components/dashboard/ActiveTrades";
import { ApiKeysPanel } from "@/components/dashboard/ApiKeysPanel";
import { motion } from "framer-motion";

export default function Dashboard() {
  return (
    <div className="min-h-screen scanlines relative pb-20">
      {/* Top ambient glow */}
      <div className="fixed top-[-20%] left-1/2 -translate-x-1/2 w-[80%] h-[40%] bg-[#00ffff]/5 blur-[120px] rounded-full pointer-events-none z-[-1]"></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 relative z-10">
        <Header />
        
        <main className="flex flex-col gap-8">
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <ExchangesList />
          </motion.section>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            <motion.section 
              className="xl:col-span-7"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <SpreadTable />
            </motion.section>

            <motion.section 
              className="xl:col-span-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <ActiveTrades />
            </motion.section>
          </div>

          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="pt-8 border-t border-white/10"
          >
            <ApiKeysPanel />
          </motion.section>
        </main>
      </div>

      {/* Decorative footer line */}
      <div className="fixed bottom-0 left-0 w-full h-1 bg-gradient-to-r from-[#00ffff] via-[#b026ff] to-[#00ff00] z-50"></div>
    </div>
  );
}
