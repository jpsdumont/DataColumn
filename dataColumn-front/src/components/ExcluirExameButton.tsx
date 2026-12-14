import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { excluirExame } from "@/lib/exames";

type Props = {
  exame: { id: string; image_path: string };
  /** Chamado depois que o exame foi excluído (por exemplo, para sair da página do resultado). */
  aoExcluir?: () => void;
  className?: string;
  children?: ReactNode;
};

export function ExcluirExameButton({ exame, aoExcluir, className, children }: Props) {
  const queryClient = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  async function confirmar() {
    setExcluindo(true);
    try {
      const { imagemRemovida } = await excluirExame(supabase, exame);
      queryClient.setQueryData<{ id: string }[]>(["scans"], (atual) =>
        atual?.filter((e) => e.id !== exame.id),
      );
      queryClient.removeQueries({ queryKey: ["scans", exame.id] });
      await queryClient.invalidateQueries({ queryKey: ["scans"] });
      toast.success("Exame excluído.");
      if (!imagemRemovida)
        toast.info("O exame foi excluído, mas a imagem não pôde ser removida agora.");
      setAberto(false);
      aoExcluir?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível excluir o exame.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <AlertDialog open={aberto} onOpenChange={(v) => !excluindo && setAberto(v)}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={children ? "default" : "icon"}
          className={className}
          aria-label="Excluir exame"
          title="Excluir exame"
        >
          <Trash2 />
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir este exame?</AlertDialogTitle>
          <AlertDialogDescription>
            O resultado e a imagem do raio X serão apagados. Essa ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void confirmar()}
            disabled={excluindo}
          >
            {excluindo && <Loader2 className="animate-spin" />} Excluir
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
