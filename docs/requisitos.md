# DataColumn: Documento de Requisitos Ágeis

Documento de requisitos do DataColumn, ferramenta de apoio à triagem de espondilolistese em radiografias lombares laterais. Serve de base para protótipo, implementação e testes.

**Como ler a coluna "Situação"**, usada nas user stories e no backlog:

| Situação | Significado |
|---|---|
| Feito | Implementado e funcionando no repositório |
| Parcial | Existe, mas falta parte do que a história pede |
| Pendente | Ainda não implementado |

> **Aviso:** as personas e as metas deste documento são propostas do grupo. Não vêm de entrevistas nem de pesquisa com usuários. O DataColumn é um protótipo acadêmico, não é dispositivo médico e não substitui laudo nem consulta.

## Sumário

1. [Visão do produto](#1-visão-do-produto)
2. [Personas](#2-personas)
3. [Estrutura de requisitos](#3-estrutura-de-requisitos)
4. [User stories](#4-user-stories)
5. [Product backlog priorizado (MoSCoW)](#5-product-backlog-priorizado-moscow)
6. [Análise de riscos e desafios](#6-análise-de-riscos-e-desafios)
7. [Modelagem do banco](#7-modelagem-do-banco)

---

## 1. Visão do produto

**Declaração.** Até **08/02/2027**, entregar um protótipo web de triagem em que o paciente envia uma radiografia lombar lateral e recebe uma de duas respostas: uma estimativa do deslizamento de L5 sobre S1 (escala de Meyerding) com faixa de incerteza e explicação, ou a recusa em estimar, com o motivo, indicando revisão médica.

**Público-alvo.** Pacientes com radiografia lombar em mãos e que não sabem interpretá-la. Em segundo plano, profissionais de saúde e estudantes que queiram ver a localização automática das vértebras.

**Problema.** A leitura do deslizamento depende de medição manual por um especialista. Quem tem a imagem, mas não tem acesso rápido ao médico, não sabe se o achado é leve ou se pede avaliação. O sistema orienta esse primeiro passo e encaminha o paciente a um especialista.

**Benefício esperado.** O paciente entende o resultado em linguagem simples, sabe quando procurar um especialista e encontra clínicas perto dele. O médico vê a localização das vértebras sobre a imagem.

### Metas SMART

| Meta | Específica e mensurável | Situação |
|---|---|---|
| M1 | Erro mediano de localização dos cantos das vértebras de até 5 px no conjunto de validação (204 imagens) | **Atingida**: 3,4 px |
| M2 | 100% das análises terminam com uma estimativa com faixa de incerteza, ou com um motivo de revisão manual | **Atingida** pelo desenho das regras de exibição |
| M3 | Comparar a estimativa com medições manuais de no mínimo 30 imagens e reportar o erro médio em pontos percentuais | **Não realizada**: a planilha de medição está vazia |
| M4 | Cobrir os 3 CRUDs de negócio (perfil, exames, clínicas favoritas) com front, back e banco até 08/02/2027 | **Parcial**: faltam a exclusão da conta, a edição de observações e as clínicas favoritas |

**Alcançável e relevante.** O modelo reutiliza pesos pré-treinados e um dataset público. A triagem de espondilolistese é relevante porque a leitura manual é demorada e depende de especialista.

**Fora do escopo da visão.** Diagnosticar, indicar tratamento ou substituir o radiologista.

---

## 2. Personas

As três são fictícias.

### Marina Costa, paciente

- **Papel:** paciente, 52 anos, professora, Fortaleza.
- **Objetivo:** entender o que o raio X da lombar mostra e saber se precisa de um especialista.
- **Dor:** recebe a imagem e o laudo cheios de termos técnicos, e a consulta com o especialista demora a ser marcada. Fica sem saber se o problema é grave.

### Dr. Rafael Almeida, ortopedista

- **Papel:** médico ortopedista de coluna.
- **Objetivo:** ter uma segunda leitura rápida da localização das vértebras, com a imagem à vista.
- **Dor:** perde tempo marcando pontos a mão em cada radiografia, e desconfia de números sem explicação de como foram obtidos.

### Camila Souza, estudante de medicina e pesquisadora

- **Papel:** estudante e pesquisadora de iniciação científica.
- **Objetivo:** ver como a escala de Meyerding é medida e como um modelo de visão computacional localiza as vértebras.
- **Dor:** faltam exemplos completos que mostrem a imagem, os pontos detectados e o limite do método.

---

## 3. Estrutura de requisitos

```mermaid
flowchart TB
    P[DataColumn]
    P --> E1[Épico 1: Acesso e conta]
    P --> E2[Épico 2: Triagem por IA]
    P --> E3[Épico 3: Gestão de exames]
    P --> E4[Épico 4: Perfil do paciente]
    P --> E5[Épico 5: Encaminhamento a especialistas]
    P --> E6[Épico 6: Protótipo de telas]

    E1 --> F11[Registro] --> U1[US01]
    E1 --> F12[Login] --> U2[US02, US03]
    E1 --> F13[Recuperação de senha] --> U3[US04]

    E2 --> F21[Envio da radiografia] --> U4[US05]
    E2 --> F22[Estimativa do deslizamento] --> U5[US06, US07]
    E2 --> F23[Explicabilidade] --> U6[US08, US09]
    E2 --> F24[Transparência do modelo] --> U7[US10, US11]

    E3 --> F31[Histórico] --> U8[US12]
    E3 --> F32[Excluir e editar exame] --> U9[US13, US14]

    E4 --> F41[Dados pessoais] --> U10[US15, US16]
    E4 --> F42[Conta] --> U11[US17]

    E5 --> F51[Busca no mapa] --> U12[US18]
    E5 --> F52[Favoritas] --> U13[US19]

    E6 --> F61[Fluxo de navegação] --> U14[US20]
```

| Épico | Objetivo de negócio | Funcionalidades |
|---|---|---|
| 1. Acesso e conta | Cada paciente acessa só os próprios dados | Registro, login, recuperação de senha |
| 2. Triagem por IA | Transformar uma radiografia em uma orientação segura | Envio, estimativa, explicabilidade, transparência |
| 3. Gestão de exames | O paciente controla o histórico dos próprios exames | Histórico, exclusão, edição de observações |
| 4. Perfil do paciente | Manter os dados do paciente corretos e sob o controle dele | Edição, preenchimento por CEP, exclusão da conta |
| 5. Encaminhamento | Levar o paciente a um especialista | Busca no mapa, clínicas favoritas |
| 6. Protótipo de telas | Mostrar o fluxo completo do sistema | Telas principais navegáveis |

---

## 4. User stories

Formato: **Como** [papel], **quero** [funcionalidade] **para** [benefício].

### Épico 1: Acesso e conta

**US01. Registro de usuário** · Feito
Como paciente, quero criar uma conta com meus dados e e-mail para guardar meus exames e acessá-los depois.

**US02. Login com e-mail e senha** · Feito
Como paciente, quero entrar com e-mail e senha para acessar minha área. Credenciais erradas mostram um erro claro.

**US03. Login com Google** · Feito
Como paciente, quero entrar com minha conta Google para não precisar criar outra senha.

**US04. Recuperação de senha** · Feito
Como paciente, quero redefinir minha senha pelo e-mail para voltar a acessar a conta se a esquecer.

### Épico 2: Triagem por IA

**US05. Enviar radiografia** · Feito
Como paciente, quero enviar a imagem do meu raio X (JPEG ou PNG, até 15 MB) para receber uma análise.

**US06. Ver a estimativa com faixa de incerteza** · Feito
Como paciente, quero ver o percentual de deslizamento, o grau de Meyerding e a faixa de incerteza para entender o tamanho da estimativa e o quanto confiar nela.

**US07. Ver as vértebras sobre a imagem** · Feito
Como médico, quero ver as vértebras e os cantos detectados desenhados sobre a radiografia para conferir se o sistema localizou a região certa.

**US08. IA: explicar a recomendação** · Feito
Como paciente, quero entender por que a recomendação muda conforme o grau para saber o motivo de procurar um ortopedista. A tela explica cada grau e avisa quando a faixa de incerteza cruza o limite entre dois graus.

**US09. IA: explicar a recusa em estimar** · Feito
Como paciente, quero saber o motivo quando o sistema se recusa a mostrar o percentual (L5 e S1 não encontrados, cantos incertos, valor acima de 100% ou faixa larga) para não confundir a recusa com uma falha do sistema.

**US10. IA: conhecer o desempenho e os limites do modelo** · Parcial
Como médico, quero ver as métricas do modelo (recall, erro dos cantos) e seus limites para decidir quanto confiar no resultado. As métricas estão no README, mas não aparecem na tela.

**US11. IA: saber como meus dados são usados** · Parcial
Como paciente, quero saber que a imagem é usada só para a análise e que o banco da análise não guarda meus dados pessoais para ter confiança em enviar meu exame. Isso está no README, mas falta um aviso na tela de envio.

### Épico 3: Gestão de exames (CRUD)

**US12. Consultar o histórico de exames** · Feito
Como paciente, quero ver a lista dos meus exames com o grau estimado para acompanhar minhas análises ao longo do tempo.

**US13. Excluir exame** · Feito
Como paciente, quero excluir um exame e a imagem para remover o que não quero guardar.

**US14. Editar observações do exame** · Pendente
Como paciente, quero escrever e editar uma observação em cada exame (por exemplo, a data da dor ou o médico consultado) para lembrar o contexto do exame.

### Épico 4: Perfil do paciente (CRUD)

**US15. Editar o perfil com os campos bloqueados** · Feito
Como paciente, quero ver meus dados bloqueados e liberá-los só ao clicar em editar, com validação de CPF, CEP e telefone, para evitar alterações acidentais e dados inválidos.

**US16. Preencher o endereço pelo CEP** · Feito
Como paciente, quero que rua, bairro, cidade e estado sejam preenchidos ao digitar o CEP para cadastrar o endereço mais rápido e sem erro.

**US17. Excluir a conta** · Pendente
Como paciente, quero apagar minha conta e todos os meus dados para exercer meu direito de exclusão previsto na LGPD.

### Épico 5: Encaminhamento a especialistas

**US18. Buscar especialistas no mapa** · Feito
Como paciente, quero buscar ortopedistas, neurocirurgiões, fisioterapia e clínicas de coluna no mapa, com a lista acompanhando a região visível, para encontrar um especialista perto de mim.

**US19. Favoritar clínicas (CRUD)** · Pendente
Como paciente, quero salvar clínicas, anotar e remover favoritas para voltar rápido aos especialistas que escolhi.

### Épico 6: Protótipo de telas

**US20. Navegar pelo fluxo completo** · Feito
Como avaliador, quero navegar por login, cadastro, painel, envio e resultado, perfil e clínicas para ver o fluxo do sistema de ponta a ponta.

---

## 5. Product backlog priorizado (MoSCoW)

### Must: essenciais

| ID | História | Situação |
|---|---|---|
| US01 | Registro de usuário | Feito |
| US02 | Login com e-mail e senha | Feito |
| US05 | Enviar radiografia | Feito |
| US06 | Ver a estimativa com faixa de incerteza | Feito |
| US09 | IA: explicar a recusa em estimar | Feito |
| US12 | Consultar o histórico de exames | Feito |
| US13 | Excluir exame | Feito |
| US15 | Editar o perfil com os campos bloqueados | Feito |
| US20 | Navegar pelo fluxo completo | Feito |

### Should: importantes, mas não críticas

| ID | História | Situação |
|---|---|---|
| US03 | Login com Google | Feito |
| US04 | Recuperação de senha | Feito |
| US07 | Ver as vértebras sobre a imagem | Feito |
| US08 | IA: explicar a recomendação | Feito |
| US10 | IA: conhecer o desempenho e os limites do modelo | Parcial |
| US11 | IA: saber como meus dados são usados | Parcial |
| US14 | Editar observações do exame | Pendente |
| US17 | Excluir a conta | Pendente |
| US18 | Buscar especialistas no mapa | Feito |

### Could: desejáveis

| ID | História | Situação |
|---|---|---|
| US16 | Preencher o endereço pelo CEP | Feito |
| US19 | Favoritar clínicas (CRUD) | Pendente |

### Won't: fora do escopo inicial

- Emitir diagnóstico, laudo ou indicar tratamento.
- Integração com prontuário eletrônico ou sistemas hospitalares (PACS).
- Análise de outras regiões da coluna, discos, fraturas ou nervos.
- Aplicativo móvel nativo.
- Medição pelo método de Meyerding formal na API (depende de o modelo identificar qual canto é qual).

### Backlog final, em ordem de prioridade

1. US01, US02, US05, US06, US09, US12, US13, US15, US20 (Must)
2. US03, US04, US07, US08, US18 (Should, já feitos)
3. US14, US17, US10, US11 (Should, a fazer)
4. US19, US16 (Could)

---

## 6. Análise de riscos e desafios

| # | Risco | Impacto | Mitigação |
|---|---|---|---|
| 1 | **Clínico:** o sistema errar o grau do deslizamento e o paciente se tranquilizar ou se assustar sem motivo. O erro do método é desconhecido, porque a medição manual não foi feita. O cálculo escolhe os cantos pela posição vertical, sem saber qual lado é posterior | Alto | Quatro regras bloqueiam o resultado duvidoso (L5 e S1 achados, cantos consistentes, até 100%, faixa menor que 20 pontos). Em uma amostra de 30 imagens, 19 foram bloqueadas. A tela sempre manda procurar um médico. Falta comparar com medição manual e trocar o cálculo pelo Meyerding formal |
| 2 | **Legal:** um software que sugere diagnóstico ou conduta tende a ser dispositivo médico e exigiria registro na Anvisa. Os dados pessoais (CPF, nascimento) são protegidos pela LGPD | Alto | O projeto é posicionado como protótipo acadêmico, com avisos nas telas e no README. O MySQL da análise não guarda dados pessoais. No Supabase, a segurança por linha (RLS) isola cada usuário. Fora do contexto acadêmico, seriam necessários base legal, consentimento e política de retenção |
| 3 | **Dados:** o modelo foi treinado em um único dataset público. Imagens de outros aparelhos ou populações podem dar resultado pior. A validação também escolheu o melhor checkpoint, então as métricas são otimistas | Médio | O README declara a limitação. A divisão treino e validação é feita por ID da radiografia, para não vazar cópias aumentadas. O próximo passo é avaliar em imagens de outros serviços |
| 4 | **Disponibilidade:** o sistema depende de serviços externos (Supabase, Google Maps e Places, ViaCEP). O Supabase gratuito pausa o projeto por inatividade, e isso já aconteceu durante o desenvolvimento | Médio | Chaves do Google restritas por referenciador e por API. Mensagens de erro claras quando a consulta falha. O script `start.sh` sobe os serviços locais. Entrar no app com frequência evita a pausa; o plano pago remove o limite |
| 5 | **Segurança:** o back em Spring Boot não tem autenticação. Quem acessar a rede lê o resultado de uma análise pelo id sequencial | Médio | O back guarda só o resultado, sem dados pessoais, e deveria ficar em rede privada atrás do servidor do front. Falta adicionar Spring Security validando o token do Supabase, ou trocar os ids por UUID |

---

## 7. Modelagem do banco

O sistema usa **dois bancos**: o Postgres do Supabase (contas, perfis e exames) e o MySQL do back (resultado da análise). O diagrama abaixo mostra o desenho alvo, incluindo o que ainda falta.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "tem"
    PROFILES ||--o{ SCANS : "envia"
    SCANS }o--|| ANALISE : "guarda o resultado de"
    PROFILES ||--o{ CLINICAS_FAVORITAS : "salva"

    AUTH_USERS {
        uuid id PK
        text email
        timestamptz created_at
    }
    PROFILES {
        uuid id PK, FK
        text full_name
        date birth_date
        text phone
        text cpf
        text sex
        text cep
        text street
        text street_number
        text neighborhood
        text city
        text state
        timestamptz created_at
        timestamptz updated_at
    }
    SCANS {
        uuid id PK
        uuid user_id FK
        text image_path
        text region
        text notes
        text status
        jsonb result
        text error
        timestamptz created_at
        timestamptz updated_at
    }
    ANALISE {
        bigint id PK
        timestamp criado_em
        varchar nome_arquivo
        varchar hash_arquivo
        text pontos_json
        double percentual
        varchar grau
        double faixa_min
        double faixa_max
        boolean identidade_consistente
        varchar versao_modelo
    }
    CLINICAS_FAVORITAS {
        uuid id PK
        uuid user_id FK
        text place_id
        text nome
        text endereco
        text anotacao
        timestamptz created_at
    }
```

### Entidades

| Entidade | Banco | Campos | Situação |
|---|---|---|---|
| `auth.users` | Postgres (Supabase Auth) | id, e-mail, senha (hash), criado em | Feito, gerenciada pelo Supabase |
| `profiles` | Postgres | 14 campos | Feito |
| `scans` | Postgres | 10 campos | Feito |
| `analise` | MySQL | 11 campos | Feito |
| `clinicas_favoritas` | Postgres | 7 campos | **Pendente** |

### Relacionamentos

| Relação | Cardinalidade | Situação |
|---|---|---|
| `auth.users` e `profiles` | 1 para 1, com `profiles.id` referenciando `auth.users(id)` | Feito, com chave estrangeira |
| `profiles` e `scans` | 1 para N, por `scans.user_id` | **Parcial**: a coluna existe e o RLS a usa, mas **não há chave estrangeira** declarada |
| `scans` e `analise` | N para 1, ligadas por `scans.result.id` (o id da análise no MySQL) | **Parcial**: é uma ligação lógica entre dois bancos, sem chave estrangeira possível |
| `profiles` e `clinicas_favoritas` | 1 para N, por `clinicas_favoritas.user_id` | **Pendente** |

### Regras de acesso

- Em `profiles`, `scans` e no Storage das imagens, o RLS do Postgres permite que cada usuário leia, altere e apague só as próprias linhas (`auth.uid() = id` ou `user_id`).
- `profiles` não tem permissão de exclusão para o usuário. Esse é o ponto da US17.
- `analise` não guarda dados pessoais do paciente: só o nome do arquivo, o hash SHA-256 da imagem e o resultado.

### O que falta para fechar a modelagem

1. Criar a chave estrangeira `scans.user_id → profiles(id)` com `ON DELETE CASCADE`.
2. Criar a tabela `clinicas_favoritas` com RLS por usuário.
3. Permitir a exclusão do próprio perfil, para a US17.
4. Decidir se `scans` e `analise` continuam em bancos separados ou se o resultado passa a viver só no Postgres.
