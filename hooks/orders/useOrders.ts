"use client";

import { CACHE_STRATEGIES } from "@/app/providers";
import { apiGet, apiPost } from "@/lib/http/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type OrderItemRecord = {
  id: string;
  productId: string | null;
  productCode: string;
  productName: string;
  unit: string;
  qty: number;
  lengthM: number | null;
  unitPrice: number;
  discount: number;
  lineTotal: number;
};

export type OrderRecord = {
  id: string;
  clientId: string;
  invoiceNumber: string;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerAddress: string | null;
  note: string | null;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  createdByName: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  createdAt: string;
  customer?: { id: string; name: string; priceType: string } | null;
  items: OrderItemRecord[];
};

export type CreateOrderInput = {
  customerId?: string | null;
  customerName?: string | null;
  note?: string | null;
  paymentMethod: "cash" | "transfer";
  paidAmount: number;
  discount: number;
  items: {
    productId: string;
    qty: number;
    lengthM?: number | null;
    discount?: number;
  }[];
};

export type SalesReport = {
  from: string;
  to: string;
  totals: {
    revenue: number;
    orders: number;
    items: number;
    average: number;
    paid: number;
    receivable: number;
    profit: number;
  };
  daily: { key: string; label: string; orders: number; revenue: number }[];
  monthly: { key: string; label: string; orders: number; revenue: number }[];
  topProducts: { name: string; qty: number; revenue: number; profit: number }[];
  payments: {
    method: string;
    label: string;
    amount: number;
    paid: number;
    orders: number;
  }[];
  lowStock: {
    id: string;
    code: string;
    name: string;
    unit: string;
    stock: number;
    minStock: number;
  }[];
  receivables: {
    id: string;
    invoiceNumber: string;
    customerName: string | null;
    createdAt: string;
    total: number;
    paidAmount: number;
    due: number;
  }[];
  recent: {
    id: string;
    invoiceNumber: string;
    createdAt: string;
    customerName: string | null;
    paymentMethod: string;
    total: number;
    paidAmount: number;
    paymentStatus: string;
  }[];
};

const invalidateOrderQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["orders"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
  queryClient.invalidateQueries({ queryKey: ["report"] });
};

export const useGetOrders = (status = "all", paymentStatus = "all") =>
  useQuery({
    queryKey: ["orders", status, paymentStatus],
    queryFn: async () => {
      const res = await apiGet<OrderRecord[]>("/api/orders", {
        params: { status, paymentStatus },
      });
      return res.data;
    },
    ...CACHE_STRATEGIES.realtime,
  });

export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateOrderInput) => {
      const res = await apiPost<OrderRecord>("/api/orders", data);
      return res.data;
    },
    onSuccess: () => invalidateOrderQueries(queryClient),
  });
};

export const useCancelOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiPost<OrderRecord>(`/api/orders/${id}/cancel`);
      return res.data;
    },
    onSuccess: () => invalidateOrderQueries(queryClient),
  });
};

export const usePayOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: string;
      amount: number;
      paymentMethod: "cash" | "transfer";
    }) => {
      const { id, ...body } = data;
      const res = await apiPost<OrderRecord>(`/api/orders/${id}/pay`, body);
      return res.data;
    },
    onSuccess: () => invalidateOrderQueries(queryClient),
  });
};

export const useGetReport = (from: string, to: string) =>
  useQuery({
    queryKey: ["report", from, to],
    queryFn: async () => {
      const res = await apiGet<SalesReport>("/api/orders/reports", {
        params: { from, to },
      });
      return res.data;
    },
    ...CACHE_STRATEGIES.dynamic,
  });
