CREATE TABLE modelo_estrutural (
    id UUID PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    codigo_disciplina VARCHAR(255) NOT NULL UNIQUE
);

INSERT INTO modelo_estrutural (id, nome, codigo_disciplina)
SELECT gen_random_uuid(), codigo_disciplina, codigo_disciplina
FROM (
    SELECT DISTINCT codigo_disciplina
    FROM criterio_modelo
) AS disciplinas;

ALTER TABLE criterio_modelo
    ADD COLUMN modelo_estrutural_id UUID;

UPDATE criterio_modelo criterio
SET modelo_estrutural_id = modelo.id
FROM modelo_estrutural modelo
WHERE modelo.codigo_disciplina = criterio.codigo_disciplina;

ALTER TABLE criterio_modelo
    ALTER COLUMN modelo_estrutural_id SET NOT NULL,
    ADD CONSTRAINT fk_criterio_modelo_modelo_estrutural
        FOREIGN KEY (modelo_estrutural_id)
        REFERENCES modelo_estrutural(id)
        ON DELETE CASCADE,
    ADD CONSTRAINT uq_criterio_modelo_modelo_ordem
        UNIQUE (modelo_estrutural_id, ordem),
    DROP CONSTRAINT uq_criterio_modelo_disciplina_ordem,
    DROP COLUMN codigo_disciplina;

ALTER TABLE rubrica_modelo
    DROP CONSTRAINT fk_rubrica_modelo_criterio_modelo,
    ADD CONSTRAINT fk_rubrica_modelo_criterio_modelo
        FOREIGN KEY (criterio_modelo_id)
        REFERENCES criterio_modelo(id)
        ON DELETE CASCADE;
