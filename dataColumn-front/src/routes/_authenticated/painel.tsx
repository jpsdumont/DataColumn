import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronRight, Loader2, Plus, ScanLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/PageHeading";
import { ExcluirExameButton } from "@/components/ExcluirExameButton";
import { TriagemBadge } from "@/components/TriagemBadge";
import { profileQuery, scanImageQuery, scansQuery, type ScanRow } from "@/lib/queries";
import { regionLabel } from "@/lib/xray";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Meus exames — DataColumn" },
      { name: "description", content: "Histórico dos seus raios X de coluna analisados." },
      { property: "og:title", content: "Meus exames — DataColumn" },
      { property: "og:description", content: "Histórico dos seus raios X de coluna analisados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(scansQuery()),
      context.queryClient.ensureQueryData(profileQuery()),
    ]),
  component: Painel,
});

function Painel() {
  const { data: scans } = useSuspenseQuery(scansQuery());
  const { data: profile } = useSuspenseQuery(profileQuery());
  const firstName = profile?.full_name?.split(" ")[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Meus exames" title={firstName ? `Olá, ${firstName}` : "Seus exames"}>
        <Button asChild variant="hero" size="lg">
          <Link to="/enviar">
            <Plus /> Novo raio X
          </Link>
        </Button>
      </PageHeading>

      {scans.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-film-gradient p-10 text-center text-film-foreground sm:p-16">
          <ScanLine className="mx-auto size-10 text-glow" />
          <h2 className="mt-5 text-3xl">Nenhum exame ainda</h2>
          <p className="mx-auto mt-2 max-w-md text-film-muted">
            Envie a imagem do seu raio X de coluna para receber a primeira análise.
          </p>
          <Button asChild variant="glow" size="lg" className="mt-7">
            <Link to="/enviar">Enviar meu primeiro raio X</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scans.map((scan) => (
            <ScanCard key={scan.id} scan={scan} />
          ))}
        </ul>
      )}
    </main>
  );
}

function ScanCard({ scan }: { scan: ScanRow }) {
  const { data: url } = useQuery(scanImageQuery(scan.image_path));
  return (
    <li className="relative">
      <Link
        to="/resultado/$id"
        params={{ id: scan.id }}
        className="group flex h-full overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40"
      >
        <div className="w-28 shrink-0 bg-film">
          {url && <img src={url} alt="" loading="lazy" className="h-full w-full object-cover opacity-90" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <p className="label-mono text-muted-foreground">
            {format(new Date(scan.created_at), "dd MMM yyyy · HH:mm", { locale: ptBR })}
          </p>
          <p className="font-medium">{regionLabel(scan.region)}</p>
          <div className="mt-auto flex items-center justify-between">
            {scan.status === "done" && scan.result ? (
              <TriagemBadge grau={scan.result.grau_estimado} />
            ) : scan.status === "error" ? (
              <span className="text-sm text-destructive">Falhou</span>
            ) : (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Analisando
              </span>
            )}
            <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
          </div>
        </div>
      </Link>
      <ExcluirExameButton
        exame={{ id: scan.id, image_path: scan.image_path }}
        className="absolute right-2 top-2 size-8 bg-card/90 text-muted-foreground hover:text-destructive"
      />
    </li>
  );
}
