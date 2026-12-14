import { describe, expect, it, vi } from "vitest";

import { buscarCep } from "@/lib/cep";

const resposta = (corpo: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => corpo }) as Response;

describe("buscarCep", () => {
  it("devolve o endereço de um CEP válido", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        resposta({ logradouro: "Praça da Sé", bairro: "Sé", localidade: "São Paulo", uf: "sp" }),
      );
    const r = await buscarCep("01001-000", { fetcher });
    expect(r).toEqual({
      street: "Praça da Sé",
      neighborhood: "Sé",
      city: "São Paulo",
      state: "SP",
    });
    expect(fetcher).toHaveBeenCalledWith("https://viacep.com.br/ws/01001000/json/", {});
  });

  it("devolve null para CEP inexistente", async () => {
    const fetcher = vi.fn().mockResolvedValue(resposta({ erro: "true" }));
    expect(await buscarCep("99999999", { fetcher })).toBeNull();
  });

  it("devolve null sem consultar quando o CEP não tem 8 dígitos", async () => {
    const fetcher = vi.fn();
    expect(await buscarCep("123", { fetcher })).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("devolve string vazia para campos que a ViaCEP não informa", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(resposta({ logradouro: "", localidade: "Cidade", uf: "CE" }));
    expect(await buscarCep("63000000", { fetcher })).toEqual({
      street: "",
      neighborhood: "",
      city: "Cidade",
      state: "CE",
    });
  });

  it("lança erro quando a ViaCEP falha, para diferenciar de CEP não encontrado", async () => {
    const fetcher = vi.fn().mockResolvedValue(resposta({}, false, 500));
    await expect(buscarCep("01001000", { fetcher })).rejects.toThrow("500");
  });
});
