import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Loader2, Pencil, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeading } from "@/components/PageHeading";
import { supabase } from "@/integrations/supabase/client";
import { buscarCep } from "@/lib/cep";
import { profileQuery, type Profile } from "@/lib/queries";
import {
  ESTADOS,
  SEXOS,
  formatarCep,
  formatarCpf,
  soDigitos,
  validarPerfil,
  type DadosPerfil,
  type ErrosPerfil,
} from "@/lib/perfil";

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

const SELECT_CLASSE =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/** Converte a linha do banco (CPF e CEP só com dígitos) para o que aparece nos campos. */
function paraFormulario(p: Profile | null): DadosPerfil {
  return {
    full_name: p?.full_name ?? "",
    birth_date: p?.birth_date ?? "",
    phone: p?.phone ?? "",
    cpf: formatarCpf(p?.cpf),
    sex: p?.sex ?? "",
    cep: formatarCep(p?.cep),
    street: p?.street ?? "",
    street_number: p?.street_number ?? "",
    neighborhood: p?.neighborhood ?? "",
    city: p?.city ?? "",
    state: p?.state ?? "",
  };
}

const vazioParaNulo = (v: string) => v.trim() || null;

function Perfil() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();

  const [editando, setEditando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [valores, setValores] = useState<DadosPerfil>(() => paraFormulario(profile));
  const [erros, setErros] = useState<ErrosPerfil>({});
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState("");
  const controleCep = useRef<AbortController | null>(null);
  const primeiroCampo = useRef<HTMLInputElement>(null);
  const botaoEditar = useRef<HTMLButtonElement>(null);

  // Ressincroniza com o valor salvo, mas só fora da edição para não apagar o que o usuário digita.
  useEffect(() => {
    if (!editando) setValores(paraFormulario(profile));
  }, [profile, editando]);

  // Busca o endereço quando o CEP chega a 8 dígitos. Só roda durante a edição e descarta
  // respostas antigas se o usuário mudar o CEP no meio da consulta.
  useEffect(() => {
    controleCep.current?.abort();
    setAvisoCep("");
    if (!editando || soDigitos(valores.cep).length !== 8) {
      setBuscandoCep(false);
      return;
    }
    const controle = new AbortController();
    controleCep.current = controle;
    setBuscandoCep(true);
    buscarCep(valores.cep, { signal: controle.signal })
      .then((endereco) => {
        if (controle.signal.aborted) return;
        if (!endereco) {
          setAvisoCep("CEP não encontrado. Preencha o endereço manualmente.");
          return;
        }
        setValores((atual) => ({
          ...atual,
          street: endereco.street || atual.street,
          neighborhood: endereco.neighborhood || atual.neighborhood,
          city: endereco.city || atual.city,
          state: endereco.state || atual.state,
        }));
        setErros((atual) => {
          const resto = { ...atual };
          for (const campo of ["street", "neighborhood", "city", "state"] as const) {
            delete resto[campo];
          }
          return resto;
        });
        if (!endereco.street || !endereco.neighborhood) {
          setAvisoCep("Este CEP não informa rua ou bairro. Complete manualmente.");
        }
      })
      .catch(() => {
        if (!controle.signal.aborted)
          setAvisoCep("Não foi possível consultar o CEP agora. Preencha manualmente.");
      })
      .finally(() => {
        if (!controle.signal.aborted) setBuscandoCep(false);
      });
    return () => controle.abort();
  }, [valores.cep, editando]);

  function alterar<K extends keyof DadosPerfil>(campo: K, valor: DadosPerfil[K]) {
    setValores((atual) => ({ ...atual, [campo]: valor }));
    setErros((atual) => ({ ...atual, [campo]: undefined }));
  }

  function entrarEdicao() {
    setValores(paraFormulario(profile));
    setErros({});
    setEditando(true);
    setTimeout(() => primeiroCampo.current?.focus(), 0);
  }

  function cancelar() {
    setValores(paraFormulario(profile));
    setErros({});
    setEditando(false);
    setTimeout(() => botaoEditar.current?.focus(), 0);
  }

  async function confirmar() {
    const encontrados = validarPerfil(valores);
    if (Object.keys(encontrados).length > 0) {
      setErros(encontrados);
      toast.error("Corrija os campos destacados.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: vazioParaNulo(valores.full_name),
      birth_date: vazioParaNulo(valores.birth_date),
      phone: vazioParaNulo(valores.phone),
      cpf: vazioParaNulo(soDigitos(valores.cpf)),
      sex: vazioParaNulo(valores.sex),
      cep: vazioParaNulo(soDigitos(valores.cep)),
      street: vazioParaNulo(valores.street),
      street_number: vazioParaNulo(valores.street_number),
      neighborhood: vazioParaNulo(valores.neighborhood),
      city: vazioParaNulo(valores.city),
      state: vazioParaNulo(valores.state),
    });
    setBusy(false);
    if (error) {
      toast.error(
        "Não foi possível salvar. Se o erro persistir, a atualização do banco ainda não foi aplicada.",
      );
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
    setEditando(false);
    toast.success("Perfil atualizado.");
    setTimeout(() => botaoEditar.current?.focus(), 0);
  }

  function aoTeclar(e: KeyboardEvent<HTMLFormElement>) {
    if (!editando) return;
    if (e.key === "Escape") {
      e.preventDefault();
      cancelar();
    } else if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "SELECT") {
      e.preventDefault();
      void confirmar();
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Meu perfil" title="Seus dados" />
      <form
        onSubmit={(e) => e.preventDefault()}
        onKeyDown={aoTeclar}
        className="mt-8 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {editando
              ? "Editando. Enter confirma e Esc cancela."
              : "Seus dados estão protegidos contra edição."}
          </p>
          <div className="flex gap-2">
            {editando ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={cancelar}
                  disabled={busy}
                  aria-label="Cancelar edição"
                  title="Cancelar"
                >
                  <Undo2 />
                </Button>
                <Button
                  type="button"
                  variant="hero"
                  size="icon"
                  onClick={() => void confirmar()}
                  disabled={busy}
                  aria-label="Confirmar e salvar"
                  title="Salvar"
                >
                  {busy ? <Loader2 className="animate-spin" /> : <Check />}
                </Button>
              </>
            ) : (
              <Button
                ref={botaoEditar}
                type="button"
                variant="outline"
                size="icon"
                onClick={entrarEdicao}
                aria-label="Editar dados"
                title="Editar"
              >
                <Pencil />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" value={user.email ?? ""} disabled />
        </div>

        <Campo
          id="full_name"
          label="Nome completo"
          value={valores.full_name}
          onChange={(v) => alterar("full_name", v)}
          disabled={!editando}
          erro={erros.full_name}
          inputRef={primeiroCampo}
          autoComplete="name"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            id="cpf"
            label="CPF"
            value={valores.cpf}
            onChange={(v) => alterar("cpf", formatarCpf(v))}
            disabled={!editando}
            erro={erros.cpf}
            inputMode="numeric"
            placeholder="000.000.000-00"
          />
          <div className="space-y-1.5">
            <Label htmlFor="sex">Sexo</Label>
            <select
              id="sex"
              value={valores.sex}
              onChange={(e) => alterar("sex", e.target.value)}
              disabled={!editando}
              className={SELECT_CLASSE}
              aria-invalid={Boolean(erros.sex)}
            >
              <option value="">Não informado</option>
              {SEXOS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <Erro texto={erros.sex} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            id="birth_date"
            label="Data de nascimento"
            type="date"
            value={valores.birth_date}
            onChange={(v) => alterar("birth_date", v)}
            disabled={!editando}
            erro={erros.birth_date}
          />
          <Campo
            id="phone"
            label="Telefone"
            type="tel"
            value={valores.phone}
            onChange={(v) => alterar("phone", v)}
            disabled={!editando}
            erro={erros.phone}
            placeholder="(85) 99999-9999"
            autoComplete="tel"
          />
        </div>

        <div className="space-y-1.5 sm:max-w-[12rem]">
          <Campo
            id="cep"
            label="CEP"
            value={valores.cep}
            onChange={(v) => alterar("cep", formatarCep(v))}
            disabled={!editando}
            erro={erros.cep}
            inputMode="numeric"
            placeholder="60000-000"
            autoComplete="postal-code"
          />
          {buscandoCep && (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
              <Loader2 className="size-3.5 animate-spin" /> Buscando endereço…
            </p>
          )}
          {avisoCep && !buscandoCep && (
            <p className="text-sm text-muted-foreground" role="status">
              {avisoCep}
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <Campo
            id="street"
            label="Rua"
            value={valores.street}
            onChange={(v) => alterar("street", v)}
            disabled={!editando}
            erro={erros.street}
            autoComplete="address-line1"
          />
          <Campo
            id="street_number"
            label="Número"
            value={valores.street_number}
            onChange={(v) => alterar("street_number", v)}
            disabled={!editando}
            erro={erros.street_number}
          />
        </div>

        <Campo
          id="neighborhood"
          label="Bairro"
          value={valores.neighborhood}
          onChange={(v) => alterar("neighborhood", v)}
          disabled={!editando}
          erro={erros.neighborhood}
        />

        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <Campo
            id="city"
            label="Cidade"
            value={valores.city}
            onChange={(v) => alterar("city", v)}
            disabled={!editando}
            erro={erros.city}
            autoComplete="address-level2"
          />
          <div className="space-y-1.5">
            <Label htmlFor="state">Estado</Label>
            <select
              id="state"
              value={valores.state}
              onChange={(e) => alterar("state", e.target.value)}
              disabled={!editando}
              className={SELECT_CLASSE}
              aria-invalid={Boolean(erros.state)}
            >
              <option value="">UF</option>
              {ESTADOS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
            <Erro texto={erros.state} />
          </div>
        </div>
      </form>
    </main>
  );
}

function Erro({ texto }: { texto?: string | undefined }) {
  return texto ? (
    <p role="alert" className="text-sm text-destructive">
      {texto}
    </p>
  ) : null;
}

type CampoProps = Omit<React.ComponentProps<typeof Input>, "onChange" | "value" | "id"> & {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  erro?: string | undefined;
  inputRef?: React.Ref<HTMLInputElement>;
};

function Campo({ id, label, value, onChange, erro, inputRef, ...props }: CampoProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(erro)}
        aria-describedby={erro ? `${id}-erro` : undefined}
        {...props}
      />
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}
