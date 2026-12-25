import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { Me, Role } from "@/lib/types";

export function useMe() {
  return useQuery<Me>({ queryKey: ["me"], queryFn: () => apiGet<Me>("/auth/me"), retry: false, staleTime: 30_000 });
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Administrador",
  admin: "Administrador da Empresa",
  gestor: "Gestor",
  funcionario: "Funcionário",
  administrativo: "Administrativo",
  comercial: "Comercial",
};

export const MANAGER_ROLES: Role[] = ["super_admin", "admin", "gestor"];
export function isManager(role: Role | undefined): boolean { return !!role && MANAGER_ROLES.includes(role); }

export function homeFor(role: Role | undefined): string {
  if (!role) return "/login";
  if (role === "funcionario") return "/ponto";
  if (role === "super_admin") return "/saas";
  if (role === "administrativo") return "/administrativo";
  if (role === "comercial") return "/comercial";
  return "/painel";
}
