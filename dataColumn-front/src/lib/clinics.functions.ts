import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ClinicKind = "ortopedista" | "neurocirurgiao" | "fisioterapia" | "clinica";

export type Clinic = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  ratingCount: number | null;
  phone: string | null;
  website: string | null;
  mapsUrl: string | null;
  openNow: boolean | null;
};

const QUERIES: Record<ClinicKind, string> = {
  ortopedista: "ortopedista especialista em coluna",
  neurocirurgiao: "neurocirurgião de coluna",
  fisioterapia: "fisioterapia para coluna",
  clinica: "clínica de coluna vertebral",
};

type Input = {
  kind: ClinicKind;
  lat: number | null;
  lng: number | null;
  location: string | null;
};

const PLACES_URL = "https://places.googleapis.com/v1/places:searchText";

export const searchClinics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: Input): Input => {
    if (!input || !(input.kind in QUERIES)) throw new Error("Tipo de busca inválido");
    const hasCoords =
      typeof input.lat === "number" &&
      typeof input.lng === "number" &&
      Math.abs(input.lat) <= 90 &&
      Math.abs(input.lng) <= 180;
    const location = typeof input.location === "string" ? input.location.trim().slice(0, 120) : "";
    if (!hasCoords && !location) throw new Error("Informe uma cidade, CEP ou use sua localização.");
    return {
      kind: input.kind,
      lat: hasCoords ? input.lat : null,
      lng: hasCoords ? input.lng : null,
      location: location || null,
    };
  })
  .handler(async ({ data }): Promise<{ clinics: Clinic[] }> => {
    const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
    if (!mapsKey) throw new Error("A busca de clínicas não está configurada.");

    const base = QUERIES[data.kind];
    const body: Record<string, unknown> = {
      textQuery: data.location && data.lat === null ? `${base} em ${data.location}` : base,
      languageCode: "pt-BR",
      regionCode: "BR",
      pageSize: 15,
    };
    if (data.lat !== null && data.lng !== null) {
      body["locationBias"] = {
        circle: { center: { latitude: data.lat, longitude: data.lng }, radius: 20000 },
      };
    }

    const response = await fetch(PLACES_URL, {
      method: "POST",
      headers: {
        "X-Goog-Api-Key": mapsKey,
        "Content-Type": "application/json",
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.currentOpeningHours.openNow",
      },
      body: JSON.stringify(body),
    });

    if (response.status === 403) {
      const text = await response.text();
      console.error(`Places 403: ${text}`);
      throw new Error("A busca de clínicas foi negada pelo Google Maps. Verifique a chave GOOGLE_MAPS_API_KEY.");
    }
    if (!response.ok) {
      const text = await response.text();
      console.error(`Places request failed [${response.status}]: ${text}`);
      throw new Error(`Não foi possível buscar clínicas agora (${response.status}).`);
    }

    type Place = {
      id: string;
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude: number; longitude: number };
      rating?: number;
      userRatingCount?: number;
      nationalPhoneNumber?: string;
      websiteUri?: string;
      googleMapsUri?: string;
      currentOpeningHours?: { openNow?: boolean };
    };
    const json = (await response.json()) as { places?: Place[] };

    const clinics: Clinic[] = (json.places ?? [])
      .filter((p) => p.location)
      .map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? "Sem nome",
        address: p.formattedAddress ?? "",
        lat: p.location!.latitude,
        lng: p.location!.longitude,
        rating: p.rating ?? null,
        ratingCount: p.userRatingCount ?? null,
        phone: p.nationalPhoneNumber ?? null,
        website: p.websiteUri ?? null,
        mapsUrl: p.googleMapsUri ?? null,
        openNow: p.currentOpeningHours?.openNow ?? null,
      }));

    return { clinics };
  });
