import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

// Fetch Exchanges
export function useExchanges() {
  return useQuery({
    queryKey: [api.exchanges.list.path],
    queryFn: async () => {
      const res = await fetch(api.exchanges.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch exchanges");
      return api.exchanges.list.responses[200].parse(await res.json());
    },
  });
}

// Fetch Spreads
export function useSpreads() {
  return useQuery({
    queryKey: [api.spreads.list.path],
    queryFn: async () => {
      const res = await fetch(api.spreads.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch spreads");
      return api.spreads.list.responses[200].parse(await res.json());
    },
  });
}

// Fetch Trades
export function useTrades() {
  return useQuery({
    queryKey: [api.trades.list.path],
    queryFn: async () => {
      const res = await fetch(api.trades.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch trades");
      return api.trades.list.responses[200].parse(await res.json());
    },
  });
}

// Start Trade (Dummy creation)
export function useStartTrade() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (pair: string) => {
      const data = { pair, status: "active", profit: "0" };
      const validated = api.trades.create.input.parse(data);
      
      const res = await fetch(api.trades.create.path, {
        method: api.trades.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to start trade");
      return api.trades.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.trades.list.path] });
      toast({
        title: "SYS.MSG: TRADE STARTED",
        description: "Auto-trading sequence initialized.",
        className: "border-[#00ffff] bg-black text-[#00ffff] font-mono",
      });
    },
    onError: (error) => {
      toast({
        title: "SYS.ERR: INITIALIZATION FAILED",
        description: error.message,
        variant: "destructive",
        className: "border-[#ff003c] bg-black text-[#ff003c] font-mono",
      });
    }
  });
}

// Stop Trade
export function useStopTrade() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const updates = { status: "stopped" };
      const validated = api.trades.update.input.parse(updates);
      const url = buildUrl(api.trades.update.path, { id });
      
      const res = await fetch(url, {
        method: api.trades.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to stop trade");
      return api.trades.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.trades.list.path] });
      toast({
        title: "SYS.MSG: TRADE HALTED",
        description: "Auto-trading sequence aborted.",
        className: "border-[#ff003c] bg-black text-[#ff003c] font-mono",
      });
    },
  });
}

// Fetch API Keys
export function useApiKeys() {
  return useQuery({
    queryKey: [api.apiKeys.list.path],
    queryFn: async () => {
      const res = await fetch(api.apiKeys.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch API keys");
      return api.apiKeys.list.responses[200].parse(await res.json());
    },
  });
}

// Add API Key
export function useAddApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.apiKeys.create.input>) => {
      const validated = api.apiKeys.create.input.parse(data);
      const res = await fetch(api.apiKeys.create.path, {
        method: api.apiKeys.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to add API key");
      return api.apiKeys.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.apiKeys.list.path] });
      toast({
        title: "SYS.MSG: KEY ACCEPTED",
        description: "Credentials securely stored.",
        className: "border-[#b026ff] bg-black text-[#b026ff] font-mono",
      });
    },
  });
}

export function useDeleteApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.apiKeys.delete.path, { id });
      const res = await fetch(url, {
        method: api.apiKeys.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete API key");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.apiKeys.list.path] });
      toast({
        title: "SYS.MSG: KEY PURGED",
        description: "Credentials removed from memory.",
        className: "border-[#b026ff] bg-black text-[#b026ff] font-mono",
      });
    },
  });
}
