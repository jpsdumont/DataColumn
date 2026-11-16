import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — DataColumn" },
      { name: "description", content: "Crie uma nova senha para sua conta DataColumn." },
      { property: "og:title", content: "Redefinir senha — DataColumn" },
      { property: "og:description", content: "Crie uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    if (password.length < 8) { toast.error("A senha precisa ter pelo menos 8 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error("Não foi possível atualizar a senha."); return; }
    toast.success("Senha atualizada!");
    navigate({ to: "/painel" });
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-center text-5xl">Nova senha</h1>
      {!ready ? (
        <p className="mt-6 text-center text-muted-foreground">
          Abra esta página pelo link enviado ao seu e-mail.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div className="space-y-1.5">
            <Label htmlFor="password">Nova senha</Label>
            <Input id="password" name="password" type="password" required autoComplete="new-password" />
          </div>
          <Button type="submit" variant="hero" className="h-10 w-full" disabled={busy}>
            Salvar nova senha
          </Button>
        </form>
      )}
    </main>
  );
}
