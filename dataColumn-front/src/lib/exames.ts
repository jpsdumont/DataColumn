import type { SupabaseClient } from "@supabase/supabase-js";

type Cliente = Pick<SupabaseClient, "from" | "storage">;

/**
 * Exclui um exame: primeiro a linha da tabela (a fonte da lista), depois a imagem no storage.
 * Se a linha não for excluída (inexistente ou sem permissão), lança erro e não toca na imagem.
 * Falha ao remover a imagem não desfaz a exclusão do exame: o arquivo fica órfão e o erro é
 * devolvido em `imagemRemovida: false` para quem chamou decidir o aviso.
 */
export async function excluirExame(
  cliente: Cliente,
  exame: { id: string; image_path: string },
): Promise<{ imagemRemovida: boolean }> {
  const { data, error } = await cliente.from("scans").delete().eq("id", exame.id).select("id");
  if (error) throw new Error("Não foi possível excluir o exame.");
  if (!data || data.length === 0)
    throw new Error("Exame não encontrado ou sem permissão para excluir.");

  const { error: erroImagem } = await cliente.storage.from("xrays").remove([exame.image_path]);
  return { imagemRemovida: !erroImagem };
}
