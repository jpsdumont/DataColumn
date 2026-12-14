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

import { explicacaoDeTriagem, type TriagemResultado } from "@/lib/triagem";

function resultado(parcial: Partial<TriagemResultado>): TriagemResultado {
  return {
    id: 1,
    criado_em: "2026-01-01T00:00:00Z",
    nome_arquivo: "x.jpg",
    versao_modelo: "t",
    identidade_consistente: true,
    rotulo: "estimativa aproximada",
    percentual_estimado: 10,
    faixa_incerteza: null,
    grau_estimado: "I",
    vertebras: [],
    aviso: "",
    ...parcial,
  };
}

describe("explicacaoDeTriagem", () => {
  it("devolve null quando o percentual não foi exibido", () => {
    expect(
      explicacaoDeTriagem(
        resultado({ rotulo: null, percentual_estimado: null, grau_estimado: null }),
      ),
    ).toBeNull();
  });

  it("explica o grau I sem recomendar cirurgia nem urgência", () => {
    const t = (explicacaoDeTriagem(resultado({})) ?? []).join(" ");
    expect(t).toContain("leve");
    expect(t).not.toContain("cirurgia");
  });

  it("explica o grau II e o grau III/IV de forma diferente", () => {
    const g2 = (
      explicacaoDeTriagem(resultado({ grau_estimado: "II", percentual_estimado: 30 })) ?? []
    ).join(" ");
    const g3 = (
      explicacaoDeTriagem(resultado({ grau_estimado: "III", percentual_estimado: 60 })) ?? []
    ).join(" ");
    expect(g2).toContain("sem cirurgia");
    expect(g3).toContain("moderado a grave");
    expect(g3).not.toEqual(g2);
  });

  it("avisa quando a faixa de incerteza cruza o limite entre graus", () => {
    const cruza = (
      explicacaoDeTriagem(
        resultado({
          grau_estimado: "II",
          percentual_estimado: 29.9,
          faixa_incerteza: [23.3, 36.7],
        }),
      ) ?? []
    ).join(" ");
    expect(cruza).toContain("cruza o limite de 25%");

    const naoCruza = (
      explicacaoDeTriagem(
        resultado({
          grau_estimado: "III",
          percentual_estimado: 52.4,
          faixa_incerteza: [50.5, 55.3],
        }),
      ) ?? []
    ).join(" ");
    expect(naoCruza).not.toContain("cruza o limite");
  });

  it("sempre termina dizendo que é uma estimativa e não um laudo", () => {
    const p = explicacaoDeTriagem(resultado({})) ?? [];
    expect(p[p.length - 1]).toContain("Só o médico");
  });
});
