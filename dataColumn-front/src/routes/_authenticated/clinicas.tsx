import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, LocateFixed, Loader2, Phone, Search, Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/PageHeading";
import { ClinicMap } from "@/components/ClinicMap";
import { searchClinics, type Clinic, type ClinicKind } from "@/lib/clinics.functions";
import type { Area } from "@/lib/clinics-query";
import { profileQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clinicas")({
  head: () => ({
    meta: [
      { title: "Clínicas e médicos de coluna — DataColumn" },
      { name: "description", content: "Encontre ortopedistas, neurocirurgiões e clínicas de coluna perto de você." },
      { property: "og:title", content: "Clínicas e médicos de coluna — DataColumn" },
      { property: "og:description", content: "Especialistas em coluna perto de você." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
  component: Clinicas,
});

const KINDS: { value: ClinicKind; label: string }[] = [
  { value: "ortopedista", label: "Ortopedista de coluna" },
  { value: "neurocirurgiao", label: "Neurocirurgião" },
  { value: "clinica", label: "Clínicas de coluna" },
  { value: "fisioterapia", label: "Fisioterapia" },
];

function Clinicas() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const search = useServerFn(searchClinics);
  const [kind, setKind] = useState<ClinicKind>("ortopedista");
  const [location, setLocation] = useState(
    [profile?.city, profile?.cep].filter(Boolean).join(" ") || "",
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const autoRan = useRef(false);
  // Área visível do mapa depois que o usuário o move. Nula após uma busca por texto ou localização.
  const [area, setArea] = useState<Area | null>(null);
  const [seguirMapa, setSeguirMapa] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const pedido = useRef(0);
  const timerMapa = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(
    async (opts: {
      kind: ClinicKind;
      coords: { lat: number; lng: number } | null;
      location: string;
      area?: Area | null;
    }) => {
      // Só a resposta do pedido mais recente vale; as anteriores são descartadas.
      const numero = ++pedido.current;
      const daArea = Boolean(opts.area);
      if (daArea) setAtualizando(true);
      else setLoading(true);
      try {
        const res = await search({
          data: {
            kind: opts.kind,
            lat: opts.coords?.lat ?? null,
            lng: opts.coords?.lng ?? null,
            location: opts.location || null,
            area: opts.area ?? null,
          },
        });
        if (numero !== pedido.current) return;
        setClinics(res.clinics);
        setSelected((atual) => (daArea && res.clinics.some((c) => c.id === atual) ? atual : null));
        setSearched(true);
      } catch (e) {
        if (numero === pedido.current) toast.error(e instanceof Error ? e.message : "Falha na busca.");
      } finally {
        if (numero === pedido.current) {
          setLoading(false);
          setAtualizando(false);
        }
      }
    },
    [search],
  );

  // O usuário parou de mexer no mapa: busca os especialistas da região visível.
  const aoMoverMapa = useCallback(
    (nova: Area) => {
      if (!seguirMapa || !searched) return;
      if (timerMapa.current) clearTimeout(timerMapa.current);
      timerMapa.current = setTimeout(() => {
        setArea(nova);
        void run({ kind, coords: null, location: "", area: nova });
      }, 700);
    },
    [seguirMapa, searched, kind, run],
  );

  useEffect(
    () => () => {
      if (timerMapa.current) clearTimeout(timerMapa.current);
    },
    [],
  );

  useEffect(() => {
    if (autoRan.current || !location) return;
    autoRan.current = true;
    void run({ kind, coords: null, location });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function useMyLocation() {
    if (!navigator.geolocation) { toast.error("Seu navegador não permite localização."); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(c);
        setArea(null);
        void run({ kind, coords: c, location: "" });
      },
      () => {
        setLoading(false);
        toast.error("Não conseguimos acessar sua localização. Digite sua cidade ou CEP.");
      },
      { timeout: 10000 },
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (timerMapa.current) clearTimeout(timerMapa.current);
    setCoords(null);
    setArea(null);
    void run({ kind, coords: null, location: location.trim() });
  }

  function changeKind(k: ClinicKind) {
    setKind(k);
    if (!searched) return;
    if (area) void run({ kind: k, coords: null, location: "", area });
    else void run({ kind: k, coords, location: coords ? "" : location.trim() });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Especialistas" title="Clínicas e médicos de coluna" />

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Cidade, bairro ou CEP"
            className="h-11 bg-card pl-10"
          />
        </div>
        <Button type="submit" variant="hero" size="lg" className="h-11" disabled={loading || !location.trim()}>
          Buscar
        </Button>
        <Button type="button" variant="outline" size="lg" className="h-11 rounded-full" onClick={useMyLocation} disabled={loading}>
          <LocateFixed /> Usar minha localização
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            onClick={() => changeKind(k.value)}
            className={cn(
              "rounded-full border border-border bg-card px-4 py-1.5 text-sm transition hover:border-primary/50",
              kind === k.value && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="order-2 lg:order-1">
          {searched && (
            <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={seguirMapa}
                  onChange={(e) => setSeguirMapa(e.target.checked)}
                  className="size-4 accent-[hsl(var(--primary))]"
                />
                Atualizar a lista ao mover o mapa
              </label>
              {atualizando && (
                <span className="flex items-center gap-1.5" role="status">
                  <Loader2 className="size-3.5 animate-spin" /> Atualizando…
                </span>
              )}
            </div>
          )}
          {loading ? (
            <div className="flex items-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Buscando especialistas…
            </div>
          ) : !searched ? (
            <p className="py-10 text-muted-foreground">Digite sua cidade ou CEP, ou use sua localização.</p>
          ) : clinics.length === 0 ? (
            <p className="py-10 text-muted-foreground">Nenhum resultado nesta região. Afaste ou mova o mapa para ampliar a busca.</p>
          ) : (
            <ul className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
              {clinics.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(c.id)}
                    className={cn(
                      "w-full rounded-2xl border border-border bg-card p-4 text-left shadow-soft transition hover:border-primary/40",
                      selected === c.id && "border-primary ring-1 ring-primary",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-sans font-semibold">{c.name}</h3>
                      {c.rating !== null && (
                        <span className="flex shrink-0 items-center gap-1 text-sm">
                          <Star className="size-3.5 fill-sev-leve text-sev-leve" />
                          {c.rating.toFixed(1)}
                          <span className="text-muted-foreground">({c.ratingCount ?? 0})</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{c.address}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      {c.openNow !== null && (
                        <span className={c.openNow ? "text-sev-normal" : "text-muted-foreground"}>
                          {c.openNow ? "Aberto agora" : "Fechado agora"}
                        </span>
                      )}
                      {c.phone && (
                        <a href={`tel:${c.phone}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-primary hover:underline">
                          <Phone className="size-3.5" /> {c.phone}
                        </a>
                      )}
                      {c.mapsUrl && (
                        <a href={c.mapsUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-primary hover:underline">
                          <ExternalLink className="size-3.5" /> Ver no Google Maps
                        </a>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="order-1 h-[360px] lg:order-2 lg:sticky lg:top-36 lg:h-[640px]">
          <ClinicMap
            clinics={clinics}
            center={coords}
            selectedId={selected}
            onSelect={setSelected}
            fit={!area}
            onAreaChange={aoMoverMapa}
          />
        </div>
      </div>
    </main>
  );
}
