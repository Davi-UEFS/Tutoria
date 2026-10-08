CREATE TABLE usuario (
    id UUID PRIMARY KEY,

     nome VARCHAR(255) NOT NULL,

     email VARCHAR(255) NOT NULL UNIQUE,

     senha_hash VARCHAR(255) NOT NULL,

     matricula VARCHAR(50) UNIQUE,

     foto_perfil_url VARCHAR(500),

     tipo VARCHAR(20) NOT NULL,

     criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

     ativo BOOLEAN NOT NULL DEFAULT TRUE
);