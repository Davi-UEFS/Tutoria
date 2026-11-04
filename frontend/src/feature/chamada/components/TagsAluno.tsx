import { useEffect, useId, useState } from 'react';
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
import { tagService, type Tag } from '../../../shared/services/tagService';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { isAxiosError } from 'axios';
import PaginationComponent from '../../../shared/components/PaginationComponent';

interface TagsAlunoProps {
    participacaoId?: string | null;
    nome: string;
    fotoUrl?: string;
    presente: boolean;
}

const normalizar = (nome: string) =>
    nome.trim().replace(/\s+/g, ' ').toLowerCase();

const estiloTag = {
    backgroundColor: '#E8F1F8',
    color: '#0066B3',
    fontWeight: 500,
    maxWidth: '100%',
    '& .MuiChip-deleteIcon': {
        color: '#AACDE8',
        '&:hover': { color: '#0066B3' },
    },
};

export function TagsAluno({
    participacaoId,
    nome,
    fotoUrl,
    presente,
}: TagsAlunoProps) {
    const tituloId = useId();
    const [aberto, setAberto] = useState(false);
    const [catalogo, setCatalogo] = useState<Tag[]>([]);
    const [confirmadas, setConfirmadas] = useState<Tag[]>([]);
    const [selecionadas, setSelecionadas] = useState<Tag[]>([]);
    const [novaTag, setNovaTag] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [ocupado, setOcupado] = useState(false);
    const [leituraOk, setLeituraOk] = useState(false);
    const [erro, setErro] = useState('');
    const [tentativa, setTentativa] = useState(0);
    const [tagParaExcluir, setTagParaExcluir] = useState<Tag | null>(null);

    const [paginaCatalogo, setPaginaCatalogo] = useState(0);
    const [totalPaginasCatalogo, setTotalPaginasCatalogo] = useState(0);
    const [carregandoCatalogo, setCarregandoCatalogo] = useState(false);
    const [atualizacaoCatalogo, setAtualizacaoCatalogo] = useState(0);

    const tamanhoPaginaCatalogo = 8;

    useEffect(() => {
        let ativo = true;

        async function carregar() {
            setCarregando(true);
            setLeituraOk(false);
            setErro('');
            setNovaTag('');

            try {
                const tagsAluno = participacaoId
                    ? await tagService.listarDoAluno(participacaoId)
                    : [];

                if (!ativo) return;

                setConfirmadas(tagsAluno);
                setSelecionadas(tagsAluno);


                setLeituraOk(true);
            } catch {
                if (ativo) {
                    setErro('Não foi possível carregar as tags. Tente novamente.');
                }
            } finally {
                if (ativo) setCarregando(false);
            }
        }

        void carregar();

        return () => {
            ativo = false;
        };
    }, [participacaoId, aberto, tentativa]);

    useEffect(() => {
        let ativo = true;

        async function carregarCatalogo() {
            if (!aberto) return;

            setCarregandoCatalogo(true);

            try {
                let resultado = await tagService.listar(
                    paginaCatalogo,
                    tamanhoPaginaCatalogo,
                );

                // Se a página atual ficou vazia após uma exclusão,
                // volta automaticamente para a página anterior.
                if (resultado.content.length === 0 && paginaCatalogo > 0) {
                    const paginaAnterior = paginaCatalogo - 1;

                    resultado = await tagService.listar(
                        paginaAnterior,
                        tamanhoPaginaCatalogo,
                    );

                    if (ativo) {
                        setPaginaCatalogo(paginaAnterior);
                    }
                }

                if (!ativo) return;

                setCatalogo(resultado.content);
                setTotalPaginasCatalogo(resultado.totalPages);
            } catch (error) {
                if (ativo) {
                    console.error('Erro ao carregar catálogo de tags:', error);
                    setErro('Não foi possível carregar as opções de tags.');
                }
            } finally {
                if (ativo) setCarregandoCatalogo(false);
            }
        }

        void carregarCatalogo();

        return () => {
            ativo = false;
        };
    }, [aberto, paginaCatalogo, tentativa, atualizacaoCatalogo]);

    const podeAlterar =
        Boolean(participacaoId) &&
        presente &&
        leituraOk &&
        !carregando &&
        !ocupado;

    const fechar = () => {
        if (!ocupado) setAberto(false);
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

        if (!podeAlterar || !nomeNormalizado || nomeNormalizado.length > 100) {
            return;
        }

        const existente = catalogo.find(
            (tag) => normalizar(tag.nome) === nomeNormalizado,
        );

        if (existente) {
            selecionar(existente);
            setNovaTag('');
            return;
        }

        setOcupado(true);
        setErro('');

        try {
            const criada = await tagService.criar(nomeNormalizado);

            setAtualizacaoCatalogo((atual) => atual + 1);

            setSelecionadas((atuais) => [...atuais, criada]);
            setNovaTag('');
        } catch {
            setErro(
                'Não foi possível criar a tag. Ela pode já existir. ' +
                'Feche e abra o painel para atualizar as opções.',
            );
        } finally {
            setOcupado(false);
        }
    };

    const salvar = async () => {
        if (!participacaoId || !podeAlterar) return;

        setOcupado(true);
        setErro('');

        try {
            const resultado = await tagService.salvarSelecao(
                participacaoId,
                selecionadas,
            );

            setConfirmadas(resultado);
            setAberto(false);
        } catch {
            // As rotas são individuais: parte das alterações pode ter sido salva.
            try {
                const atuais = await tagService.listarDoAluno(participacaoId);
                setConfirmadas(atuais);
            } catch {
                // Mantém a seleção para permitir uma nova tentativa.
            }

            setErro(
                'Não foi possível concluir todas as alterações. ' +
                'Clique em Salvar novamente para tentar concluir.',
            );
        } finally {
            setOcupado(false);
        }
    };

    const removerDoCartao = async (tag: Tag) => {
        if (!participacaoId || !podeAlterar) return;

        setOcupado(true);
        setErro('');

        try {
            await tagService.remover(participacaoId, tag.id);
            setConfirmadas((atuais) =>
                atuais.filter((item) => item.id !== tag.id),
            );
        } catch {
            setErro('Não foi possível remover a tag. Atualize e tente novamente.');
        } finally {
            setOcupado(false);
        }
    };

    const excluirDoCatalogo = async () => {
        if (!tagParaExcluir || ocupado || carregando || !leituraOk) return;

        const tagId = tagParaExcluir.id;

        const selecaoPendente =
            selecionadas.some((tag) => tag.id === tagId) &&
            !confirmadas.some((tag) => tag.id === tagId);

        if (selecaoPendente) {
            setErro('Salve ou remova esta seleção antes de excluir a tag.');
            setTagParaExcluir(null);
            return;
        }

        setOcupado(true);
        setErro('');

        try {
            await tagService.excluir(tagId);

            setAtualizacaoCatalogo((atual) => atual + 1);


            setTagParaExcluir(null);
        } catch (error) {
            setTagParaExcluir(null);

            if (isAxiosError(error) && error.response?.status === 403) {
                setErro(
                    'Exclusão não permitida. Você só pode excluir tags próprias; ' +
                    'tags globais são protegidas.',
                );
            } else {
                setErro('Não foi possível excluir a tag. Tente novamente.');
            }
        } finally {
            setOcupado(false);
        }
    };

    const feedbackErro = erro ? (
        <Alert
            severity="error"
            sx={{ my: 1 }}
            action={
                !leituraOk && !ocupado ? (
                    <Button
                        color="inherit"
                        size="small"
                        onClick={() => setTentativa((valor) => valor + 1)}
                    >
                        Tentar novamente
                    </Button>
                ) : undefined
            }
        >
            {erro}
        </Alert>
    ) : null;

    return (
        <>
            <Box display="flex" flexWrap="wrap" gap={1} mt={2}>
                {confirmadas.map((tag) => (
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
                    disabled={!presente || ocupado}
                    onClick={() => { setPaginaCatalogo(0), setAberto(true)}}
                    sx={{
                        border: '1px dashed #8BBCE0',
                        borderRadius: 2,
                        color: '#0066B3',
                        textTransform: 'none',
                        fontSize: 12,
                        py: 0.25,
                    }}
                >
                    Adicionar tag
                </Button>
            </Box>

            {!aberto && feedbackErro}

            <Dialog
                open={aberto}
                onClose={fechar}
                disableEscapeKeyDown={ocupado}
                aria-labelledby={tituloId}
                fullWidth
                maxWidth="xs"
                scroll="paper"
                sx={{
                    '& .MuiDialog-container': {
                        alignItems: { xs: 'flex-end', sm: 'center' },
                    },
                }}
                slotProps={{
                    paper: {
                        sx: {
                            m: { xs: 1, sm: 3 },
                            width: { xs: 'calc(100% - 16px)', sm: 420 },
                            maxHeight: 'calc(100dvh - 32px)',
                            borderRadius: '24px',
                        },
                    },
                }}
            >
                <Box
                    aria-hidden="true"
                    sx={{
                        width: 34,
                        height: 4,
                        borderRadius: 2,
                        bgcolor: '#D9D9D9',
                        mx: 'auto',
                        mt: 1.25,
                        flexShrink: 0,
                    }}
                />

                <DialogTitle
                    component="div"
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        px: 2,
                        py: 2,
                    }}
                >
                    <Avatar src={fotoUrl} alt={nome} />

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            id={tituloId}
                            component="h2"
                            sx={{ fontSize: 16, fontWeight: 700, color: '#172033' }}
                        >
                            Adicionar Tags
                        </Typography>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', overflowWrap: 'anywhere' }}
                        >
                            Para {nome}
                        </Typography>
                    </Box>

                    <IconButton
                        aria-label="Fechar painel de tags"
                        disabled={ocupado}
                        onClick={fechar}
                        size="small"
                        sx={{ bgcolor: '#F1F5F9', color: '#94A3B8' }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers sx={{ px: 2, py: 2 }}>
                    {!participacaoId && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                            As tags deste aluno ainda não estão disponíveis.
                            Clique em "Salvar chamada" para tornar as tags deste aluno disponíveis
                        </Alert>
                    )}

                    {feedbackErro}

                    {carregando ? (
                        <Box display="flex" justifyContent="center" py={4}>
                            <CircularProgress size={28} aria-label="Carregando tags" />
                        </Box>
                    ) : (
                        <>
                            <Typography
                                sx={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: '#64748B',
                                    mb: 1,
                                }}
                            >
                                TAGS NESTE ALUNO
                            </Typography>

                            <Box
                                sx={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: 1,
                                    maxHeight: 104,
                                    overflowY: 'auto',
                                    mb: 3,
                                }}
                            >
                                {selecionadas.map((tag) => (
                                    <Chip
                                        key={tag.id}
                                        label={tag.nome}
                                        title={tag.nome}
                                        size="small"
                                        sx={estiloTag}
                                        onDelete={
                                            podeAlterar
                                                ? () =>
                                                    setSelecionadas((atuais) =>
                                                        atuais.filter((item) => item.id !== tag.id),
                                                    )
                                                : undefined
                                        }
                                    />
                                ))}

                                {selecionadas.length === 0 && (
                                    <Typography variant="caption" color="text.secondary">
                                        {participacaoId
                                            ? 'Nenhuma tag selecionada.'
                                            : 'Aguardando dados da participação.'}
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
                                    htmlInput: {
                                        maxLength: 100,
                                        'aria-label': 'Nome da nova tag',
                                    },
                                    input: {
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    endIcon={<AddIcon />}
                                                    disabled={!podeAlterar || !normalizar(novaTag)}
                                                    onClick={() => void inserir()}
                                                    sx={{
                                                        borderRadius: 5,
                                                        textTransform: 'none',
                                                        bgcolor: '#196BB3',
                                                        boxShadow: 'none',
                                                        minWidth: 82,
                                                    }}
                                                >
                                                    Inserir
                                                </Button>
                                            </InputAdornment>
                                        ),
                                        sx: { borderRadius: 2, pr: 0.5 },
                                    },
                                }}
                            />

                            <Typography
                                id={`${tituloId}-rapidas`}
                                sx={{ fontSize: 12, fontWeight: 600, mt: 2.5, mb: 1 }}
                            >
                                TAGS RÁPIDAS
                            </Typography>

                            {carregandoCatalogo ? (
                                <Box display="flex" justifyContent="center" py={2}>
                                    <CircularProgress size={24} />
                                </Box>
                            ) : (
                                <>

                            <Box
                                role="region"
                                aria-labelledby={`${tituloId}-rapidas`}
                                tabIndex={0}
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                    gridAutoRows: '28px',
                                    gap: '8px',
                                    maxHeight: '100px',
                                    overflowY: 'auto',
                                    overscrollBehavior: 'contain',
                                    scrollbarWidth: 'thin',
                                    scrollbarGutter: 'stable',
                                    pr: 0.5,
                                }}
                            >
                                {catalogo.map((tag) => {
                                    const marcada = selecionadas.some(
                                        (item) => item.id === tag.id,
                                    );
                                    const selecaoPendente =
                                        marcada && !confirmadas.some((item) => item.id === tag.id
                                        );

                                    return (
                                        <Box
                                            key={tag.id}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                minWidth: 0,
                                                gap: 0.25,
                                            }}
                                        >
                                            <Chip
                                                label={tag.nome}
                                                title={tag.nome}
                                                size="small"
                                                disabled={!podeAlterar}
                                                aria-label={
                                                    marcada
                                                        ? `${tag.nome}, já selecionada`
                                                        : `Adicionar ${tag.nome}`
                                                }
                                                onClick={() => selecionar(tag)}
                                                icon={
                                                    marcada
                                                        ? <CheckIcon fontSize="small" />
                                                        : <AddIcon fontSize="small" />
                                                }
                                                sx={{
                                                    flex: 1,
                                                    height: 28,
                                                    minWidth: 0,
                                                    flexDirection: 'row-reverse',
                                                    justifyContent: 'space-between',
                                                    bgcolor: marcada ? '#E8F1F8' : '#F0F0F0',
                                                    color: marcada ? '#0066B3' : '#626262',
                                                    '& .MuiChip-icon': {
                                                        ml: 0,
                                                        mr: 0.5,
                                                        color: 'inherit',
                                                        flexShrink: 0,
                                                    },
                                                    '& .MuiChip-label': {
                                                        minWidth: 0,
                                                        px: 1,
                                                    },
                                                }}
                                            />

                                            <IconButton
                                                size="small"
                                                aria-label={`Excluir ${tag.nome} do catálogo`}
                                                title={
                                                    selecaoPendente
                                                        ? 'Salve ou remova esta seleção antes de excluir a tag'
                                                        : 'Excluir do catálogo'
                                                }
                                                disabled={
                                                    ocupado || carregando || !leituraOk || selecaoPendente
                                                }
                                                onClick={() => setTagParaExcluir(tag)}
                                                sx={{
                                                    width: 28,
                                                    height: 28,
                                                    flexShrink: 0,
                                                    color: '#64748B',
                                                    '&:hover': {
                                                        color: '#C62828',
                                                        bgcolor: '#FEE2E2',
                                                    },
                                                }}
                                            >
                                                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                            </IconButton>
                                        </Box>
                                    );
                                })}
                            </Box>

                            {catalogo.length === 0 && (
                                <Typography variant="caption" color="text.secondary">
                                    Nenhuma tag disponível no catálogo.
                                </Typography>
                            )}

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

                <DialogActions sx={{ p: 2 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        disabled={!podeAlterar}
                        onClick={() => void salvar()}
                        sx={{
                            borderRadius: 3,
                            bgcolor: '#196BB3',
                            textTransform: 'none',
                            boxShadow: 'none',
                        }}
                    >
                        {ocupado ? 'Aguarde...' : 'Salvar'}
                    </Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={tagParaExcluir !== null}
                onClose={() => {
                    if (!ocupado) setTagParaExcluir(null);
                }}
                disableEscapeKeyDown={ocupado}
                aria-labelledby={`${tituloId}-excluir`}
                aria-describedby={`${tituloId}-excluir-descricao`}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle id={`${tituloId}-excluir`}>
                    Excluir tag do catálogo?
                </DialogTitle>

                <DialogContent>
                    <Typography id={`${tituloId}-excluir-descricao`}>
                        A tag “{tagParaExcluir?.nome}” deixará de aparecer nas
                        opções disponíveis. As associações já salvas nos alunos
                        serão preservadas.
                    </Typography>

                </DialogContent>

                <DialogActions>
                    <Button
                        disabled={ocupado}
                        onClick={() => setTagParaExcluir(null)}
                    >
                        Cancelar
                    </Button>

                    <Button
                        variant="contained"
                        color="error"
                        disabled={ocupado}
                        onClick={() => void excluirDoCatalogo()}
                    >
                        {ocupado ? 'Excluindo...' : 'Excluir'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}