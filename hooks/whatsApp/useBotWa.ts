"use client";

import { apiGet } from "@/lib/http/apiClient";
import { useQuery } from "@tanstack/react-query";

export type BotWaConnection = {
  connection: "success" | "error";
  state?: string;
  instance?: string;
  message?: string;
};

export const useGetConnectionBotWa = () => {
  return useQuery({
    queryKey: ["botwa-connection"],
    queryFn: async () => {
      const res = await apiGet<BotWaConnection>("/api/whatsapp/bulk/send");
      return res.data;
    },
    // Samakan dengan interval: remount/navigasi tidak menembak Evolution API
    // lagi, poll tetap jalan tiap 30s.
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
};
