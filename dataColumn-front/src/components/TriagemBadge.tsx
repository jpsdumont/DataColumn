import { cn } from "@/lib/utils";

export function TriagemBadge({ grau, className }: { grau: string | null; className?: string }) {
  const texto = grau ? `Grau ${grau} (estimativa)` : "Revisão manual";
  return (
    <span
      className={cn(
        "label-mono inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ring-1 ring-inset",
        grau ? "bg-glow/15 text-foreground ring-glow/35" : "bg-muted text-muted-foreground ring-border",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {texto}
    </span>
  );
}
