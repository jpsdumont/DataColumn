import { soDigitos } from "@/lib/perfil";

export type EnderecoCep = {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
};

type RespostaViaCep = {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
};

/**
 * Consulta o CEP na ViaCEP. Retorna null quando o CEP não existe ou tem tamanho errado.
 * Lança erro em falha de rede ou resposta inesperada, para a tela diferenciar de "não encontrado".
 * Campos que a ViaCEP não informa (comum em CEP de cidade pequena) voltam como string vazia.
 */
export async function buscarCep(
  cep: string,
  opcoes: { signal?: AbortSignal; fetcher?: typeof fetch } = {},
): Promise<EnderecoCep | null> {
  const digitos = soDigitos(cep);
  if (digitos.length !== 8) return null;

  const fetcher = opcoes.fetcher ?? fetch;
  const resposta = await fetcher(`https://viacep.com.br/ws/${digitos}/json/`, {
    ...(opcoes.signal ? { signal: opcoes.signal } : {}),
  });
  if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`);

  const dados = (await resposta.json()) as RespostaViaCep;
  if (dados.erro) return null;

  return {
    street: dados.logradouro?.trim() ?? "",
    neighborhood: dados.bairro?.trim() ?? "",
    city: dados.localidade?.trim() ?? "",
    state: dados.uf?.trim().toUpperCase() ?? "",
  };
}
