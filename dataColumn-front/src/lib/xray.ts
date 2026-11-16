export const SPINE_REGIONS = [
  { value: "lombar", label: "Lombar (parte baixa)" },
] as const;

export function regionLabel(value: string) {
  return SPINE_REGIONS.find((r) => r.value === value)?.label ?? value;
}

export type ScanStatus = "pending" | "processing" | "done" | "error";
