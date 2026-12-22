"use client";

import { CACHE_STRATEGIES } from "@/app/providers";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type ProductRecord = {
  id: string;
  clientId: string;
  code: string;
  name: string;
  roofType: string | null;
  brand: string | null;
  thickness: string | null;
  color: string | null;
  size: string | null;
  unit: string;
  purchasePrice: number;
  price: number;
  projectPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProductInput = {
  id?: string;
  code: string;
  name: string;
  roofType?: string | null;
  brand?: string | null;
  thickness?: string | null;
  color?: string | null;
  size?: string | null;
  unit: string;
  purchasePrice: number;
  price: number;
  projectPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
};

export const useGetProducts = () =>
  useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await apiGet<ProductRecord[]>("/api/products");
      return res.data;
    },
    ...CACHE_STRATEGIES.dynamic,
  });

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ProductInput) => {
      const res = await apiPost<ProductRecord>("/api/products", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ProductInput) => {
      const res = await apiPut<ProductRecord>("/api/products", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiDelete("/api/products", {
        body: JSON.stringify({ id }),
        headers: { "Content-Type": "application/json" },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useAdjustStock = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: string;
      mode: "in" | "out" | "set";
      amount: number;
    }) => {
      const res = await apiPost<ProductRecord>("/api/products/stock", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};
