# DataColumn

Ferramenta de apoio à triagem de radiografias lombares laterais. A partir de uma imagem, o sistema localiza as vértebras (L3 a S1), estima o deslizamento de L5 sobre S1 (espondilolistese, escala de Meyerding) e mostra o resultado com uma explicação e a faixa de incerteza, para revisão médica.

> **Aviso:** o DataColumn é um projeto acadêmico de **triagem**. Não é um dispositivo médico, não foi validado clinicamente e **não substitui o laudo de um radiologista nem a consulta médica**.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Uso pretendido](#uso-pretendido)
- [Como funciona](#como-funciona)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Como rodar](#como-rodar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Testes](#testes)
- [Modelo e desempenho](#modelo-e-desempenho)
- [Limitações](#limitações)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Dados e privacidade](#dados-e-privacidade)
- [Contribuindo](#contribuindo)
- [Documento de requisitos](docs/requisitos.md)

## Funcionalidades

- **Login** com Google ou e-mail e senha, com recuperação de senha.
- **Envio de radiografia** (JPEG ou PNG, até 15 MB) e análise automática.
- **Resultado** com a estimativa do deslizamento, grau de Meyerding, faixa de incerteza e as vértebras detectadas sobre a imagem.
- **Explicação em linguagem simples** de por que a recomendação depende do grau, e do **motivo** quando o sistema se recusa a mostrar um valor (revisão manual).
- **Histórico de exames** com exclusão de exames e das imagens.
- **Perfil do paciente** com campos bloqueados até clicar em editar, validação de CPF, CEP e telefone, e preenchimento automático do endereço pelo CEP (ViaCEP).
- **Clínicas e médicos**: busca de ortopedistas, neurocirurgiões, fisioterapia e clínicas de coluna no mapa (Google Places). A lista acompanha a região visível do mapa.

## Uso pretendido

O DataColumn é um **protótipo acadêmico** para estudar como a visão computacional pode apoiar a triagem de espondilolistese em radiografias laterais da lombar.

| Uso | Situação |
|---|---|
| Ensino, demonstração e pesquisa sobre localização de vértebras | Adequado |
| Segunda leitura informal por um profissional, com a imagem à vista | Possível, sem valor de laudo |
| Orientar o paciente a procurar um especialista | Possível, com os avisos exibidos na tela |
| Diagnóstico, decisão de tratamento ou substituição de laudo | **Não adequado** |
| Uso clínico real | **Não adequado** sem validação clínica e regularização |

Como o método não foi comparado com medições manuais, o sistema pode errar o grau, para mais ou para menos. Um resultado "grau I" não exclui a necessidade de avaliação, e um grau alto não confirma um diagnóstico. Um software que sugere diagnóstico ou conduta tende a ser enquadrado como dispositivo médico e exigiria registro na autoridade sanitária (no Brasil, a Anvisa) antes de qualquer uso assistencial.

## Como funciona

1. O paciente envia a radiografia pelo front.
2. O servidor do front baixa a imagem do Supabase Storage e a envia ao **back** (`POST /api/analises`).
3. O back repassa a imagem ao **serviço de IA** (`POST /predict`), que detecta as vértebras e 4 cantos de cada uma com um Keypoint R-CNN.
4. O serviço de IA estima o deslizamento a partir das duas vértebras mais baixas (L5 e S1) e decide se o valor pode ser exibido.
5. O back grava a análise no MySQL e devolve o resultado. O front guarda o resultado no exame do usuário (Supabase) e exibe a tela de resultado.

### Quando o percentual é exibido

O percentual só aparece se **todas** as regras forem atendidas. Caso contrário, a tela mostra "Revisão manual necessária" com o motivo.

| Regra | Motivo exibido quando falha |
|---|---|
| L5 e S1 encontrados | Não foi possível localizar L5 e S1 com segurança |
| Identidade dos cantos consistente (checagem geométrica) | Os cantos de L5 e S1 não puderam ser confirmados |
| Percentual até 100% | O cálculo deu um valor fora do possível |
| Faixa de incerteza menor que 20 pontos percentuais | A estimativa ficou imprecisa demais |

A **faixa de incerteza** vem de uma simulação: os cantos são perturbados pelo erro mediano de localização do modelo (3,4 px) e o intervalo de 5% a 95% do resultado é reportado. Ela mede só a sensibilidade ao erro de localização, **não** o erro do método de estimativa.

## Arquitetura

```mermaid
flowchart LR
    U[Paciente] --> F[Front<br/>React + TanStack Start<br/>:5173]
    F <-->|login, exames, imagens| S[(Supabase<br/>Auth, Postgres, Storage)]
    F -->|POST /api/analises| B[Back<br/>Spring Boot<br/>:8080]
    B -->|POST /predict| M[Serviço de IA<br/>FastAPI + PyTorch<br/>:8000]
    B --> D[(MySQL<br/>:3306)]
    F -->|busca de clínicas| G[Google Places / Maps]
    F -->|CEP| V[ViaCEP]
```

| Componente | Pasta | Responsabilidade |
|---|---|---|
| Front | `dataColumn-front/` | Interface, login, perfil, exames, clínicas. Servidor TanStack que chama o back |
| Back | `dataColumn-back/` | Orquestra a análise, aplica limites de upload, grava no MySQL |
| Serviço de IA | `ml/` | Detecção de vértebras e cantos, estimativa do deslizamento, treino e avaliação |

## Tecnologias

- **Front:** React 19, TanStack Start e Router, TanStack Query, Tailwind CSS 4, Radix UI, Vite, Vitest.
- **Back:** Java 21, Spring Boot 4, Spring Data JPA, MySQL 8.
- **IA:** Python, PyTorch e torchvision (Keypoint R-CNN com ResNet-50 FPN), FastAPI, OpenCV, NumPy.
- **Serviços externos:** Supabase (autenticação, banco e armazenamento de imagens), Google Maps e Places, ViaCEP.

## Como rodar

### Pré-requisitos

- Java 21
- Node.js 20.19+ ou 22.12+ (exigência do Vite)
- Python 3.12 (versão em que o projeto foi testado)
- Docker (para o MySQL)
- Um projeto no [Supabase](https://supabase.com)
- Os **pesos treinados do modelo** (`best.pt`). Eles **não** são versionados. Para gerá-los, veja [Treinar o modelo](#treinar-o-modelo)

Os serviços sobem na ordem: MySQL, IA, back, front.

### 1. MySQL

Crie um arquivo `dataColumn-back/.env.docker` (já ignorado pelo Git) com as variáveis `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER` e `MYSQL_PASSWORD`, com valores seus. Depois:

```bash
docker run -d --name datacolumn-mysql \
  --env-file dataColumn-back/.env.docker \
  -p 3306:3306 mysql:8
```

O esquema da tabela `analise` é criado sozinho na primeira inicialização do back.

### 2. Serviço de IA

```bash
cd ml
python3 -m venv .venv && source .venv/bin/activate
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
pip install fastapi "uvicorn[standard]" opencv-python-headless numpy python-multipart pytest

MODEL_PATH=/caminho/para/best.pt uvicorn api.app:app --port 8000
```

Confira em `http://localhost:8000/health`: deve responder `{"status":"UP", ...}`. Sem `MODEL_PATH`, o serviço procura `~/datacolumn-data/runs/kp_v2/best.pt`.

### 3. Back

```bash
cd dataColumn-back
set -a; . ./.env.docker; set +a
export DB_URL="jdbc:mysql://localhost:3306/$MYSQL_DATABASE" \
       DB_USER="$MYSQL_USER" DB_PASSWORD="$MYSQL_PASSWORD" \
       AI_SERVICE_URL=http://localhost:8000
./mvnw spring-boot:run
```

Confira em `http://localhost:8080/actuator/health`.

### 4. Supabase

1. Crie um projeto e, no **SQL Editor**, rode em ordem os arquivos de `dataColumn-front/drizzle/migrations/`:
   - `0000_profiles_and_scans.sql` (perfis, exames e políticas de acesso por usuário)
   - `0001_profile_extra_fields.sql` (CPF, sexo e endereço)
2. Em **Storage**, crie o bucket privado `xrays`. As políticas de acesso por usuário estão na migração `0000`.
3. Em **Authentication → Providers**, ative o **Google** com o Client ID e o Client Secret do seu projeto no Google Cloud.
4. Em **Authentication → URL Configuration**, adicione `http://localhost:5173/auth` e `http://localhost:5173/reset-password` às **Redirect URLs**.

### 5. Front

```bash
cd dataColumn-front
cp .env.example .env     # preencha com as chaves do seu Supabase
npm install
npm run dev
```

Abra `http://localhost:5173`.

Para a página de clínicas, defina também as chaves do Google (veja a tabela abaixo) e, no Google Cloud, ative a **Maps JavaScript API** e a **Places API (New)**. Restrinja a chave do navegador a **Sites** (`http://localhost:5173/*`).

### Treinar o modelo

Os pesos não ficam no repositório. Para gerá-los, baixe o [dataset](#dados-e-privacidade) e rode, a partir de `ml/`:

```bash
python scripts/make_split.py --data <pasta>/Dataset --out splits/split.json
python scripts/train.py --data <pasta>/Dataset --split splits/split.json --out <saida> --epochs 20
python scripts/evaluate.py --data <pasta>/Dataset --split splits/split.json --weights <saida>/best.pt --out resultado_val.json
```

O treino aceita retomada pelo último checkpoint e foi pensado para o Google Colab (GPU) ou CPU.

## Variáveis de ambiente

Nenhum segredo é versionado. Os arquivos `.env` e `.env.docker` estão no `.gitignore`.

| Módulo | Variável | Para quê |
|---|---|---|
| Back | `DB_URL`, `DB_USER`, `DB_PASSWORD` | Conexão com o MySQL |
| Back | `AI_SERVICE_URL` | Endereço do serviço de IA (padrão `http://localhost:8000`) |
| IA | `MODEL_PATH` | Caminho do `best.pt` |
| IA | `MODEL_VERSION` | Rótulo da versão gravado nas análises |
| Front | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` | Projeto Supabase |
| Front | `DATACOLUMN_API_URL` | Endereço do back (padrão `http://localhost:8080`) |
| Front | `GOOGLE_MAPS_API_KEY` | Chave do servidor para a busca de clínicas (Places) |
| Front | `VITE_GOOGLE_MAPS_BROWSER_KEY` | Chave do navegador para exibir o mapa |
| Front | `VITE_GOOGLE_MAPS_TRACKING_ID` | Canal de uso do Maps (opcional) |

A chave do navegador fica visível no código do site. Por isso, restrinja-a por referenciador e por API no Google Cloud.

## Testes

```bash
# Serviço de IA (regras de exibição, geometria do Meyerding)
cd ml && python -m pytest tests -q

# Front (validações, máscaras, regras de busca e exclusão)
cd dataColumn-front && npm test

# Back (exige o MySQL no ar)
cd dataColumn-back && ./mvnw test
```

## Modelo e desempenho

- **Arquitetura:** Keypoint R-CNN (ResNet-50 FPN) com 4 pontos por vértebra, iniciado com pesos COCO e ajustado no dataset.
- **Divisão dos dados:** treino e validação separados pelo **ID da radiografia**, para que cópias aumentadas da mesma imagem não vazem entre os conjuntos. 387 imagens de treino e 204 de validação.
- **Aumento de dados:** só brilho e contraste. Não há espelhamento nem rotação, pois ambos trocam a geometria dos cantos.

Resultados no conjunto de validação (204 imagens, 1449 vértebras anotadas):

| Métrica | Valor |
|---|---|
| Vértebras anotadas encontradas (recall das caixas, IoU ≥ 0,5) | 97,1% |
| Erro mediano de localização dos cantos | 3,4 px |
| Erro médio | 18,7 px |
| Erro no percentil 90 | 75,4 px |
| Vértebras aprovadas na checagem geométrica | 91,6% |

O erro médio é muito maior que o mediano: a maioria dos cantos é localizada com precisão, mas há uma cauda de erros grandes. A validação também foi usada para escolher a época do `best.pt`, então esses números são **levemente otimistas** e medem desempenho, não generalização.

## Limitações

- **Sem validação clínica.** A estimativa do deslizamento **não foi comparada** com medições manuais de referência. O protocolo existe em `ml/protocolo_medicao_manual.md`, mas a medição não foi realizada.
- **Estimativa aproximada.** O cálculo usa as duas vértebras mais baixas e escolhe os cantos pela posição vertical, sem saber qual lado é posterior. Isso não é o Meyerding formal. Uma implementação formal está em `ml/datacolumn_ml/meyerding.py`, mas ainda não é usada na API porque depende da identidade anatômica dos cantos, que o modelo não garante.
- **Muitos exames caem em revisão manual.** Em uma amostra de 30 imagens do dataset, o percentual foi exibido em 11. As demais foram bloqueadas pelas regras acima. Isso é intencional, para não mostrar valores pouco confiáveis, mas limita a utilidade.
- **Escopo restrito.** Só mede o deslizamento entre L5 e S1 em radiografia lombar lateral. Não avalia discos, fraturas, nervos, músculos nem outras regiões.
- **Dataset único.** O modelo foi treinado em um único conjunto público. Imagens de outros aparelhos, populações ou qualidades podem ter desempenho pior.
- Os textos explicativos ao paciente são gerais e informativos e **não foram revisados por profissional de saúde**.

## Estrutura do repositório

```
DataColumn/
├── dataColumn-front/      Interface web (React, TanStack Start)
│   ├── src/routes/        Páginas (login, painel, envio, resultado, perfil, clínicas)
│   ├── src/lib/           Regras de negócio e consultas
│   └── drizzle/migrations/  SQL do Supabase
├── dataColumn-back/       API em Spring Boot (análises, MySQL)
├── ml/
│   ├── api/               Serviço FastAPI (/predict, /health)
│   ├── datacolumn_ml/     Estimativa, geometria, Meyerding, leitura de rótulos
│   ├── scripts/           Divisão dos dados, treino e avaliação
│   ├── splits/            Divisão treino/validação e métricas
│   ├── tests/             Testes do serviço de IA
│   └── tools/             Medidor manual (HTML)
└── .kiro/steering/        Padrão de commits do projeto
```

## Dados e privacidade

- **Dataset:** [Lumbar spine lateral X-ray with vertebral landmarks](https://data.mendeley.com/datasets/5jdfdgp762/1) (Mendeley Data, licença CC BY 4.0). As imagens **não** são versionadas neste repositório.
- **Pesos do modelo** (`*.pt`, `*.pth`) e a amostra cega da medição manual não são versionados.
- **Imagens e perfis** ficam no Supabase, com segurança por linha (RLS): cada usuário só lê, altera e apaga os próprios dados.
- **O MySQL do back não guarda dados do paciente.** Ele registra só o resultado da análise, o nome do arquivo e o hash SHA-256 da imagem.
- Dados como CPF e data de nascimento são dados pessoais protegidos pela LGPD. Se o projeto for usado fora do contexto acadêmico, é necessário definir base legal, consentimento e política de retenção.

## Contribuindo

Os commits seguem o padrão de `.kiro/steering/commits.md`:

```
[prefixo opcional] Módulo - descrição da mudança.
```

Módulos: `Modelo`, `Back`, `Front`, `Documentação` e `Repositório`. Use `fix:` para correção de bug e `feat:` para funcionalidade nova. Um commit trata de uma única mudança e de um único módulo.
