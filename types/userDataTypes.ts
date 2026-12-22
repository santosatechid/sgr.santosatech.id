import { type RoleDataTypes } from "./rolesTypes";

export type UserDataTypes = {
  id: string;
  userId?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  roleId?: string | null;
  isActive?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  clientId?: string | null;
  user?: UserTypes | null;
  role?: RoleDataTypes | null;
};

export interface UserTypes {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  role?: string | null;
  clientId?: string | null;
  userData?: UserDataTypes | null;
}
