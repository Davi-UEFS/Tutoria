CREATE TABLE turma (
    id UUID PRIMARY KEY,
    professor_id UUID NOT NULL REFERENCES usuario(id),
    disciplina_nome VARCHAR(255) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    data_inicio_periodo DATE NOT NULL,
    data_fim_periodo DATE NOT NULL,
    carga_horaria INTEGER NOT NULL,
    codigo_convite VARCHAR(255) NOT NULL UNIQUE,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    configuracao_bloqueada BOOLEAN NOT NULL DEFAULT FALSE,
    habilita_autoavaliacao_padrao BOOLEAN NOT NULL DEFAULT TRUE,
    habilita_avaliacao_pares_padrao BOOLEAN NOT NULL DEFAULT TRUE,
    peso_nota_tutor_padrao DOUBLE PRECISION NOT NULL,
    peso_autoavaliacao_padrao DOUBLE PRECISION NOT NULL,
    peso_avaliacao_pares_padrao DOUBLE PRECISION NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_turma_periodo CHECK (data_fim_periodo >= data_inicio_periodo),
    CONSTRAINT ck_turma_carga_horaria CHECK (carga_horaria > 0)
);

CREATE TABLE turma_criterio_config (
    id UUID PRIMARY KEY,
    turma_id UUID NOT NULL REFERENCES turma(id) ON DELETE CASCADE,
    criterio_modelo_id UUID NOT NULL REFERENCES criterio_modelo(id),
    peso DECIMAL(5,2) NOT NULL,
    eh_bonus BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_turma_criterio_config UNIQUE (turma_id, criterio_modelo_id),
    CONSTRAINT ck_turma_criterio_config_peso CHECK (peso >= 0 AND peso <= 100)
);

CREATE TABLE turma_rubrica_config (
    id UUID PRIMARY KEY,
    turma_criterio_config_id UUID NOT NULL REFERENCES turma_criterio_config(id) ON DELETE CASCADE,
    rubrica_modelo_id UUID REFERENCES rubrica_modelo(id),
    nivel_ordem INTEGER NOT NULL,
    descricao_customizada TEXT NOT NULL,
    percentual DECIMAL(5,2) NOT NULL,
    CONSTRAINT uq_turma_rubrica_config UNIQUE (turma_criterio_config_id, nivel_ordem),
    CONSTRAINT ck_turma_rubrica_config_percentual CHECK (percentual >= 0 AND percentual <= 100)
);
