"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alertDialog";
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
import { useGetRoles } from "@/hooks/roles/useRoles";
import {
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
} from "@/hooks/users/useUsers";
import { getErrorMessage, type UserDataTypes } from "@/types";

export type UserData = UserDataTypes;

type FormState = {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  roleId: string;
  isActive: boolean;
};

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  roleId: "",
  isActive: true,
};

export function UserFormDialog({
  open,
  onOpenChange,
  editData,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editData?: UserData | null;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const { data: roles = [] } = useGetRoles();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const isSaving = createUser.isPending || updateUser.isPending;

  useEffect(() => {
    if (!open) return;
    setForm(
      editData
        ? {
            name: editData.name || "",
            email: editData.email || "",
            phone: editData.phone || "",
            password: "",
            confirmPassword: "",
            roleId: editData.roleId || "",
            isActive: editData.isActive ?? true,
          }
        : EMPTY_FORM,
    );
  }, [open, editData]);

  const update = (patch: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.roleId) {
      toast.error("Nama, email, dan role wajib diisi.");
      return;
    }
    if (!editData || form.password) {
      if (form.password.length < 8) {
        toast.error("Password minimal 8 karakter.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        toast.error("Konfirmasi password tidak sama.");
        return;
      }
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      roleId: form.roleId,
      isActive: form.isActive,
      ...(form.password ? { password: form.password } : {}),
    };

    try {
      if (editData) {
        await updateUser.mutateAsync({ id: editData.id, ...payload });
        toast.success("Pengguna berhasil diperbarui.");
      } else {
        await createUser.mutateAsync(payload);
        toast.success("Pengguna dibuat. Akun bisa langsung login.");
      }
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editData ? "Edit Pengguna" : "Tambah Pengguna"}</DialogTitle>
          <DialogDescription>
            Akun login dibuat langsung dari sini oleh Admin.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="user-name">Nama</Label>
            <Input
              id="user-name"
              value={form.name}
              onChange={(event) => update({ name: event.target.value })}
              placeholder="Nama lengkap"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="user-email">Email login</Label>
              <Input
                id="user-email"
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(event) => update({ email: event.target.value })}
                placeholder="email@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-phone">Telepon</Label>
              <Input
                id="user-phone"
                value={form.phone}
                onChange={(event) => update({ phone: event.target.value })}
                placeholder="Opsional"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="user-password">
                {editData ? "Password baru (opsional)" : "Password"}
              </Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update({ password: event.target.value })}
                placeholder={editData ? "Kosongkan jika tetap" : "Min. 8 karakter"}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-password-confirm">Konfirmasi password</Label>
              <Input
                id="user-password-confirm"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) => update({ confirmPassword: event.target.value })}
                placeholder="Ulangi password"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={form.roleId || "none"}
                onValueChange={(value) =>
                  update({ roleId: value === "none" ? "" : value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Pilih role</SelectItem>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => update({ isActive: event.target.checked })}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
              Aktif
            </label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteUserDialog({
  open,
  onOpenChange,
  userData,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userData: UserData | null;
  onSuccess: () => void;
}) {
  const deleteUser = useDeleteUser();

  const handleDelete = async () => {
    if (!userData) return;
    try {
      await deleteUser.mutateAsync(userData.id);
      toast.success("Pengguna dan akun login berhasil dihapus.");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus pengguna?</AlertDialogTitle>
          <AlertDialogDescription>
            Akun login, profil, dan sesi <strong>{userData?.name}</strong> akan
            dihapus permanen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void handleDelete()}
            disabled={deleteUser.isPending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {deleteUser.isPending ? "Menghapus..." : "Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
