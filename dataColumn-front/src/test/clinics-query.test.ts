import { describe, expect, it } from "vitest";

import { areaValida, montarCorpoBusca } from "@/lib/clinics-query";

const area = { south: -3.9, west: -38.7, north: -3.6, east: -38.4 };

describe("areaValida", () => {
  it("aceita um retângulo normal", () => {
    expect(areaValida(area)).toBe(true);
  });
  it("rejeita valores fora do globo, invertidos, não numéricos ou ausentes", () => {
    expect(areaValida({ ...area, north: 91 })).toBe(false);
    expect(areaValida({ ...area, south: -3.5 })).toBe(false);
    expect(areaValida({ ...area, west: -38.3 })).toBe(false);
    expect(areaValida({ ...area, east: Number.NaN })).toBe(false);
    expect(areaValida({ ...area, east: "1" })).toBe(false);
    expect(areaValida(null)).toBe(false);
    expect(areaValida({})).toBe(false);
  });
});

describe("montarCorpoBusca", () => {
  const base = "ortopedista especialista em coluna";

  it("com área, restringe ao retângulo e ignora cidade e coordenadas", () => {
    const corpo = montarCorpoBusca(base, { lat: 1, lng: 2, location: "Fortaleza", area });
    expect(corpo["textQuery"]).toBe(base);
    expect(corpo["locationRestriction"]).toEqual({
      rectangle: {
        low: { latitude: -3.9, longitude: -38.7 },
        high: { latitude: -3.6, longitude: -38.4 },
      },
    });
    expect(corpo["locationBias"]).toBeUndefined();
  });

  it("com cidade, acrescenta o texto à consulta", () => {
    const corpo = montarCorpoBusca(base, { lat: null, lng: null, location: "Fortaleza", area: null });
    expect(corpo["textQuery"]).toBe(`${base} em Fortaleza`);
    expect(corpo["locationRestriction"]).toBeUndefined();
  });

  it("com coordenadas, usa um círculo de 20 km", () => {
    const corpo = montarCorpoBusca(base, { lat: -3.7, lng: -38.5, location: null, area: null });
    expect(corpo["locationBias"]).toEqual({
      circle: { center: { latitude: -3.7, longitude: -38.5 }, radius: 20000 },
    });
    expect(corpo["textQuery"]).toBe(base);
  });
});
