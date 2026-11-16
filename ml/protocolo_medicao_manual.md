# Protocolo de medição manual do deslizamento (Meyerding)

Objetivo: obter a medida de referência do percentual de deslizamento de L5 sobre S1,
em imagens que o sistema também vai medir. Esta medida é a referência para comparar
com o resultado do sistema.

## Material

- Lista de imagens: `splits/manual_sample_list.csv` (30 imagens).
- Imagens: `Dataset/Train/Keypointrcnn_data/images/val/<nome da imagem>`.
- Ferramenta: ImageJ/Fiji ou qualquer programa com ferramenta de linha e de ângulo.
- Planilha de registro: `splits/manual_sample_list.csv`, colunas `medicao_1_*` e `medicao_2_*`.

## Regras

1. **Não abra os arquivos de anotação** (JSON ou TXT) nem veja os pontos marcados no
   dataset. Meça só na radiografia.
2. **Não veja nenhuma saída do sistema** antes de terminar a medição.
3. **Meça pela anatomia, não pela posição.** A imagem pode estar girada ou espelhada.
   Identifique S1 (sacro), L5 e a parte posterior da coluna (lado dos processos
   espinhosos e do canal) em cada imagem.
4. **Meça duas vezes**, com pelo menos 3 dias entre as medições, sem ver a primeira.
5. Se L5 ou S1 não estiverem visíveis, escreva "não medível" em observações.

## Definição da medida

- **A.** Largura do platô superior de S1, do canto anterossuperior ao canto
  posterossuperior.
- **B.** Distância horizontal, paralela ao platô superior de S1, do canto
  posterossuperior de S1 até a projeção do canto posteroinferior de L5 sobre essa linha.
- **Percentual = B / A × 100**, com uma casa decimal.

## Graus de Meyerding

| Grau | Percentual |
|---|---|
| I | 0 a 25% |
| II | 26 a 50% |
| III | 51 a 75% |
| IV | 76 a 100% |
| V | acima de 100% (deslizamento completo) |

## Registro

Para cada imagem, preencha na planilha:
- `medicao_1_percentual` e `medicao_1_grau`
- `medicao_2_percentual` e `medicao_2_grau` (segunda medição, depois de 3 dias)
- `observacoes`: visibilidade ruim, material cirúrgico, outras particularidades.

Quem mediu: ______________________  Data da 1ª medição: __________  Data da 2ª: __________
