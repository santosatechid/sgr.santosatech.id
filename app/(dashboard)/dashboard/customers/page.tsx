"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import RoleGate from "@/components/common/roleGate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type CustomerInput,
  type CustomerRecord,
  useCreateCustomer,
  useDeleteCustomer,
  useGetCustomers,
  useUpdateCustomer,
} from "@/hooks/customers/useCustomers";
import { useGetUserByIdBetterAuth } from "@/hooks/users/useUsersByIdBetterAuth";
import { ROLE_ADMIN, ROLE_KASIR } from "@/lib/roles";
import { useSession } from "@/services/auth/authClients";

type FormState = {
  id?: string;
  name: string;
  phone: string;
  address: string;
  priceType: "eceran" | "proyek";
  isActive: boolean;
};

const EMPTY_FORM: FormState = {
  name: "",
  phone: "",
  address: "",
  priceType: "eceran",
  isActive: true,
};

function CustomersContent() {
  const { data: session } = useSession();
  const { data: me } = useGetUserByIdBetterAuth(session?.user?.id ?? "");
  const { data: customers = [], isLoading } = useGetCustomers();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const isAdmin = me?.role?.name === ROLE_ADMIN;

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(query) ||
        (customer.phone ?? "").toLowerCase().includes(query),
    );
  }, [customers, search]);

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: CustomerInput = {
      id: form.id,
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      priceType: form.priceType,
      isActive: form.isActive,
    };
    try {
      if (form.id) {
        await updateCustomer.mutateAsync(payload);
        toast.success("Pelanggan diperbarui.");
      } else {
        await createCustomer.mutateAsync(payload);
        toast.success("Pelanggan ditambahkan.");
      }
      setFormOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan pelanggan.");
    }
  };

  const edit = (customer: CustomerRecord) => {
    setForm({
      id: customer.id,
      name: customer.name,
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      priceType: customer.priceType,
      isActive: customer.isActive,
    });
    setFormOpen(true);
  };

  const remove = async (customer: CustomerRecord) => {
    if (!window.confirm(`Hapus pelanggan ${customer.name}?`)) return;
    try {
      await deleteCustomer.mutateAsync(customer.id);
      toast.success("Pelanggan dihapus.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus pelanggan.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Pelanggan</h1>
          <p className="text-[12.5px] font-medium text-[#5D6370]">
            Data pelanggan eceran dan proyek.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari pelanggan..."
            className="h-9 w-56"
          />
          <Button
            type="button"
            className="h-9"
            onClick={() => {
              setForm(EMPTY_FORM);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah Pelanggan
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-[#E3E5E9] bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Telepon</TableHead>
              <TableHead>Alamat</TableHead>
              <TableHead>Tipe Harga</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-[#5D6370]">
                  {isLoading ? "Memuat..." : "Belum ada pelanggan."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="text-[12px] font-bold">{customer.name}</TableCell>
                  <TableCell className="text-[11.5px]">{customer.phone || "—"}</TableCell>
                  <TableCell className="max-w-[280px] truncate text-[11.5px]">
                    {customer.address || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={customer.priceType === "proyek" ? "default" : "secondary"}>
                      {customer.priceType === "proyek" ? "Proyek" : "Eceran"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[11.5px]">
                    {customer.isActive ? "Aktif" : "Nonaktif"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => edit(customer)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {isAdmin ? (
                        <Button type="button" variant="outline" size="sm" onClick={() => void remove(customer)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit Pelanggan" : "Tambah Pelanggan"}</DialogTitle>
            <DialogDescription>Data pelanggan dan tipe harga.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Nama</Label>
              <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-phone">Telepon</Label>
              <Input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-address">Alamat</Label>
              <Textarea id="c-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={3} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tipe harga</Label>
                <Select
                  value={form.priceType}
                  onValueChange={(value) => setForm({ ...form, priceType: value as "eceran" | "proyek" })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="eceran">Eceran</SelectItem>
                    <SelectItem value="proyek">Proyek</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
                Aktif
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
              <Button type="submit" disabled={createCustomer.isPending || updateCustomer.isPending}>
                {createCustomer.isPending || updateCustomer.isPending ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CustomersPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN, ROLE_KASIR]}>
      <CustomersContent />
    </RoleGate>
  );
}
