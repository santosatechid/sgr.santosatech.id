export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  paid: "Lunas",
  partial: "DP / Sebagian",
  unpaid: "Belum bayar",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cash: "Tunai",
  transfer: "Transfer",
};
