import { useId, useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    TextField,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { isAxiosError } from 'axios';

import type { Tag } from '../../../shared/services/tagService';

// Hooks do TanStack Query
import { useBuscarTagsDaParticipacao } from '../../../shared/hooks/query/useBuscarTagsDaParticipacao';
import { useBuscarTagsDoTutor } from '../../../shared/hooks/query/useBuscarTagsDoTutor';
import { useCriarTag } from '../../../shared/hooks/create/useCriarTag';
import { useRemoverTagDaParticipacao } from '../../../shared/hooks/delete/useRemoverTagDaParticipacao';
import { useExcluirTag } from '../../../shared/hooks/delete/useExcluirTag';
import { useSalvarTagsDaParticipacao } from '../../../shared/hooks/update/useSalvarTagsDaParticipacao';

import PaginationComponent from '../../../shared/components/PaginationComponent';

interface TagsAlunoProps {
    participacaoId?: string | null;
    nome: string;
    fotoUrl?: string;
    presente: boolean;
    disabled?: boolean;
}

const normalizar = (nome: string) =>
    nome.trim().replace(/\s+/g, ' ').toLowerCase();

const estiloTag = {
    backgroundColor: 'var(--tutoria-fundo-info, #E8F1F8)',
    color: 'var(--tutoria-link, #0066B3)',
    fontWeight: 500,
    maxWidth: '100%',
    '& .MuiChip-deleteIcon': {
        color: '#AACDE8',
        '&:hover': { color: 'var(--tutoria-link, #0066B3)' },
    },
};

export function TagsAluno({
    participacaoId,
    nome,
    fotoUrl,
    presente,
    disabled = false,
}: TagsAlunoProps) {
    const tituloId = useId();
    const [aberto, setAberto] = useState(false);
    const [novaTag, setNovaTag] = useState('');
    const [erroLocal, setErroLocal] = useState('');
    const [tagParaExcluir, setTagParaExcluir] = useState<Tag | null>(null);

    const [paginaCatalogo, setPaginaCatalogo] = useState(0);
    const tamanhoPaginaCatalogo = 8;
    const userIdTutor = 'tutor-atual'; // ID de contexto ou gerenciado globalmente se necessário

    // 1. Hook para buscar as tags da participação do aluno
    const { 
        data: tagsAluno = [], 
        isLoading: carregandoTagsAluno, 
        error: erroTagsAluno 
    } = useBuscarTagsDaParticipacao(participacaoId || '', Boolean(participacaoId));

    // 2. Hook para buscar o catálogo de tags do tutor paginado
    const { 
        data: resultadoCatalogo, 
        isLoading: carregandoCatalogo 
    } = useBuscarTagsDoTutor(userIdTutor, paginaCatalogo, tamanhoPaginaCatalogo, aberto);

    const catalogo = resultadoCatalogo?.content ?? [];
    const totalPaginasCatalogo = resultadoCatalogo?.totalPages ?? 0;

    // Estado local para manipulação otimista/selecionada no modal
    const [selecionadas, setSelecionadas] = useState<Tag[]>([]);

    // Mutações TanStack Query
    const criarTagMutation = useCriarTag();
    const excluirTagMutation = useExcluirTag();
    const removerTagMutation = useRemoverTagDaParticipacao();
    const salvarTagsMutation = useSalvarTagsDaParticipacao();

    const podeAlterar = Boolean(participacaoId) && presente && !disabled;

    const fechar = () => {
        if (!salvarTagsMutation.isPending && !criarTagMutation.isPending) {
            setAberto(false);
        }
    };

    const abrirModal = () => {
        setSelecionadas(tagsAluno);
        setPaginaCatalogo(0);
        setErroLocal('');
        setNovaTag('');
        setAberto(true);
    };

    const selecionar = (tag: Tag) => {
        if (!podeAlterar) return;
        setSelecionadas((atuais) =>
            atuais.some((item) => item.id === tag.id)
                ? atuais
                : [...atuais, tag],
        );
    };

    const inserir = async () => {
        const nomeNormalizado = normalizar(novaTag);
        if (!podeAlterar || !nomeNormalizado || nomeNormalizado.length > 100) return;

        const existente = catalogo.find(
            (tag) => normalizar(tag.nome) === nomeNormalizado,
        );

        if (existente) {
            selecionar(existente);
            setNovaTag('');
            return;
        }

        setErroLocal('');
        try {
            const criada = await criarTagMutation.mutateAsync(nomeNormalizado);
            setSelecionadas((atuais) => [...atuais, criada]);
            setNovaTag('');
        } catch {
            setErroLocal('Não foi possível criar a tag. Ela pode já existir.');
        }
    };

    const salvar = async () => {
        if (!participacaoId || !podeAlterar) return;
        setErroLocal('');

        try {
            await salvarTagsMutation.mutateAsync({
                participacaoId,
                selecionadas,
            });
            setAberto(false);
        } catch {
            setErroLocal(
                'Não foi possível concluir todas as alterações. ' +
                'Clique em Salvar novamente para tentar concluir.',
            );
        }
    };

    const removerDoCartao = async (tag: Tag) => {
        if (!participacaoId || !podeAlterar) return;
        setErroLocal('');

        try {
            await removerTagMutation.mutateAsync({
                participacaoId,
                tagId: tag.id,
            });
        } catch {
            setErroLocal('Não foi possível remover a tag. Atualize e tente novamente.');
        }
    };

    const excluirDoCatalogo = async () => {
        if (!tagParaExcluir) return;
        const tagId = tagParaExcluir.id;

        const selecaoPendente =
            selecionadas.some((tag) => tag.id === tagId) &&
            !tagsAluno.some((tag) => tag.id === tagId);

        if (selecaoPendente) {
            setErroLocal('Salve ou remova esta seleção antes de excluir a tag.');
            setTagParaExcluir(null);
            return;
        }

        setErroLocal('');
        try {
            await excluirTagMutation.mutateAsync(tagId);
            setTagParaExcluir(null);
        } catch (error) {
            setTagParaExcluir(null);
            if (isAxiosError(error) && error.response?.status === 403) {
                setErroLocal('Exclusão não permitida. Você só pode excluir tags próprias.');
            } else {
                setErroLocal('Não foi possível excluir a tag. Tente novamente.');
            }
        }
    };

    const mensagemErro = erroLocal || (erroTagsAluno instanceof Error ? erroTagsAluno.message : '');

    return (
        <>
            <Box display="flex" flexWrap="wrap" gap={1} mt={2}>
                {tagsAluno.map((tag) => (
                    <Chip
                        key={tag.id}
                        label={tag.nome}
                        title={tag.nome}
                        size="small"
                        sx={estiloTag}
                        onDelete={
                            podeAlterar
                                ? () => void removerDoCartao(tag)
                                : undefined
                        }
                    />
                ))}

                <Button
                    size="small"
                    startIcon={<AddIcon />}
                    disabled={!presente || disabled}
                    onClick={abrirModal}
                    sx={{
                        border: '1px dashed var(--tutoria-borda-destaque, #8BBCE0)',
                        borderRadius: 2,
                        color: 'var(--tutoria-link, #0066B3)',
                        textTransform: 'none',
                        fontSize: 12,
                        py: 0.25,
                    }}
                >
                    Adicionar tag
                </Button>
            </Box>

            {!aberto && mensagemErro && (
                <Alert severity="error" sx={{ my: 1 }}>{mensagemErro}</Alert>
            )}

            <Dialog
                open={aberto}
                onClose={fechar}
                disableEscapeKeyDown={salvarTagsMutation.isPending || criarTagMutation.isPending}
                aria-labelledby={tituloId}
                fullWidth
                maxWidth="xs"
                scroll="paper"
            >
                <Box
                    aria-hidden="true"
                    sx={{
                        width: 34,
                        height: 4,
                        borderRadius: 2,
                        bgcolor: 'var(--tutoria-superficie-sutil, #D9D9D9)',
                        mx: 'auto',
                        mt: 1.25,
                        flexShrink: 0,
                    }}
                />

                <DialogTitle
                    component="div"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 2, sm: 2.5 }, py: { xs: 1.5, sm: 2 } }}
                >
                    <Avatar src={fotoUrl} alt={nome} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography id={tituloId} component="h2" sx={{ fontSize: 16, fontWeight: 700, color: 'var(--tutoria-texto, #172033)' }}>
                            Adicionar Tags
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            Para {nome}
                        </Typography>
                    </Box>
                    <IconButton
                        aria-label="Fechar painel de tags"
                        disabled={salvarTagsMutation.isPending}
                        onClick={fechar}
                        size="small"
                        sx={{ bgcolor: 'var(--tutoria-superficie-sutil, #F1F5F9)', color: 'var(--tutoria-texto-secundario, #94A3B8)' }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers sx={{ px: { xs: 2, sm: 2.5 }, py: { xs: 1.5, sm: 2 } }}>
                    {!participacaoId && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                            As tags deste aluno ainda não estão disponíveis. Clique em "Salvar chamada" para registrar a participação primeiro.
                        </Alert>
                    )}

                    {mensagemErro && <Alert severity="error" sx={{ mb: 2 }}>{mensagemErro}</Alert>}

                    {carregandoTagsAluno ? (
                        <Box display="flex" justifyContent="center" py={4}>
                            <CircularProgress size={28} />
                        </Box>
                    ) : (
                        <>
                            <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'var(--tutoria-texto-secundario, #64748B)', mb: 1 }}>
                                TAGS NESTE ALUNO
                            </Typography>

                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, maxHeight: 104, overflowY: 'auto', mb: 3 }}>
                                {selecionadas.map((tag) => (
                                    <Chip
                                        key={tag.id}
                                        label={tag.nome}
                                        size="small"
                                        sx={estiloTag}
                                        onDelete={
                                            podeAlterar
                                                ? () => setSelecionadas((atuais) => atuais.filter((item) => item.id !== tag.id))
                                                : undefined
                                        }
                                    />
                                ))}
                                {selecionadas.length === 0 && (
                                    <Typography variant="caption" color="text.secondary">
                                        Nenhuma tag selecionada.
                                    </Typography>
                                )}
                            </Box>

                            <Typography sx={{ fontSize: 12, fontWeight: 600, mb: 1 }}>
                                ADICIONAR TAG PERSONALIZADA
                            </Typography>

                            <TextField
                                fullWidth
                                size="small"
                                placeholder="Digite nova tag..."
                                value={novaTag}
                                disabled={!podeAlterar}
                                onChange={(event) => setNovaTag(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        void inserir();
                                    }
                                }}
                                slotProps={{
                                    input: {
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    disabled={!podeAlterar || !normalizar(novaTag) || criarTagMutation.isPending}
                                                    onClick={() => void inserir()}
                                                    sx={{ borderRadius: 5, textTransform: 'none', bgcolor: '#196BB3', boxShadow: 'none' }}
                                                >
                                                    Inserir
                                                </Button>
                                            </InputAdornment>
                                        ),
                                        sx: { borderRadius: 2, pr: 0.5 },
                                    },
                                }}
                            />

                            <Typography sx={{ fontSize: 12, fontWeight: 600, mt: 2.5, mb: 1 }}>
                                TAGS RÁPIDAS
                            </Typography>

                            {carregandoCatalogo ? (
                                <Box display="flex" justifyContent="center" py={2}>
                                    <CircularProgress size={24} />
                                </Box>
                            ) : (
                                <>
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                            gap: '8px',
                                            maxHeight: '100px',
                                            overflowY: 'auto',
                                            overflowX: 'hidden',
                                            width: '100%',
                                        }}
                                    >
                                        {catalogo.map((tag) => {
                                            const marcada = selecionadas.some((item) => item.id === tag.id);
                                            const selecaoPendente = marcada && !tagsAluno.some((item) => item.id === tag.id);


                                            return (
                                                <Box
                                                    key={tag.id}
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 0.5,
                                                        minWidth: 0,
                                                        width: '100%',
                                                    }}
                                                >
                                                    <Chip
                                                        label={tag.nome}
                                                        size="small"
                                                        disabled={!podeAlterar}
                                                        onClick={() => selecionar(tag)}
                                                        icon={
                                                            marcada
                                                                ? <CheckIcon fontSize="small" />
                                                                : <AddIcon fontSize="small" />
                                                        }
                                                        sx={{
                                                            flex: 1,
                                                            minWidth: 0,
                                                            height: 32,
                                                            justifyContent: 'flex-start',

                                                            bgcolor: marcada
                                                                ? 'var(--tutoria-fundo-info, #E8F1F8)'
                                                                : 'var(--tutoria-superficie-sutil, #F0F0F0)',

                                                            color: marcada
                                                                ? 'var(--tutoria-link, #0066B3)'
                                                                : 'var(--tutoria-texto-secundario, #626262)',

                                                            '& .MuiChip-label': {
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                                minWidth: 0,
                                                                px: 1,
                                                            },

                                                            '& .MuiChip-icon': {
                                                                flexShrink: 0,
                                                                marginLeft: '8px',
                                                                marginRight: '-4px',
                                                            },
                                                        }}
                                                    />

                                                    <IconButton
                                                        size="small"
                                                        aria-label={`Excluir tag ${tag.nome}`}
                                                        disabled={salvarTagsMutation.isPending || selecaoPendente}
                                                        onClick={() => setTagParaExcluir(tag)}
                                                        sx={{
                                                            width: 30,
                                                            height: 30,
                                                            flexShrink: 0,
                                                            color: 'var(--tutoria-texto-secundario, #64748B)',
                                                        }}
                                                    >
                                                        <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                                    </IconButton>
                                                </Box>
                                            );

                                        })}
                                    </Box>

                                    {totalPaginasCatalogo > 1 && (
                                        <PaginationComponent
                                            paginaAtual={paginaCatalogo}
                                            totalPaginas={totalPaginasCatalogo}
                                            onChange={setPaginaCatalogo}
                                        />
                                    )}
                                </>
                            )}
                        </>
                    )}
                </DialogContent>

                <DialogActions sx={{ px: { xs: 2, sm: 2.5 }, pb: { xs: 2, sm: 2.5 }, pt: 1 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        disabled={!podeAlterar || salvarTagsMutation.isPending}
                        onClick={() => void salvar()}
                        sx={{ borderRadius: 3, bgcolor: '#196BB3', textTransform: 'none', boxShadow: 'none' }}
                    >
                        {salvarTagsMutation.isPending ? 'Salvando...' : 'Salvar'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Dialog de exclusão de tag do catálogo */}
            <Dialog
                open={tagParaExcluir !== null}
                onClose={() => !excluirTagMutation.isPending && setTagParaExcluir(null)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>Excluir tag do catálogo?</DialogTitle>
                <DialogContent>
                    <Typography>
                        A tag “{tagParaExcluir?.nome}” deixará de aparecer nas opções disponíveis.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={excluirTagMutation.isPending} onClick={() => setTagParaExcluir(null)}>
                        Cancelar
                    </Button>
                    <Button
                        variant="contained"
                        color="error"
                        disabled={excluirTagMutation.isPending}
                        onClick={() => void excluirDoCatalogo()}
                    >
                        {excluirTagMutation.isPending ? 'Excluindo...' : 'Excluir'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}