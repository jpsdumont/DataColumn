-- Esquema do banco DataColumn (MySQL 8). Executado na inicialização, de forma idempotente.
CREATE TABLE IF NOT EXISTS analise (
    id                     BIGINT AUTO_INCREMENT PRIMARY KEY,
    criado_em              TIMESTAMP(6)  NOT NULL,
    nome_arquivo           VARCHAR(255)  NOT NULL,
    hash_arquivo           VARCHAR(64)   NOT NULL,
    pontos_json            TEXT          NOT NULL,
    percentual             DOUBLE        NULL,
    grau                   VARCHAR(3)    NULL,
    faixa_min              DOUBLE        NULL,
    faixa_max              DOUBLE        NULL,
    identidade_consistente BOOLEAN       NOT NULL,
    versao_modelo          VARCHAR(64)   NOT NULL,
    INDEX idx_analise_hash (hash_arquivo)
);
