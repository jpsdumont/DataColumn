---
inclusion: always
---

# Padrão de Commits (DataColumn)

## Estrutura

```
[prefixo opcional] Módulo - descrição da mudança.
```

## Regras

- Começar com o nome do módulo afetado. Módulos deste projeto:
  - `Modelo` (pasta `ml/`, treino, avaliação, API de IA)
  - `Back` (pasta `dataColumn-back/`, Spring Boot)
  - `Front` (pasta `dataColumn-front/`, React)
  - `Documentação` (READMEs, protocolos, diagramas da APS)
  - `Repositório` (`.gitignore`, arquivos da raiz)
- Separar módulo e descrição com ` - ` (espaço, hífen, espaço).
- Descrição em português, começando com verbo no infinitivo ou substantivo de ação, e terminando com ponto.
- Prefixo `fix:` antes do módulo para correção de bug.
- Prefixo `feat:` antes do módulo para funcionalidade nova relevante.
- Sem prefixo para ajuste geral, configuração ou documentação.
- Quando o commit toca mais de um módulo, deve ser dividido. Nunca misturar `Front` e `Back`, nem `Modelo` com eles, no mesmo commit.
- Um commit trata uma única mudança coerente. Se a descrição precisar de "e", provavelmente são dois commits.

## Segurança

- Nunca versionar `.env`, `.env.docker`, chaves, senhas, tokens ou certificados. Antes de cada commit, conferir `git status` e `git diff --cached --stat`.
- Nunca versionar pesos de modelo (`*.pt`, `*.pth`), imagens do dataset, nem a amostra cega da medição manual (`manual_sample_key.csv` e `manual_sample_list.csv`).
- Antes de commitar, procurar padrões de segredo nos arquivos em staging.
- Não fazer `git push` sem confirmação explícita do usuário.
- Não usar `git add -A` ou `git add .`. Adicionar arquivos por caminho, em grupos coerentes.

## Exemplos

| Commit | Tipo |
|--------|------|
| `Modelo - adiciona divisão treino e validação por ID base, sem vazamento entre cópias aumentadas.` | melhoria |
| `Modelo - adiciona cálculo do Meyerding com testes de geometria conhecida.` | melhoria |
| `Back - adiciona entidade Analise e schema do MySQL.` | melhoria |
| `feat: Front - adiciona envio de radiografia e tela de resultado com estimativa e faixa de incerteza.` | feature |
| `fix: Front - corrige reassumir exame interrompido ao tentar novamente.` | correção |
| `Documentação - adiciona protocolo de medição manual do deslizamento.` | documentação |
