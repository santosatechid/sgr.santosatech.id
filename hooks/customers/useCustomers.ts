"use client";

import { CACHE_STRATEGIES } from "@/app/providers";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type CustomerRecord = {
  id: string;
  clientId: string;
  name: string;
  phone: string | null;
  address: string | null;
  priceType: "eceran" | "proyek";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CustomerInput = {
  id?: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  priceType: "eceran" | "proyek";
  isActive: boolean;
};

export const useGetCustomers = () =>
  useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const res = await apiGet<CustomerRecord[]>("/api/customers");
      return res.data;
    },
    ...CACHE_STRATEGIES.dynamic,
  });

export const useCreateCustomer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CustomerInput) => {
      const res = await apiPost<CustomerRecord>("/api/customers", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CustomerInput) => {
      const res = await apiPut<CustomerRecord>("/api/customers", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiDelete("/api/customers", {
        body: JSON.stringify({ id }),
        headers: { "Content-Type": "application/json" },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
};
