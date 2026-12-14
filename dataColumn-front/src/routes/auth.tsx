import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GoogleIcon } from "@/components/GoogleIcon";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { buscarCep } from "@/lib/cep";
import { formatarCep, soDigitos } from "@/lib/perfil";

function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value, "http://x");
    if (!value.startsWith("/") && !value.startsWith("http")) return undefined;
    const path = url.pathname + url.search;
    return path.startsWith("/") && !path.startsWith("//") && path !== "/auth" ? path : undefined;
  } catch {
    return undefined;
  }
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => ({
    meta: [
      { title: "Entrar — DataColumn" },
      { name: "description", content: "Entre ou crie sua conta para analisar seu raio X de coluna." },
      { property: "og:title", content: "Entrar — DataColumn" },
      { property: "og:description", content: "Acesse sua conta de paciente no DataColumn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const REDIRECT_KEY = "vertebra:post-auth";

function AuthPage() {
  const { redirect } = Route.useSearch();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [cep, setCep] = useState("");
  const [cidade, setCidade] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState("");

  // Preenche a cidade quando o CEP chega a 8 dígitos. Descarta respostas antigas
  // se o usuário mudar o CEP no meio da consulta.
  useEffect(() => {
    setAvisoCep("");
    if (mode !== "criar" || soDigitos(cep).length !== 8) {
      setBuscandoCep(false);
      return;
    }
    const controle = new AbortController();
    setBuscandoCep(true);
    buscarCep(cep, { signal: controle.signal })
      .then((endereco) => {
        if (controle.signal.aborted) return;
        if (!endereco) {
          setAvisoCep("CEP não encontrado. Preencha a cidade manualmente.");
          return;
        }
        if (endereco.city) {
          setCidade(endereco.state ? `${endereco.city} - ${endereco.state}` : endereco.city);
        }
      })
      .catch(() => {
        if (!controle.signal.aborted) {
          setAvisoCep("Não foi possível consultar o CEP agora. Preencha a cidade manualmente.");
        }
      })
      .finally(() => {
        if (!controle.signal.aborted) setBuscandoCep(false);
      });
    return () => controle.abort();
  }, [cep, mode]);

  useEffect(() => {
    if (!session) return;
    const stored = sessionStorage.getItem(REDIRECT_KEY);
    sessionStorage.removeItem(REDIRECT_KEY);
    const target = redirect ?? safeRedirect(stored) ?? "/painel";
    navigate({ to: target, replace: true });
  }, [session, redirect, navigate]);

  async function handleGoogle() {
    if (redirect) sessionStorage.setItem(REDIRECT_KEY, redirect);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    if (error) toast.error("Não foi possível entrar com o Google.");
  }

  async function handleSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("Email not confirmed")
          ? "Confirme seu e-mail antes de entrar."
          : "E-mail ou senha incorretos.",
      );
    }
  }

  async function handleSignUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    if (password.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: String(form.get("full_name") ?? "").trim(),
          birth_date: String(form.get("birth_date") ?? ""),
          phone: String(form.get("phone") ?? "").trim(),
          city: String(form.get("city") ?? "").trim(),
          cep: String(form.get("cep") ?? "").trim(),
        },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("already") ? "Este e-mail já tem conta. Tente entrar." : error.message,
      );
      return;
    }
    setSentTo(email);
  }

  async function handleForgot() {
    const email = (document.getElementById("signin-email") as HTMLInputElement | null)?.value;
    if (!email) {
      toast.info("Digite seu e-mail no campo acima e clique de novo.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error("Não foi possível enviar o e-mail.");
    else toast.success("Enviamos um link para redefinir sua senha.");
  }

  if (sentTo) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <MailCheck className="mx-auto size-10 text-primary" />
        <h1 className="mt-6 text-4xl">Confira seu e-mail</h1>
        <p className="mt-3 text-muted-foreground">
          Enviamos um link de confirmação para <strong className="text-foreground">{sentTo}</strong>.
          Clique nele para ativar sua conta.
        </p>
        <Button variant="link" className="mt-6" onClick={() => setSentTo(null)}>
          Voltar
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="text-center text-5xl">{mode === "entrar" ? "Bem-vindo de volta" : "Crie sua conta"}</h1>
      <p className="mt-3 text-center text-muted-foreground">
        Área do paciente para análise de raio X de coluna.
      </p>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <Button variant="google" className="h-10 w-full rounded-full" onClick={handleGoogle}>
          <GoogleIcon />
          Continuar com o Google
        </Button>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="label-mono text-muted-foreground">ou com e-mail</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <Tabs value={mode} onValueChange={(v) => setMode(v as "entrar" | "criar")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="entrar">Entrar</TabsTrigger>
            <TabsTrigger value="criar">Criar conta</TabsTrigger>
          </TabsList>

          <TabsContent value="entrar">
            <form onSubmit={handleSignIn} className="mt-4 space-y-4">
              <Field id="signin-email" name="email" label="E-mail" type="email" required autoComplete="email" />
              <Field id="signin-password" name="password" label="Senha" type="password" required autoComplete="current-password" />
              <Button type="submit" variant="hero" className="h-10 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Entrar
              </Button>
              <button type="button" onClick={handleForgot} className="w-full text-center text-sm text-muted-foreground hover:text-foreground">
                Esqueci minha senha
              </button>
            </form>
          </TabsContent>

          <TabsContent value="criar">
            <form onSubmit={handleSignUp} className="mt-4 space-y-4">
              <Field id="full_name" name="full_name" label="Nome completo" required autoComplete="name" />
              <div className="grid grid-cols-2 gap-3">
                <Field id="birth_date" name="birth_date" label="Nascimento" type="date" required />
                <Field id="phone" name="phone" label="Telefone" type="tel" placeholder="(85) 90000-0000" autoComplete="tel" />
              </div>
              <div className="grid grid-cols-[1fr_8rem] gap-3">
                <Field id="city" name="city" label="Cidade" required placeholder="Fortaleza - CE" value={cidade} onChange={(e) => setCidade(e.target.value)} />
                <Field id="cep" name="cep" label="CEP" placeholder="60000-000" inputMode="numeric" autoComplete="postal-code" value={cep} onChange={(e) => setCep(formatarCep(e.target.value))} />
              </div>
              {buscandoCep && (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
                  <Loader2 className="size-3.5 animate-spin" /> Buscando cidade…
                </p>
              )}
              {avisoCep && !buscandoCep && (
                <p className="text-sm text-muted-foreground" role="status">{avisoCep}</p>
              )}
              <Field id="signup-email" name="email" label="E-mail" type="email" required autoComplete="email" />
              <Field id="signup-password" name="password" label="Senha (mín. 8 caracteres)" type="password" required autoComplete="new-password" />
              <Button type="submit" variant="hero" className="h-10 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} Criar conta
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function Field({ label, id, ...props }: { label: string; id: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}
