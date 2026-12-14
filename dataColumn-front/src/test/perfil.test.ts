import { describe, expect, it } from "vitest";

import { cpfValido, formatarCep, formatarCpf, validarPerfil, type DadosPerfil } from "@/lib/perfil";

const vazio: DadosPerfil = {
  full_name: "",
  birth_date: "",
  phone: "",
  cpf: "",
  sex: "",
  cep: "",
  street: "",
  street_number: "",
  neighborhood: "",
  city: "",
  state: "",
};

describe("cpfValido", () => {
  it("aceita CPF válido com e sem máscara", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });
  it("rejeita dígito verificador errado, tamanho errado e sequência repetida", () => {
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("123")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
  });
});

describe("máscaras", () => {
  it("formata CPF parcial e completo", () => {
    expect(formatarCpf("5299")).toBe("529.9");
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
    expect(formatarCpf(null)).toBe("");
  });
  it("formata CEP", () => {
    expect(formatarCep("60000000")).toBe("60000-000");
    expect(formatarCep("600")).toBe("600");
  });
});

describe("validarPerfil", () => {
  it("aceita perfil totalmente vazio", () => {
    expect(validarPerfil(vazio)).toEqual({});
  });
  it("aponta cada campo inválido", () => {
    const erros = validarPerfil(
      {
        ...vazio,
        cpf: "111.111.111-11",
        cep: "123",
        phone: "99",
        state: "XX",
        birth_date: "2999-01-01",
      },
      new Date("2026-12-13"),
    );
    expect(Object.keys(erros).sort()).toEqual(["birth_date", "cep", "cpf", "phone", "state"]);
  });
  it("aceita dados válidos", () => {
    const erros = validarPerfil({
      ...vazio,
      cpf: "529.982.247-25",
      cep: "60000-000",
      phone: "(85) 99999-9999",
      state: "CE",
      sex: "feminino",
      birth_date: "1990-05-10",
    });
    expect(erros).toEqual({});
  });
});
