// Formato devolvido pelo back (GET/POST /api/analises). Não é um diagnóstico.
export type Canto = [number, number];

export type VertebraDetectada = {
  caixa: [number, number, number, number];
  cantos: [Canto, Canto, Canto, Canto];
  score: number;
};

export type TriagemResultado = {
  id: number;
  criado_em: string;
  nome_arquivo: string;
  versao_modelo: string;
  identidade_consistente: boolean;
  rotulo: string | null;
  percentual_estimado: number | null;
  faixa_incerteza: [number, number] | null;
  grau_estimado: string | null;
  vertebras: VertebraDetectada[];
  aviso: string;
};

export const GRAU_DESCRICAO: Record<string, string> = {
  I: "Até 25%",
  II: "26% a 50%",
  III: "51% a 75%",
  IV: "76% a 100%",
  V: "Acima de 100%",
};
