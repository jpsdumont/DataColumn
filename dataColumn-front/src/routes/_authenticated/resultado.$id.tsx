import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, ArrowLeft, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ExcluirExameButton } from "@/components/ExcluirExameButton";
import { TriagemBadge } from "@/components/TriagemBadge";
import { supabase } from "@/integrations/supabase/client";
import { analyzeScan } from "@/lib/scans.functions";
import { scanImageQuery, scanQuery, type ScanRow } from "@/lib/queries";
import { GRAU_DESCRICAO, explicacaoDeTriagem, motivoDeRevisao, type TriagemResultado } from "@/lib/triagem";
import { regionLabel } from "@/lib/xray";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/resultado/$id")({
  head: () => ({
    meta: [
      { title: "Resultado da análise — DataColumn" },
      { name: "description", content: "Relatório detalhado da análise do seu raio X de coluna." },
      { property: "og:title", content: "Resultado da análise — DataColumn" },
      { property: "og:description", content: "Relatório detalhado da análise do seu raio X de coluna." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    const scan = await context.queryClient.ensureQueryData(scanQuery(params.id));
    if (!scan) throw notFound();
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-4xl">Exame não encontrado</h1>
      <Button asChild variant="link" className="mt-4">
        <Link to="/painel">Ver meus exames</Link>
      </Button>
    </main>
  ),
  component: Resultado,
});

function Resultado() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const analyze = useServerFn(analyzeScan);
  const started = useRef(false);
  const [running, setRunning] = useState(false);

  const { data: scan } = useSuspenseQuery({
    ...scanQuery(id),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === "pending" || s === "processing" ? 4000 : false;
    },
  });
  const { data: imageUrl } = useQuery({ ...scanImageQuery(scan!.image_path), enabled: !!scan });

  async function run() {
    setRunning(true);
    try {
      await analyze({ data: { scanId: id } });
    } catch {
      // the scan row carries the error message
    } finally {
      setRunning(false);
      await queryClient.invalidateQueries({ queryKey: ["scans"] });
    }
  }

  async function cancelar() {
    await supabase
      .from("scans")
      .update({ status: "error", error: "Análise cancelada pelo usuário." })
      .eq("id", id);
    await queryClient.invalidateQueries({ queryKey: ["scans"] });
  }

  useEffect(() => {
    if (scan?.status === "pending" && !started.current) {
      started.current = true;
      void run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan?.status]);

  if (!scan) return null;
  const inProgress = running || scan.status === "pending" || scan.status === "processing";
  // "processing" sem chamada em andamento neste navegador: a tentativa anterior foi interrompida.
  const travado = scan.status === "processing" && !running;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/painel" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Meus exames
        </Link>
        <ExcluirExameButton
          exame={{ id: scan.id, image_path: scan.image_path }}
          aoExcluir={() => void navigate({ to: "/painel", replace: true })}
        >
          Excluir exame
        </ExcluirExameButton>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr]">
        <aside className="lg:sticky lg:top-36 lg:self-start">
          <div className="relative overflow-hidden rounded-3xl border border-film-border bg-film">
            {imageUrl ? (
              <ImagemComPontos src={imageUrl} vertebras={scan.result?.vertebras ?? []} />
            ) : (
              <div className="aspect-[4/5]" />
            )}
            {inProgress && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-12 animate-scan bg-gradient-to-b from-transparent via-glow/50 to-transparent" />
            )}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Meta label="Enviado em" value={format(new Date(scan.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })} />
            <Meta label="Região" value={regionLabel(scan.region)} />
          </dl>
          {scan.notes && (
            <p className="mt-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground">“{scan.notes}”</p>
          )}
        </aside>

        <section>
          {inProgress && !travado ? (
            <>
              <Processing />
              <Button variant="outline" className="mt-4" onClick={cancelar}>
                Cancelar análise
              </Button>
            </>
          ) : scan.status === "error" || travado ? (
            <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-8">
              <AlertTriangle className="size-8 text-destructive" />
              <h1 className="mt-4 text-3xl">A análise não foi concluída</h1>
              <p className="mt-2 text-muted-foreground">{scan.error ?? "A análise foi interrompida. Tente novamente."}</p>
              <Button variant="hero" className="mt-6" onClick={run} disabled={running}>
                <RotateCw /> Tentar novamente
              </Button>
            </div>
          ) : scan.result ? (
            <Report scan={scan} result={scan.result} />
          ) : null}
        </section>
      </div>
    </main>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <dt className="label-mono text-muted-foreground">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}

function Processing() {
  const steps = ["Lendo a imagem", "Localizando as vértebras", "Medindo o deslizamento", "Montando o resultado"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => Math.min(v + 1, steps.length - 1)), 6000);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div className="rounded-3xl bg-film-gradient p-8 text-film-foreground sm:p-12">
      <p className="label-mono text-glow">Análise em andamento</p>
      <h1 className="mt-3 text-4xl">Estamos examinando seu raio X…</h1>
      <p className="mt-2 text-film-muted">Isso costuma levar menos de um minuto. Você pode sair desta tela; o resultado fica salvo.</p>
      <ol className="mt-8 space-y-3">
        {steps.map((s, idx) => (
          <li key={s} className={cn("flex items-center gap-3 transition-opacity", idx > i && "opacity-40")}>
            <span className={cn("size-2 rounded-full", idx < i ? "bg-glow" : idx === i ? "animate-pulse bg-glow" : "bg-film-border")} />
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ImagemComPontos({ src, vertebras }: { src: string; vertebras: TriagemResultado["vertebras"] }) {
  const [dim, setDim] = useState<{ w: number; h: number } | null>(null);
  const cores = ["#ff3b30", "#34c759", "#007aff", "#ffd60a"];
  return (
    <div className="relative">
      <img
        src={src}
        alt="Seu raio X"
        className="block max-h-[560px] w-full object-contain"
        onLoad={(e) => setDim({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      />
      {dim && vertebras.length > 0 && (
        <svg viewBox={`0 0 ${dim.w} ${dim.h}`} className="pointer-events-none absolute inset-0 h-full w-full">
          {vertebras.map((v, idx) => (
            <g key={idx}>
              <rect
                x={v.caixa[0]}
                y={v.caixa[1]}
                width={v.caixa[2] - v.caixa[0]}
                height={v.caixa[3] - v.caixa[1]}
                fill="none"
                stroke="rgba(255,255,255,0.6)"
                strokeWidth={Math.max(1, dim.w / 400)}
              />
              {v.cantos.map(([x, y], c) => (
                <circle key={c} cx={x} cy={y} r={Math.max(2, dim.w / 150)} fill={cores[c]} />
              ))}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

function resumoDeTriagem(result: TriagemResultado): { titulo: string; texto: string } {
  const estimativa = result.rotulo !== null && result.percentual_estimado !== null;
  if (!estimativa || !result.grau_estimado) {
    return {
      titulo: "Revisão manual necessária",
      texto: `${motivoDeRevisao(result.motivo_codigo).resumo} Leve o exame a um médico para avaliação.`,
    };
  }
  if (result.grau_estimado === "I") {
    return {
      titulo: "Nenhum deslizamento importante na estimativa",
      texto: "A estimativa ficou no grau I (até 25%). Se você sente dor, converse com seu médico.",
    };
  }
  return {
    titulo: "Deslizamento estimado acima de 25%",
    texto: "Recomendamos avaliação com ortopedista ou especialista em coluna.",
  };
}

function Report({ scan, result }: { scan: ScanRow; result: TriagemResultado }) {
  const estimativa = result.rotulo !== null && result.percentual_estimado !== null;
  const resumo = resumoDeTriagem(result);
  const explicacao = explicacaoDeTriagem(result);
  return (
    <div className="space-y-6 animate-rise">
      <div className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-amber-950 sm:p-6">
        <p className="text-sm leading-relaxed">{result.aviso}</p>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <p className="label-mono text-muted-foreground">Resumo de triagem</p>
        <h2 className="mt-2 text-2xl">{resumo.titulo}</h2>
        <p className="mt-2 text-muted-foreground">{resumo.texto}</p>
        {explicacao && (
          <div className="mt-5 rounded-2xl bg-muted p-4 sm:p-5">
            <h3 className="font-sans text-sm font-semibold">Por que essa recomendação?</h3>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
              {explicacao.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          Esta ferramenta mede apenas o deslizamento entre L5 e S1 e localiza as vértebras. Ela não avalia discos,
          fraturas, nervos ou músculos, e não substitui o laudo de um radiologista nem a consulta médica.
        </p>
        <Button asChild variant="hero" className="mt-6">
          <Link to="/clinicas">Encontrar perto de mim</Link>
        </Button>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <TriagemBadge grau={result.grau_estimado} />
          <span className="label-mono text-muted-foreground">{regionLabel(scan.region)}</span>
        </div>

        {estimativa ? (
          <>
            <p className="label-mono mt-6 text-muted-foreground">Deslizamento · estimativa aproximada</p>
            <p className="mt-2 text-5xl font-semibold">{result.percentual_estimado!.toFixed(1)}%</p>
            {result.faixa_incerteza && (
              <p className="mt-2 text-sm text-muted-foreground">
                Faixa de incerteza: {result.faixa_incerteza[0].toFixed(1)}% a {result.faixa_incerteza[1].toFixed(1)}%
              </p>
            )}
            {result.grau_estimado && (
              <p className="mt-2 text-sm text-muted-foreground">
                Grau de Meyerding {result.grau_estimado} ({GRAU_DESCRICAO[result.grau_estimado]})
              </p>
            )}
          </>
        ) : (
          <div className="mt-6 flex gap-3 rounded-xl bg-muted p-4 text-sm">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-medium">{motivoDeRevisao(result.motivo_codigo).resumo}</p>
              <p className="text-muted-foreground">{motivoDeRevisao(result.motivo_codigo).detalhe}</p>
            </div>
          </div>
        )}

        {!result.identidade_consistente && estimativa && (
          <p className="mt-4 text-sm text-amber-800">
            A identidade dos cantos não é confiável nesta imagem. Trate a estimativa com cautela.
          </p>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <h2 className="text-xl">Vértebras detectadas ({result.vertebras.length})</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ordem de cima para baixo. Confiança é a pontuação do modelo para cada caixa.
        </p>
        <ul className="mt-4 divide-y divide-border">
          {result.vertebras.map((v, idx) => (
            <li key={idx} className="flex items-center justify-between py-2 text-sm">
              <span>Vértebra {idx + 1}</span>
              <span className="text-muted-foreground">{Math.round(v.score * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-muted-foreground">
        Modelo {result.versao_modelo} · análise em {format(new Date(result.criado_em), "dd/MM/yyyy HH:mm", { locale: ptBR })}
      </p>
    </div>
  );
}
