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

const LIMITES_GRAU = [25, 50, 75, 100];

const ESCALA =
  "A escala de Meyerding mede quanto uma vértebra escorregou para a frente sobre a de baixo, como porcentagem da largura dela. Até 25% é o grau I, considerado leve.";

const ESTIMATIVA_NAO_E_LAUDO =
  "Esta é uma estimativa feita por computador a partir de uma imagem. Só o médico, com exame clínico e a leitura do raio X, confirma o grau.";

/**
 * Explica ao paciente por que a recomendação depende do grau. Retorna null quando o percentual
 * não foi exibido (nesse caso, quem explica é o motivo da revisão manual).
 * Texto geral e informativo; não é diagnóstico.
 */
export function explicacaoDeTriagem(result: TriagemResultado): string[] | null {
  const grau = result.grau_estimado;
  if (result.rotulo === null || result.percentual_estimado === null || !grau) return null;

  const paragrafos: string[] = [ESCALA];

  if (grau === "I") {
    paragrafos.push(
      "Deslizamentos leves muitas vezes não causam sintomas e costumam ser apenas acompanhados. Mesmo assim, converse com um médico se tiver dor lombar que não passa, dor que desce pela perna, formigamento ou fraqueza.",
    );
  } else if (grau === "II") {
    paragrafos.push(
      "Acima de 25%, o deslizamento deixa de ser leve. O escorregamento pode reduzir o espaço por onde passam os nervos e deixar a região lombar menos estável, o que está associado a dor lombar e a dor ou formigamento nas pernas.",
      "Um ortopedista ou especialista em coluna examina você, avalia se a coluna está instável e indica o acompanhamento ou o tratamento adequado. Muitos casos desse grau são tratados sem cirurgia.",
    );
  } else {
    paragrafos.push(
      "Acima de 50%, o deslizamento é considerado moderado a grave. Quanto maior o deslizamento, maior a chance de comprimir nervos e de a coluna ficar instável.",
      "A avaliação com um especialista é importante para decidir o tratamento, que em alguns casos inclui cirurgia. Não deixe para depois.",
    );
  }

  const faixa = result.faixa_incerteza;
  if (faixa) {
    const [minimo, maximo] = faixa;
    const limite = LIMITES_GRAU.find((l) => minimo <= l && maximo > l);
    if (limite !== undefined) {
      paragrafos.push(
        `A faixa de incerteza (${minimo.toFixed(1)}% a ${maximo.toFixed(1)}%) cruza o limite de ${limite}% entre dois graus, então o grau real pode ser diferente do estimado.`,
      );
    }
  }

  paragrafos.push(ESTIMATIVA_NAO_E_LAUDO);
  return paragrafos;
}
