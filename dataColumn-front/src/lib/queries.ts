import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { ScanStatus } from "@/lib/xray";
import type { TriagemResultado } from "@/lib/triagem";

export type ScanRow = {
  id: string;
  image_path: string;
  region: string;
  notes: string | null;
  status: ScanStatus;
  result: TriagemResultado | null;
  error: string | null;
  created_at: string;
};

export const scansQuery = () =>
  queryOptions({
    queryKey: ["scans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scans")
        .select("id, image_path, region, notes, status, result, error, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as ScanRow[];
    },
  });

export const scanQuery = (id: string) =>
  queryOptions({
    queryKey: ["scans", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scans")
        .select("id, image_path, region, notes, status, result, error, created_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as ScanRow) ?? null;
    },
  });

export const scanImageQuery = (path: string) =>
  queryOptions({
    queryKey: ["scan-image", path],
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("xrays").createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });

export type Profile = {
  id: string;
  full_name: string | null;
  birth_date: string | null;
  phone: string | null;
  city: string | null;
  cep: string | null;
  cpf: string | null;
  sex: string | null;
  street: string | null;
  street_number: string | null;
  neighborhood: string | null;
  state: string | null;
};

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, birth_date, phone, city, cep, cpf, sex, street, street_number, neighborhood, state",
        )
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      return (
        (data as Profile | null) ?? {
          id: auth.user.id,
          full_name: null,
          birth_date: null,
          phone: null,
          city: null,
          cep: null,
          cpf: null,
          sex: null,
          street: null,
          street_number: null,
          neighborhood: null,
          state: null,
        }
      );
    },
  });
