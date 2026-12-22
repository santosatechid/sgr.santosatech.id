"use client";

import { CACHE_STRATEGIES } from "@/app/providers";
import { apiGet, apiPut } from "@/lib/http/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type CompanyRecord = {
  id: string;
  name: string;
  slug: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  npwp?: string | null;
  logoUrl?: string | null;
  taxEnabled: boolean;
  taxPercent: number;
  bankName?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  isActive: boolean;
};

export type CompanyUpdateInput = Partial<
  Pick<
    CompanyRecord,
    | "name"
    | "email"
    | "phone"
    | "address"
    | "npwp"
    | "logoUrl"
    | "taxEnabled"
    | "taxPercent"
    | "bankName"
    | "bankAccountName"
    | "bankAccountNumber"
  >
>;

export const useGetClient = () =>
  useQuery({
    queryKey: ["client"],
    queryFn: async () => {
      const res = await apiGet<CompanyRecord | null>("/api/clients");
      return res.data;
    },
    ...CACHE_STRATEGIES.dynamic,
  });

export const useUpdateClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CompanyUpdateInput) => {
      const res = await apiPut<CompanyRecord>("/api/clients", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client"] });
    },
  });
};
