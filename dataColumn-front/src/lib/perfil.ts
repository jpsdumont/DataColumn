export const SEXOS = [
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
  { value: "outro", label: "Outro" },
  { value: "nao_informar", label: "Prefiro não informar" },
] as const;

export const ESTADOS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;

export const soDigitos = (v: string) => v.replace(/\D/g, "");

/** Formata como 000.000.000-00 enquanto o usuário digita (aceita CPF parcial). */
export function formatarCpf(v: string | null | undefined): string {
  const d = soDigitos(v ?? "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

/** Valida CPF pelos dígitos verificadores. Rejeita sequências repetidas (111.111.111-11). */
export function cpfValido(v: string): boolean {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (base: string, pesoInicial: number) => {
    const soma = [...base].reduce((acc, c, i) => acc + Number(c) * (pesoInicial - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(d.slice(0, 9), 10) === Number(d[9]) && digito(d.slice(0, 10), 11) === Number(d[10]);
}

/** Formata como 00000-000. */
export function formatarCep(v: string | null | undefined): string {
  return soDigitos(v ?? "")
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, "$1-$2");
}

export type DadosPerfil = {
  full_name: string;
  birth_date: string;
  phone: string;
  cpf: string;
  sex: string;
  cep: string;
  street: string;
  street_number: string;
  neighborhood: string;
  city: string;
  state: string;
};

export type ErrosPerfil = Partial<Record<keyof DadosPerfil, string>>;

/** Retorna os erros por campo. Campos vazios são permitidos (todos são opcionais). */
export function validarPerfil(d: DadosPerfil, hoje: Date = new Date()): ErrosPerfil {
  const erros: ErrosPerfil = {};
  if (d.cpf && !cpfValido(d.cpf)) erros.cpf = "CPF inválido.";
  if (d.birth_date) {
    const nasc = new Date(`${d.birth_date}T00:00:00`);
    if (Number.isNaN(nasc.getTime()) || nasc > hoje || nasc.getFullYear() < 1900) {
      erros.birth_date = "Data de nascimento inválida.";
    }
  }
  if (d.cep && soDigitos(d.cep).length !== 8) erros.cep = "CEP deve ter 8 dígitos.";
  if (d.phone && ![10, 11].includes(soDigitos(d.phone).length)) {
    erros.phone = "Telefone deve ter DDD e 8 ou 9 dígitos.";
  }
  if (d.sex && !SEXOS.some((s) => s.value === d.sex)) erros.sex = "Opção inválida.";
  if (d.state && !(ESTADOS as readonly string[]).includes(d.state)) erros.state = "UF inválida.";
  return erros;
}
