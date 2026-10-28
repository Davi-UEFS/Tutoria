import { useEffect, useState } from 'react';
import { buscarTurma } from '../../../shared/services/salaGeralService.ts';
import type { SalaGeralData } from '../types.ts';

export function useSalaGeralAluno(turmaId?: string) {
    const [data, setData] = useState<SalaGeralData | null>(null);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        if (!turmaId) {
            setErro('Turma não informada.');
            setLoading(false);
            return;
        }

        let cancelado = false;
        setLoading(true);
        setErro(null);

        buscarTurma(turmaId)
            .then((turma) => {
                if (!cancelado) setData({ turma });
            })
            .catch((e: unknown) => {
                if (!cancelado) setErro(e instanceof Error ? e.message : 'Erro ao carregar a turma.');
            })
            .finally(() => {
                if (!cancelado) setLoading(false);
            });

        return () => {
            cancelado = true;
        };
    }, [turmaId]);

    return { data, loading, erro };
}