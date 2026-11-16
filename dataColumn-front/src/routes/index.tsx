import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileSearch, MapPin, ShieldCheck } from "lucide-react";

import heroImage from "@/assets/spine-hero.jpg";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DataColumn — Seu raio X de coluna explicado por IA" },
      {
        name: "description",
        content:
          "Envie a imagem do seu raio X de coluna e receba uma análise detalhada por IA, em linguagem simples, e encontre especialistas perto de você.",
      },
      { property: "og:title", content: "DataColumn — Seu raio X de coluna explicado por IA" },
      {
        property: "og:description",
        content: "Análise de raio X da coluna por IA e busca de especialistas próximos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  {
    icon: FileSearch,
    title: "Envie a imagem",
    text: "Foto ou arquivo do seu raio X de coluna — cervical, torácica ou lombar.",
  },
  {
    icon: ShieldCheck,
    title: "Receba o relatório",
    text: "Achados, nível de atenção e o que cada termo significa, em português claro.",
  },
  {
    icon: MapPin,
    title: "Encontre um especialista",
    text: "Ortopedistas, neurocirurgiões e clínicas de coluna perto de você.",
  },
];

function Index() {
  const { session } = useAuth();
  const cta = session ? "/enviar" : "/auth";

  return (
    <main>
      <section className="bg-film-gradient text-film-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.1fr_0.9fr] md:py-24">
          <div className="animate-rise">
            <p className="label-mono text-glow">Triagem de coluna com inteligência artificial</p>
            <h1 className="mt-5 text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
              Seu raio X de coluna,
              <em className="text-glow-gradient block">finalmente explicado.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-film-muted">
              Envie a imagem do exame e receba em instantes uma leitura detalhada dos achados — e
              saiba qual especialista procurar.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild variant="glow" size="xl">
                <Link to={cta}>
                  Analisar meu raio X <ArrowRight />
                </Link>
              </Button>
              {!session && (
                <Button asChild variant="film" size="xl">
                  <Link to="/auth">Já tenho conta</Link>
                </Button>
              )}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="relative overflow-hidden rounded-3xl border border-film-border shadow-glow">
              <img
                src={heroImage}
                alt="Radiografia lateral da coluna vertebral"
                width={1024}
                height={1280}
                className="block h-auto w-full"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-10 animate-scan bg-gradient-to-b from-transparent via-glow/40 to-transparent" />
            </div>
            <div className="absolute -bottom-5 -left-5 rounded-2xl border border-film-border bg-film/90 px-4 py-3 backdrop-blur">
              <p className="label-mono text-film-muted">L4–L5</p>
              <p className="text-sm">Redução leve do espaço discal</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="max-w-xl text-4xl sm:text-5xl">Três passos até entender seu exame</h2>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="bg-card p-8">
              <div className="flex items-center justify-between">
                <Icon className="size-6 text-primary" />
                <span className="label-mono text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-2xl">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-sm text-muted-foreground">
          A análise é uma triagem de apoio feita por inteligência artificial e não substitui a
          avaliação de um médico. Sempre leve seu exame a um profissional de saúde.
        </p>
      </section>
    </main>
  );
}
