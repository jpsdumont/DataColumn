import { useRef, useState, type DragEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ImageUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading } from "@/components/PageHeading";
import { supabase } from "@/integrations/supabase/client";
import { SPINE_REGIONS } from "@/lib/xray";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/enviar")({
  head: () => ({
    meta: [
      { title: "Enviar raio X — DataColumn" },
      { name: "description", content: "Envie a imagem do seu raio X de coluna para análise por IA." },
      { property: "og:title", content: "Enviar raio X — DataColumn" },
      { property: "og:description", content: "Envie seu raio X de coluna para análise por IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Enviar,
});

const MAX_BYTES = 15 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png"];

function Enviar() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = Route.useRouteContext();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [region, setRegion] = useState<string>("lombar");
  const [notes, setNotes] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) { toast.error("Use uma imagem JPG, PNG ou WEBP."); return; }
    if (f.size > MAX_BYTES) { toast.error("A imagem precisa ter no máximo 15 MB."); return; }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0]);
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    const ext = file.type === "image/png" ? "png" : "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("xrays").upload(path, file, { contentType: file.type });
    if (upErr) {
      setBusy(false);
      { toast.error("Falha ao enviar a imagem. Tente novamente."); return; }
    }
    const { data, error } = await supabase
      .from("scans")
      .insert({ user_id: user.id, image_path: path, region, notes: notes.trim().slice(0, 1000) || null })
      .select("id")
      .single();
    if (error || !data) {
      setBusy(false);
      { toast.error("Não foi possível registrar o exame."); return; }
    }
    await queryClient.invalidateQueries({ queryKey: ["scans"] });
    navigate({ to: "/resultado/$id", params: { id: data.id } });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Novo exame" title="Envie seu raio X de coluna" />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-film-border bg-film-gradient text-film-foreground transition",
            dragging && "border-glow shadow-glow",
          )}
        >
          {preview ? (
            <>
              <img src={preview} alt="Pré-visualização do raio X" className="max-h-[520px] w-auto object-contain" />
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                }}
                className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-film/80 text-film-foreground hover:bg-film"
                aria-label="Remover imagem"
              >
                <X className="size-4" />
              </button>
            </>
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} className="flex flex-col items-center px-6 text-center">
              <span className="grid size-16 place-items-center rounded-2xl border border-film-border">
                <ImageUp className="size-7 text-glow" />
              </span>
              <span className="mt-5 text-2xl font-display">Arraste a imagem aqui</span>
              <span className="mt-1 text-film-muted">ou clique para escolher · JPG, PNG ou WEBP até 15 MB</span>
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </div>

        <div className="space-y-7">
          <div>
            <Label className="text-base">Qual região da coluna?</Label>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPINE_REGIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRegion(r.value)}
                  className={cn(
                    "rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition hover:border-primary/50",
                    region === r.value && "border-primary bg-accent text-accent-foreground ring-1 ring-primary",
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="notes" className="text-base">
              Sintomas ou observações <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: dor na lombar há 3 meses, piora ao ficar sentado…"
              className="mt-3 min-h-28 bg-card"
              maxLength={1000}
            />
          </div>

          <div className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
            Dica: fotografe o raio X contra uma luz clara (janela ou tela branca), sem reflexos e
            enquadrando toda a coluna.
          </div>

          <Button variant="hero" size="xl" className="w-full" disabled={!file || busy} onClick={submit}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {busy ? "Enviando…" : "Analisar com IA"}
          </Button>
        </div>
      </div>
    </main>
  );
}
