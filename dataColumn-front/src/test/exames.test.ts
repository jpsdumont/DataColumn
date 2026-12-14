import { describe, expect, it, vi } from "vitest";

import { excluirExame } from "@/lib/exames";

function clienteFalso(opts: {
  linhas?: { id: string }[] | null;
  erroLinha?: unknown;
  erroImagem?: unknown;
}) {
  const remove = vi.fn().mockResolvedValue({ error: opts.erroImagem ?? null });
  const select = vi
    .fn()
    .mockResolvedValue({ data: opts.linhas ?? [], error: opts.erroLinha ?? null });
  const eq = vi.fn().mockReturnValue({ select });
  const del = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ delete: del });
  const storageFrom = vi.fn().mockReturnValue({ remove });
  return {
    cliente: { from, storage: { from: storageFrom } } as never,
    from,
    eq,
    remove,
    storageFrom,
  };
}

const exame = { id: "abc", image_path: "user1/foto.jpg" };

describe("excluirExame", () => {
  it("exclui a linha e depois a imagem", async () => {
    const c = clienteFalso({ linhas: [{ id: "abc" }] });
    await expect(excluirExame(c.cliente, exame)).resolves.toEqual({ imagemRemovida: true });
    expect(c.from).toHaveBeenCalledWith("scans");
    expect(c.eq).toHaveBeenCalledWith("id", "abc");
    expect(c.storageFrom).toHaveBeenCalledWith("xrays");
    expect(c.remove).toHaveBeenCalledWith(["user1/foto.jpg"]);
  });

  it("não toca na imagem quando a linha não foi excluída", async () => {
    const c = clienteFalso({ linhas: [] });
    await expect(excluirExame(c.cliente, exame)).rejects.toThrow("não encontrado");
    expect(c.remove).not.toHaveBeenCalled();
  });

  it("não toca na imagem quando o banco devolve erro", async () => {
    const c = clienteFalso({ erroLinha: { message: "x" } });
    await expect(excluirExame(c.cliente, exame)).rejects.toThrow("Não foi possível excluir");
    expect(c.remove).not.toHaveBeenCalled();
  });

  it("mantém a exclusão e avisa quando só a imagem falha", async () => {
    const c = clienteFalso({ linhas: [{ id: "abc" }], erroImagem: { message: "x" } });
    await expect(excluirExame(c.cliente, exame)).resolves.toEqual({ imagemRemovida: false });
  });
});
