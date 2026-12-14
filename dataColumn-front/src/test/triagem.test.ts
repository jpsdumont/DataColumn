import { describe, expect, it } from "vitest";

import { motivoDeRevisao } from "@/lib/triagem";

describe("motivoDeRevisao", () => {
  it("traduz cada código conhecido", () => {
    for (const codigo of ["sem_l5_s1", "identidade_incerta", "acima_100", "faixa_larga"]) {
      const m = motivoDeRevisao(codigo);
      expect(m.resumo.length).toBeGreaterThan(10);
      expect(m.detalhe.length).toBeGreaterThan(10);
    }
    expect(motivoDeRevisao("acima_100").resumo).not.toBe(motivoDeRevisao("faixa_larga").resumo);
  });

  it("usa o texto genérico para exames antigos e códigos desconhecidos", () => {
    const generico = motivoDeRevisao(undefined);
    expect(motivoDeRevisao(null)).toEqual(generico);
    expect(motivoDeRevisao("codigo_novo")).toEqual(generico);
    expect(generico.resumo).toContain("com segurança");
  });
});
