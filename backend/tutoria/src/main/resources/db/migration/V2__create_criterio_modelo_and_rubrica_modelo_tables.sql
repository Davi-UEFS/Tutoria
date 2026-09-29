CREATE TABLE criterio_modelo (
    id UUID PRIMARY KEY,
    codigo_disciplina VARCHAR(255) NOT NULL,
    nome_criterio VARCHAR(255) NOT NULL,
    descricao_base TEXT NOT NULL,
    peso_padrao DECIMAL(5,2) NOT NULL,
    ordem INTEGER NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_criterio_modelo_disciplina_ordem
        UNIQUE (codigo_disciplina, ordem),
    CONSTRAINT ck_criterio_modelo_peso_padrao
        CHECK (peso_padrao >= 0 AND peso_padrao <= 100)
);

CREATE TABLE rubrica_modelo (
    id UUID PRIMARY KEY,
    criterio_modelo_id UUID NOT NULL,
    nivel_ordem INTEGER NOT NULL,
    descricao_padrao TEXT NOT NULL,
    percentual DECIMAL(5,2) NOT NULL,
    CONSTRAINT fk_rubrica_modelo_criterio_modelo
        FOREIGN KEY (criterio_modelo_id)
        REFERENCES criterio_modelo(id),
    CONSTRAINT uq_rubrica_modelo_criterio_nivel
        UNIQUE (criterio_modelo_id, nivel_ordem),
    CONSTRAINT ck_rubrica_modelo_percentual
        CHECK (percentual >= 0 AND percentual <= 100)
);
