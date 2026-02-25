import { useState } from "react";
import { useApiKeys, useAddApiKey, useDeleteApiKey } from "@/hooks/use-bot-api";
import { CyberCard } from "@/components/ui/cyber-card";
import { CyberButton } from "@/components/ui/cyber-button";
import { Key, Trash2, ShieldAlert } from "lucide-react";

export function ApiKeysPanel() {
  const { data: keys } = useApiKeys();
  const { mutate: addKey, isPending: isAdding } = useAddApiKey();
  const { mutate: deleteKey } = useDeleteApiKey();

  const [exchange, setExchange] = useState("BINANCE");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !apiSecret) return;
    
    addKey({ exchange, apiKey, apiSecret }, {
      onSuccess: () => {
        setApiKey("");
        setApiSecret("");
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Form */}
      <CyberCard title="AUTH_UPLINK" variant="green">
        <form onSubmit={handleSubmit} className="space-y-4 font-mono">
          <div className="flex items-center gap-2 mb-4 p-2 bg-[#00ff00]/10 border border-[#00ff00]/20 text-[#00ff00] text-xs">
            <ShieldAlert className="w-4 h-4" />
            <span>ENCRYPTED CHANNEL SECURED. ENTER CREDENTIALS.</span>
          </div>

          <div>
            <label className="block text-xs text-[#00ff00]/70 mb-1 uppercase">Target Node (Exchange)</label>
            <select 
              value={exchange}
              onChange={(e) => setExchange(e.target.value)}
              className="w-full bg-black/60 border border-[#00ff00]/50 text-white px-3 py-2 rounded-sm focus:outline-none focus:border-[#00ff00] focus:ring-1 focus:ring-[#00ff00] transition-all"
            >
              <option value="BINANCE">BINANCE</option>
              <option value="BYBIT">BYBIT</option>
              <option value="OKX">OKX</option>
              <option value="KRAKEN">KRAKEN</option>
            </select>
          </div>
          
          <div>
            <label className="block text-xs text-[#00ff00]/70 mb-1 uppercase">API Key (Public)</label>
            <input 
              type="text" 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full bg-black/60 border border-[#00ff00]/50 text-white px-3 py-2 rounded-sm focus:outline-none focus:border-[#00ff00] focus:ring-1 focus:ring-[#00ff00] transition-all font-mono text-sm placeholder:text-white/20"
            />
          </div>
          
          <div>
            <label className="block text-xs text-[#00ff00]/70 mb-1 uppercase">API Secret (Private)</label>
            <input 
              type="password" 
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              placeholder="********************************"
              className="w-full bg-black/60 border border-[#00ff00]/50 text-white px-3 py-2 rounded-sm focus:outline-none focus:border-[#00ff00] focus:ring-1 focus:ring-[#00ff00] transition-all font-mono text-sm placeholder:text-white/20"
            />
          </div>

          <CyberButton 
            type="submit" 
            variant="green" 
            className="w-full mt-4"
            disabled={isAdding || !apiKey || !apiSecret}
          >
            {isAdding ? "ENCRYPTING..." : "INJECT CREDENTIALS"}
          </CyberButton>
        </form>
      </CyberCard>

      {/* Keys List */}
      <CyberCard title="STORED_KEYS" variant="green">
        <div className="space-y-3">
          {keys?.map((key) => (
            <div key={key.id} className="p-3 border border-[#00ff00]/30 bg-black/40 flex justify-between items-center hover:bg-[#00ff00]/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#00ff00]/10 rounded-sm">
                  <Key className="w-4 h-4 neon-text-green" />
                </div>
                <div>
                  <div className="font-display font-bold text-white text-sm">{key.exchange}</div>
                  <div className="font-mono text-xs text-muted-foreground mt-0.5">
                    KEY: {key.apiKey.substring(0, 4)}...{key.apiKey.substring(key.apiKey.length - 4)}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => deleteKey(key.id)}
                className="p-2 text-muted-foreground hover:text-[#ff003c] transition-colors"
                title="Purge Key"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {(!keys || keys.length === 0) && (
            <div className="h-full flex flex-col items-center justify-center py-12 text-[#00ff00]/40">
              <Key className="w-8 h-8 mb-2 opacity-50" />
              <p className="font-mono text-sm text-center">NO CREDENTIALS FOUND<br/>SYSTEM ACCESS RESTRICTED</p>
            </div>
          )}
        </div>
      </CyberCard>
    </div>
  );
}
