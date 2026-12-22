import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/components/States";

export default function ChangePasswordDialog({ triggerClassName }: { triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const change = useMutation({
    mutationFn: () =>
      apiPost<{ ok: boolean }>("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      }),
    onSuccess: () => {
      toast.success("Senha alterada com sucesso.");
      setOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error) => toast.error(errorMessage(error, "Não foi possível alterar a senha.")),
  });

  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;
  const valid =
    currentPassword.length > 0 && newPassword.length >= 8 && /[A-Za-z]/.test(newPassword) && /\d/.test(newPassword) && newPassword === confirmPassword;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        }
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className={triggerClassName} data-testid="change-password-btn">
            <KeyRound className="size-4" aria-hidden="true" /> Alterar senha
          </Button>
        }
      />
      <DialogContent data-testid="change-password-dialog">
        <DialogHeader>
          <DialogTitle>Alterar senha</DialogTitle>
          <DialogDescription>Informe a senha atual e escolha uma nova com no mínimo 8 caracteres, letras e números.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cp-current">Senha atual</Label>
            <Input
              id="cp-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              data-testid="change-password-current"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-new">Nova senha</Label>
            <Input
              id="cp-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              data-testid="change-password-new"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">Confirmar nova senha</Label>
            <Input
              id="cp-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              data-testid="change-password-confirm"
            />
            {mismatch ? <p className="text-xs text-destructive" role="alert">As senhas não coincidem.</p> : null}
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" data-testid="change-password-cancel">Cancelar</Button>} />
          <Button onClick={() => change.mutate()} disabled={!valid || change.isPending} data-testid="change-password-submit">
            {change.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Salvar senha
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
