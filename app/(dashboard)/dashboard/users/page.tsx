"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import Loading from "@/components/common/loading";
import RoleGate from "@/components/common/roleGate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DeleteUserDialog,
  type UserData,
  UserFormDialog,
} from "@/components/users/userDialogs";
import { useGetRoles } from "@/hooks/roles/useRoles";
import { useGetUsers } from "@/hooks/users/useUsers";
import { ROLE_ADMIN } from "@/lib/roles";

function UsersContent() {
  const { data: users = [], isLoading, refetch } = useGetUsers();
  const { data: roles = [] } = useGetRoles();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected, setSelected] = useState<UserData | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.roleId === roleFilter;
      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query);
      return matchesRole && matchesSearch;
    });
  }, [users, search, roleFilter]);

  if (isLoading) return <Loading />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.5px]">Pengguna</h1>
          <p className="text-[12.5px] font-medium text-[#5D6370]">
            Akun karyawan dan role akses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari pengguna..."
            className="h-9 w-56"
          />
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua role</SelectItem>
              {roles.map((role) => (
                <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" className="h-9" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah Pengguna
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-[#E3E5E9] bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Telepon</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-[#5D6370]">
                  Tidak ada pengguna yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="text-[12px] font-bold">{user.name}</TableCell>
                  <TableCell className="text-[11.5px]">{user.email || "—"}</TableCell>
                  <TableCell className="text-[11.5px]">{user.phone || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={user.role?.name === ROLE_ADMIN ? "default" : "secondary"}>
                      {user.role?.name ?? "—"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[11.5px]">
                    {user.isActive ? "Aktif" : "Nonaktif"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelected(user);
                          setEditOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelected(user);
                          setDeleteOpen(true);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <UserFormDialog open={createOpen} onOpenChange={setCreateOpen} onSuccess={refetch} />
      <UserFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editData={selected}
        onSuccess={refetch}
      />
      <DeleteUserDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        userData={selected}
        onSuccess={refetch}
      />
    </div>
  );
}

export default function UsersPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN]}>
      <UsersContent />
    </RoleGate>
  );
}
