CREATE TABLE recuperacao_senha (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL UNIQUE,
    codigo_hash VARCHAR(255) NOT NULL,
    expiracao TIMESTAMP NOT NULL,
    codigo_verificado BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_recuperacao_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
);