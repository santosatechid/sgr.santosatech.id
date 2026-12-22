"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import Loading from "@/components/common/loading";
import RoleGate from "@/components/common/roleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  type CompanyUpdateInput,
  useGetClient,
  useUpdateClient,
} from "@/hooks/clients/useClients";
import { ROLE_ADMIN } from "@/lib/roles";

type FormState = {
  name: string;
  email: string;
  phone: string;
  address: string;
  npwp: string;
  logoUrl: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  taxEnabled: boolean;
  taxPercent: string;
};

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  address: "",
  npwp: "",
  logoUrl: "/logo-sgr.png",
  bankName: "",
  bankAccountName: "",
  bankAccountNumber: "",
  taxEnabled: false,
  taxPercent: "11",
};

function CompanyContent() {
  const { data: company, isLoading } = useGetClient();
  const updateClient = useUpdateClient();
  const [form, setForm] = useState<FormState>(EMPTY);

  useEffect(() => {
    if (!company) return;
    setForm({
      name: company.name ?? "",
      email: company.email ?? "",
      phone: company.phone ?? "",
      address: company.address ?? "",
      npwp: company.npwp ?? "",
      logoUrl: company.logoUrl ?? "/logo-sgr.png",
      bankName: company.bankName ?? "",
      bankAccountName: company.bankAccountName ?? "",
      bankAccountNumber: company.bankAccountNumber ?? "",
      taxEnabled: company.taxEnabled,
      taxPercent: String(company.taxPercent ?? 11),
    });
  }, [company]);

  const update = (patch: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: CompanyUpdateInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      npwp: form.npwp.trim(),
      logoUrl: form.logoUrl.trim() || "/logo-sgr.png",
      bankName: form.bankName.trim(),
      bankAccountName: form.bankAccountName.trim(),
      bankAccountNumber: form.bankAccountNumber.trim(),
      taxEnabled: form.taxEnabled,
      taxPercent: Math.trunc(Number(form.taxPercent) || 0),
    };
    try {
      await updateClient.mutateAsync(payload);
      toast.success("Profil perusahaan disimpan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan profil.");
    }
  };

  if (isLoading) return <Loading />;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Profil Perusahaan</h1>
        <p className="text-[12.5px] font-medium text-[#5D6370]">
          Identitas aplikasi, invoice, surat jalan, pembayaran, dan PPN.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="space-y-5 rounded-[16px] border border-[#E3E5E9] bg-white p-5"
      >
        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={form.logoUrl || "/logo-sgr.png"}
            alt="Logo perusahaan"
            className="h-20 w-auto rounded border border-[#EFF0F3] bg-white p-2"
          />
          <div className="min-w-[220px] flex-1 space-y-1.5">
            <Label htmlFor="co-logo">URL / path logo</Label>
            <Input
              id="co-logo"
              value={form.logoUrl}
              onChange={(event) => update({ logoUrl: event.target.value })}
              placeholder="/logo-sgr.png"
            />
            <p className="text-[11px] text-[#5D6370]">
              Logo bawaan tersedia di /logo-sgr.png; logo tampil di login,
              invoice, dan surat jalan.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="co-name">Nama perusahaan</Label>
            <Input
              id="co-name"
              value={form.name}
              onChange={(event) => update({ name: event.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="co-email">Email</Label>
            <Input
              id="co-email"
              type="email"
              value={form.email}
              onChange={(event) => update({ email: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="co-phone">Telepon</Label>
            <Input
              id="co-phone"
              value={form.phone}
              onChange={(event) => update({ phone: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="co-npwp">NPWP</Label>
            <Input
              id="co-npwp"
              value={form.npwp}
              onChange={(event) => update({ npwp: event.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="co-address">Alamat</Label>
            <Textarea
              id="co-address"
              rows={2}
              value={form.address}
              onChange={(event) => update({ address: event.target.value })}
            />
          </div>
        </div>

        <div className="border-t border-[#EFF0F3] pt-4">
          <h2 className="mb-3 text-[14px] font-extrabold">Rekening Pembayaran</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="co-bank">Nama bank</Label>
              <Input
                id="co-bank"
                value={form.bankName}
                onChange={(event) => update({ bankName: event.target.value })}
                placeholder="BCA / BRI / Mandiri"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-bank-name">Atas nama</Label>
              <Input
                id="co-bank-name"
                value={form.bankAccountName}
                onChange={(event) => update({ bankAccountName: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-bank-no">Nomor rekening</Label>
              <Input
                id="co-bank-no"
                value={form.bankAccountNumber}
                onChange={(event) => update({ bankAccountNumber: event.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#EFF0F3] pt-4">
          <h2 className="mb-3 text-[14px] font-extrabold">PPN</h2>
          <div className="flex flex-wrap items-end gap-6">
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={form.taxEnabled}
                onCheckedChange={(checked) => update({ taxEnabled: checked })}
              />
              Aktifkan PPN pada transaksi
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="co-tax">Persentase PPN (%)</Label>
              <Input
                id="co-tax"
                type="number"
                min={0}
                max={100}
                value={form.taxPercent}
                onChange={(event) => update({ taxPercent: event.target.value })}
                className="w-28"
                disabled={!form.taxEnabled}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={updateClient.isPending}>
            {updateClient.isPending ? "Menyimpan..." : "Simpan Profil"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function CompanyPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN]}>
      <CompanyContent />
    </RoleGate>
  );
}
