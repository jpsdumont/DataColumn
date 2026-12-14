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
  /** Presente quando o percentual não foi exibido. Ausente em exames analisados antes dessa versão. */
  motivo_codigo?: string | null;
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

export type MotivoRevisao = { resumo: string; detalhe: string };

const MOTIVOS: Record<string, MotivoRevisao> = {
  sem_l5_s1: {
    resumo: "Não foi possível localizar L5 e S1 com segurança.",
    detalhe:
      "O sistema não encontrou as duas últimas vértebras da coluna com confiança. Isso acontece quando a imagem corta a região lombar, está escura ou tem outra posição.",
  },
  identidade_incerta: {
    resumo: "Os cantos de L5 e S1 não puderam ser confirmados.",
    detalhe:
      "O sistema achou as vértebras, mas não teve certeza de qual canto é qual. Sem isso, o cálculo do deslizamento poderia sair errado.",
  },
  acima_100: {
    resumo: "O cálculo deu um valor fora do possível.",
    detalhe:
      "A estimativa passou de 100%, o que provavelmente indica um erro de leitura da imagem, e não um achado real. Por segurança, o valor não é mostrado.",
  },
  faixa_larga: {
    resumo: "A estimativa ficou imprecisa demais.",
    detalhe:
      "Pequenas variações na leitura dos pontos mudavam muito o resultado, então o valor não seria confiável. Por segurança, ele não é mostrado.",
  },
};

const MOTIVO_GENERICO: MotivoRevisao = {
  resumo: "Não foi possível estimar o deslizamento com segurança nesta imagem.",
  detalhe: "A revisão manual é necessária.",
};

/** Texto do motivo para o paciente. Códigos desconhecidos e exames antigos usam o texto genérico. */
export function motivoDeRevisao(codigo: string | null | undefined): MotivoRevisao {
  return (codigo ? MOTIVOS[codigo] : undefined) ?? MOTIVO_GENERICO;
}
