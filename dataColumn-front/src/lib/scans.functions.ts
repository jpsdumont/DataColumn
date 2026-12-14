import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// O back aceita só JPEG e PNG (ver dataColumn-back, AnaliseController).
const ALLOWED = ["image/jpeg", "image/png"];
const TIMEOUT_MS = 90_000;

function mediaTypeFromPath(path: string) {
  const ext = path.split(".").pop()?.toLowerCase();
  return ext === "png" ? "image/png" : "image/jpeg";
}

function urlDoBack() {
  return process.env["DATACOLUMN_API_URL"] ?? "http://localhost:8080";
}

export const analyzeScan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { scanId: string }) => {
    if (typeof input?.scanId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.scanId)) {
      throw new Error("Exame inválido");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    console.log("[analise] 1 início", data.scanId);

    // Marca o exame como em análise, para que chamadas simultâneas não processem duas vezes.
    // Reivindica o exame: pendente ou com erro, ou preso em "processing" há mais de 3 minutos.
    const limite = new Date(Date.now() - 3 * 60_000).toISOString();
    let { data: claimed, error: claimError } = await supabase
      .from("scans")
      .update({ status: "processing", error: null })
      .eq("id", data.scanId)
      .in("status", ["pending", "error"])
      .select("id, image_path, region, notes")
      .maybeSingle();
    if (!claimed && !claimError) {
      ({ data: claimed, error: claimError } = await supabase
        .from("scans")
        .update({ status: "processing", error: null })
        .eq("id", data.scanId)
        .eq("status", "processing")
        .lt("updated_at", limite)
        .select("id, image_path, region, notes")
        .maybeSingle());
    }

    if (claimError) throw new Error("Não foi possível iniciar a análise.");
    console.log("[analise] 2 claim", claimed ? "ok" : "vazio");
    if (!claimed) return { status: "skipped" as const };

    const fail = async (message: string) => {
      await supabase.from("scans").update({ status: "error", error: message }).eq("id", claimed.id);
      return { status: "error" as const, error: message };
    };

    const { data: file, error: downloadError } = await supabase.storage
      .from("xrays")
      .download(claimed.image_path);
    console.log("[analise] 3 download", downloadError?.message ?? "ok");
    if (downloadError || !file) return fail("Não encontramos a imagem enviada. Envie novamente.");

    const mediaType = ALLOWED.includes(file.type) ? file.type : mediaTypeFromPath(claimed.image_path);
    if (!ALLOWED.includes(mediaType)) return fail("Envie a imagem em JPEG ou PNG.");

    const form = new FormData();
    const nome = claimed.image_path.split("/").pop() ?? "imagem";
    form.append("arquivo", new Blob([await file.arrayBuffer()], { type: mediaType }), nome);

    console.log("[analise] 4 chamando back", urlDoBack());
    let resposta: Response;
    try {
      resposta = await fetch(`${urlDoBack()}/api/analises`, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (erro) {
      console.log("[analise] erro no fetch ao back:", erro instanceof Error ? `${erro.name}: ${erro.message} | causa: ${String((erro as any).cause?.code ?? (erro as any).cause?.message ?? "")}` : String(erro));
      return fail("O serviço de análise está indisponível. Tente novamente em instantes.");
    }

    if (!resposta.ok) {
      const mensagem =
        resposta.status === 503
          ? "O serviço de análise está indisponível. Tente novamente em instantes."
          : "Não foi possível analisar esta imagem.";
      return fail(mensagem);
    }

    console.log("[analise] 5 resposta do back", resposta.status);
    const result = await resposta.json();
    await supabase
      .from("scans")
      .update({ status: "done", result: result as never, error: null })
      .eq("id", claimed.id);
    console.log("[analise] 6 concluído");
    return { status: "done" as const };
  });
