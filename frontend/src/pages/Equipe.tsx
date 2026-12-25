import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, UserCog } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyBlock, ErrorBlock, LoadingBlock, errorMessage } from "@/components/States";

type TeamRole = "administrativo" | "comercial";
type TeamUser = { id: string; name: string; email: string; role: TeamRole; status: string; created_at: string };

const ROLE_TEXT: Record<TeamRole, string> = { administrativo: "Administrativo", comercial: "Comercial" };
const blankForm = { name: "", email: "", password: "", role: "comercial" as TeamRole, status: "ativo" };

export default function Equipe() {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TeamUser | null>(null);
  const [form, setForm] = useState(blankForm);

  const users = useQuery<TeamUser[]>({ queryKey: ["equipe-users"], queryFn: () => apiGet("/equipe/users"), retry: false });

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        const body: Record<string, string> = { name: form.name, email: form.email, role: form.role, status: form.status };
        if (form.password.trim()) body.password = form.password;
        return apiPatch<TeamUser>(`/equipe/users/${editing.id}`, body);
      }
      return apiPost<TeamUser>("/equipe/users", { name: form.name, email: form.email, password: form.password, role: form.role });
    },
    onSuccess: () => {
      toast.success(editing ? "Acesso atualizado." : "Acesso criado.");
      setOpen(false);
      cache.invalidateQueries({ queryKey: ["equipe-users"] });
    },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar o acesso.")),
  });

  const statusChange = useMutation({
    mutationFn: (user: TeamUser) => apiPatch(`/equipe/users/${user.id}`, { status: user.status === "ativo" ? "inativo" : "ativo" }),
    onSuccess: () => { toast.success("Situação do acesso atualizada."); cache.invalidateQueries({ queryKey: ["equipe-users"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const openDialog = (user?: TeamUser) => {
    setEditing(user ?? null);
    setForm(user ? { name: user.name, email: user.email, password: "", role: user.role, status: user.status } : blankForm);
    setOpen(true);
  };

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const passwordOk = editing ? !form.password.trim() || form.password.length >= 8 : form.password.length >= 8;
  const canSave = form.name.trim().length >= 2 && emailOk && passwordOk && !save.isPending;

  return (
    <AppShell title="Equipe" subtitle="Acessos internos do PontoFlow: área administrativa e área comercial. Esses usuários não veem dados de clientes.">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button onClick={() => openDialog()} data-testid="equipe-new-btn"><Plus /> Novo acesso</Button>
      </div>
      {users.isLoading ? <LoadingBlock label="Carregando equipe…" /> : users.isError ? <ErrorBlock label="Não foi possível carregar a equipe." /> : !users.data?.length ? (
        <EmptyBlock label="Nenhum acesso da equipe" hint="Crie o acesso do administrativo e o do comercial." />
      ) : (
        <Card className="p-0"><CardContent className="p-0"><Table>
          <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>E-mail</TableHead><TableHead>Área</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
          <TableBody>
            {users.data.map((u) => (
              <TableRow key={u.id}>
                <TableCell><div className="flex items-center gap-2 font-semibold"><UserCog className="size-4 text-muted-foreground" aria-hidden="true" />{u.name}</div></TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell><Badge variant="outline">{ROLE_TEXT[u.role]}</Badge></TableCell>
                <TableCell><Badge variant={u.status === "ativo" ? "secondary" : "outline"}>{u.status === "ativo" ? "Ativo" : "Inativo"}</Badge></TableCell>
                <TableCell><div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openDialog(u)} aria-label={`Editar ${u.name}`}><Pencil /></Button>
                  <Button size="sm" variant="outline" onClick={() => statusChange.mutate(u)}>{u.status === "ativo" ? "Desativar" : "Ativar"}</Button>
                </div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table></CardContent></Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar acesso" : "Novo acesso"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados do acesso. Deixe a senha vazia para manter a atual." : "A conta entra direto na área escolhida."}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-1.5"><Label htmlFor="equipe-name">Nome</Label><Input id="equipe-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="equipe-email">E-mail</Label><Input id="equipe-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="equipe-role">Área</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as TeamRole })}>
                  <SelectTrigger id="equipe-role" className="w-full"><SelectValue>{ROLE_TEXT[form.role]}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comercial">Comercial</SelectItem>
                    <SelectItem value="administrativo">Administrativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label htmlFor="equipe-password">{editing ? "Nova senha (opcional)" : "Senha"}</Label><Input id="equipe-password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Mínimo 8 caracteres" /></div>
            </div>
            {editing ? <div className="space-y-1.5">
              <Label htmlFor="equipe-status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger id="equipe-status" className="w-full"><SelectValue>{form.status === "ativo" ? "Ativo" : "Inativo"}</SelectValue></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div> : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button disabled={!canSave} onClick={() => save.mutate()} data-testid="equipe-save-btn">{editing ? "Salvar" : "Criar acesso"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
