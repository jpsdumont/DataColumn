import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeading } from "@/components/PageHeading";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — DataColumn" },
      { name: "description", content: "Seus dados de paciente no DataColumn." },
      { property: "og:title", content: "Meu perfil — DataColumn" },
      { property: "og:description", content: "Seus dados de paciente no DataColumn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
  component: Perfil,
});

function Perfil() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const val = (k: string) => String(f.get(k) ?? "").trim() || null;
    setBusy(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: val("full_name"),
      birth_date: val("birth_date"),
      phone: val("phone"),
      city: val("city"),
      cep: val("cep"),
    });
    setBusy(false);
    if (error) { toast.error("Não foi possível salvar."); return; }
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Perfil atualizado.");
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Meu perfil" title="Seus dados" />
      <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <div className="space-y-1.5">
          <Label>E-mail</Label>
          <Input value={user.email ?? ""} disabled />
        </div>
        <F id="full_name" label="Nome completo" defaultValue={profile?.full_name ?? ""} />
        <div className="grid gap-5 sm:grid-cols-2">
          <F id="birth_date" label="Data de nascimento" type="date" defaultValue={profile?.birth_date ?? ""} />
          <F id="phone" label="Telefone" type="tel" defaultValue={profile?.phone ?? ""} />
        </div>
        <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
          <F id="city" label="Cidade" defaultValue={profile?.city ?? ""} />
          <F id="cep" label="CEP" defaultValue={profile?.cep ?? ""} />
        </div>
        <Button type="submit" variant="hero" size="lg" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Salvar
        </Button>
      </form>
    </main>
  );
}

function F({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...props} />
    </div>
  );
}
