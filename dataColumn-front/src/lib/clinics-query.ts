export type Area = { south: number; west: number; north: number; east: number };

const LIMITES = { lat: 90, lng: 180 };

/** Aceita só retângulos finitos, dentro do globo e com tamanho positivo. */
export function areaValida(a: unknown): a is Area {
  if (!a || typeof a !== "object") return false;
  const { south, west, north, east } = a as Record<string, unknown>;
  const nums = [south, west, north, east];
  if (!nums.every((n) => typeof n === "number" && Number.isFinite(n))) return false;
  const [s, w, n, e] = nums as number[];
  return (
    Math.abs(s!) <= LIMITES.lat &&
    Math.abs(n!) <= LIMITES.lat &&
    Math.abs(w!) <= LIMITES.lng &&
    Math.abs(e!) <= LIMITES.lng &&
    s! < n! &&
    w! < e!
  );
}

type Entrada = { lat: number | null; lng: number | null; location: string | null; area: Area | null };

/**
 * Monta o corpo da busca de texto da Places API. Com área, restringe os resultados ao
 * retângulo visível do mapa. Sem área, usa o texto da cidade ou um círculo ao redor das coordenadas.
 */
export function montarCorpoBusca(base: string, data: Entrada): Record<string, unknown> {
  const corpo: Record<string, unknown> = {
    textQuery: base,
    languageCode: "pt-BR",
    regionCode: "BR",
    pageSize: 15,
  };
  if (data.area) {
    corpo["locationRestriction"] = {
      rectangle: {
        low: { latitude: data.area.south, longitude: data.area.west },
        high: { latitude: data.area.north, longitude: data.area.east },
      },
    };
    return corpo;
  }
  if (data.location && data.lat === null) corpo["textQuery"] = `${base} em ${data.location}`;
  if (data.lat !== null && data.lng !== null) {
    corpo["locationBias"] = {
      circle: { center: { latitude: data.lat, longitude: data.lng }, radius: 20000 },
    };
  }
  return corpo;
}
