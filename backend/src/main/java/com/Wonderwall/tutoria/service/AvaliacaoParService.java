package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Registra, consulta e retifica as avaliações que os alunos fazem em uma sessão.
 *
 * <h2>Conceitos</h2>
 * Todas as avaliações são persistidas como {@link AvaliacaoPar}; o que muda é a relação
 * entre avaliador e avaliado:
 * <ul>
 *   <li><b>Autoavaliação</b>: avaliador e avaliado são o mesmo aluno
 *       ({@link AvaliacaoPar#isAutoavaliacao()}). Só é criada por
 *       {@link #submeterAutoavaliacao} e é a única que o tutor pode retificar.</li>
 *   <li><b>Avaliação por pares</b>: nota que um aluno dá a um colega diferente dele.
 *       Só é criada por {@link #submeterAvaliacoesPares}. Dois alunos podem se avaliar
 *       mutuamente, porque cada direção é um registro distinto.</li>
 *   <li><b>Média das avaliações por pares</b>: média aritmética (2 casas, {@code HALF_UP})
 *       das notas que um aluno <i>recebeu</i> de colegas na sessão, armazenada em
 *       {@link ParticipacaoSessao#getNotaAvaliacaoPares()}.</li>
 *   <li><b>Nota final ponderada da sessão</b>: combina nota do tutor, autoavaliação e
 *       média dos pares ({@link ParticipacaoSessao#getNotaSessaoFinal()}).
 *       <b>Não é calculada por esta classe</b>; aqui só são mantidas as notas
 *       intermediárias {@code notaAutoavaliacao} e {@code notaAvaliacaoPares}.</li>
 * </ul>
 *
 * <h2>Janela de submissão</h2>
 * O aluno só cria ou altera avaliações enquanto a sessão está {@link StatusSessao#EM_ANDAMENTO}
 * e o tipo de avaliação está habilitado na sessão ({@code habilitaAutoavaliacao} /
 * {@code habilitaAvaliacaoPares}). O bloqueio é verificado a cada requisição a partir do
 * status atual da sessão: em qualquer outro status ({@code PLANEJADA}, {@code CONCLUIDA})
 * a submissão lança {@link RegraDeNegocioException}. Não existe trava gravada na própria
 * avaliação: se a sessão voltar a {@code EM_ANDAMENTO}, a edição volta a ser aceita.
 * Sessões {@link StatusSessao#ARQUIVADA} são tratadas como inexistentes em todas as operações.
 * Já a retificação pelo tutor ocorre no sentido inverso: só depois que a sessão está
 * {@link StatusSessao#CONCLUIDA}.
 *
 * <h2>Identificação e autorização</h2>
 * Esta classe <b>não lê o contexto de segurança</b>: confia nos IDs ({@code alunoId},
 * {@code avaliadorId}, {@code tutorId}) que recebe. Cabe ao controller obtê-los com
 * {@link com.Wonderwall.tutoria.util.SecurityUtil#getIdUsuarioAutenticado()} e nunca
 * aceitá-los do corpo, da URL ou de parâmetros da requisição. A partir desse ID o service verifica:
 * <ul>
 *   <li>para o aluno: participação na sessão, presença e perfil {@link Role#ALUNO};</li>
 *   <li>para o tutor: ser o professor da turma da sessão
 *       ({@code sessao.problema.turma.professor}).</li>
 * </ul>
 *
 * <h2>Exceções e status HTTP</h2>
 * Mapeamento feito pelo {@code GlobalExceptionHandler}:
 * {@link ResourceNotFoundException} → 404, {@link AutorizacaoInvalidaException} → 403,
 * {@link RegraDeNegocioException} → 409. As restrições de Bean Validation dos DTOs
 * (nota entre 0 e 10 com 2 casas, justificativas com até 2000 caracteres, lote não vazio)
 * <b>não são verificadas aqui</b> e dependem de {@code @Valid} no controller.
 */
@Service
@AllArgsConstructor
public class AvaliacaoParService {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final AvaliacaoParRepository avaliacaoParRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final SessaoRepository sessaoRepository;
    private final UserRepository userRepository;

    // ====================================================================
    // ALUNO
    // ====================================================================

    /**
     * Cria ou atualiza a autoavaliação do aluno na sessão.
     *
     * <p>Pré-condições, verificadas nesta ordem: a sessão existe e não está arquivada; está
     * {@code EM_ANDAMENTO}; tem a autoavaliação habilitada; o aluno tem
     * {@link ParticipacaoSessao} nela e está presente; o usuário existe e tem perfil
     * {@code ALUNO}.
     *
     * <p>Se a autoavaliação já existe, só é alterada quando a nota ou a justificativa
     * mudam; nesse caso {@code dataAtualizacao} recebe o horário atual. A
     * {@code dataSubmissao} original é mantida. Depois de salvar,
     * {@code ParticipacaoSessao.notaAutoavaliacao} é recalculada com a nota efetiva.
     *
     * @param sessaoId ID da sessão
     * @param alunoId  ID do aluno autenticado, que é ao mesmo tempo avaliador e avaliado
     * @param dto      nota e justificativa opcional
     * @return a autoavaliação salva
     * @throws ResourceNotFoundException     sessão inexistente ou arquivada; usuário inexistente
     * @throws RegraDeNegocioException       sessão fora de andamento; autoavaliação desabilitada;
     *                                       aluno ausente
     * @throws AutorizacaoInvalidaException  aluno sem participação na sessão; usuário sem
     *                                       perfil {@code ALUNO}
     */
    @Transactional
    public AvaliacaoParResponseDTO submeterAutoavaliacao(
            UUID sessaoId, UUID alunoId, AutoavaliacaoRequestDTO dto) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirEmAndamento(sessao);
        exigirHabilitado(sessao.isHabilitaAutoavaliacao(),
                "Autoavaliação desabilitada nesta sessão");

        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, alunoId);
        exigirPresente(participacao);

        Usuario aluno = buscarAluno(alunoId);

        // Se existir, manda o retornado para atualizar.
        // Se não existir, cria uma nova.
        AvaliacaoPar existente = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessaoId, alunoId, alunoId)
                .orElse(null);

        AvaliacaoPar avaliacao = montarOuAtualizar(
                existente, sessao, aluno, aluno,
                dto.nota(), dto.justificativa(), LocalDateTime.now(FUSO));

        AvaliacaoPar salva = avaliacaoParRepository.save(avaliacao);

        recalcularNotaAutoavaliacao(sessaoId, alunoId);

        return AvaliacaoParResponseDTO.toDTO(salva);
    }

    /**
     * Cria ou atualiza, em lote, as notas que o avaliador dá aos colegas da sessão.
     *
     * <p>Pré-condições: a sessão existe e não está arquivada; está {@code EM_ANDAMENTO};
     * tem a avaliação por pares habilitada; o avaliador está presente.
     *
     * <p>Cada item do lote é validado: não pode ser o próprio avaliador (para isso existe
     * {@link #submeterAutoavaliacao}), o avaliado precisa estar presente e não pode haver
     * avaliado repetido. A primeira falha encerra a operação. Depois o avaliador precisa
     * existir e ter perfil {@code ALUNO}.
     *
     * <p>A operação é atômica: um erro em qualquer item desfaz o lote inteiro. Para cada
     * item, a avaliação já existente na direção avaliador → avaliado é atualizada (mesma
     * regra de {@code dataAtualizacao} da autoavaliação); se não existir, é criada.
     * Avaliações de colegas que ficaram fora do lote não são alteradas nem removidas,
     * então o aluno pode enviar as notas aos poucos. No fim,
     * {@code ParticipacaoSessao.notaAvaliacaoPares} é recalculada para cada avaliado do lote.
     *
     * @param sessaoId    ID da sessão
     * @param avaliadorId ID do aluno autenticado que está avaliando
     * @param dto         lista de notas por colega
     * @return as avaliações do lote, já salvas, na ordem em que foram enviadas
     * @throws ResourceNotFoundException     sessão inexistente ou arquivada; avaliador inexistente
     * @throws RegraDeNegocioException       sessão fora de andamento; avaliação por pares
     *                                       desabilitada; avaliador ou avaliado ausente (inclusive
     *                                       sem participação); autoavaliação no lote; colega repetido
     * @throws AutorizacaoInvalidaException  avaliador sem perfil {@code ALUNO}
     */
    @Transactional
    public List<AvaliacaoParResponseDTO> submeterAvaliacoesPares(
            UUID sessaoId, UUID avaliadorId, AvaliacaoParesLoteRequestDTO dto) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirEmAndamento(sessao);
        exigirHabilitado(sessao.isHabilitaAvaliacaoPares(),
                "Avaliação por pares desabilitada nesta sessão");

        Set<UUID> presentes = participacaoSessaoRepository.findAlunoIdsPresentes(sessaoId);

        if (!presentes.contains(avaliadorId)) {
            throw new RegraDeNegocioException("Aluno não esteve presente nesta sessão");
        }

        // Validação do lote
        Set<UUID> avaliadosDoLote = new LinkedHashSet<>();
        for (NotaColegaRequestDTO item : dto.avaliacoes()) {
            UUID avaliadoId = item.avaliadoId();

            if (avaliadoId.equals(avaliadorId)) {
                throw new RegraDeNegocioException(
                        "Para avaliar a si mesmo, use a autoavaliação");
            }
            if (!presentes.contains(avaliadoId)) {
                throw new RegraDeNegocioException(
                        "O colega avaliado não esteve presente nesta sessão");
            }
            if (!avaliadosDoLote.add(avaliadoId)) {
                throw new RegraDeNegocioException("Colega repetido no envio");
            }
        }

        Usuario avaliador = buscarAluno(avaliadorId);

        // Avaliações já existentes do avaliador nesta sessão, indexadas pelo avaliado
        Map<UUID, AvaliacaoPar> existentes = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_Id(sessaoId, avaliadorId)
                .stream()
                .collect(Collectors.toMap(a -> a.getAvaliado().getId(), Function.identity()));

        LocalDateTime agora = LocalDateTime.now(FUSO);
        List<AvaliacaoPar> avaliacoes = new ArrayList<>();

        for (NotaColegaRequestDTO item : dto.avaliacoes()) {
            // Os avaliados já foram validados como presentes, então existem
            Usuario avaliado = userRepository.getReferenceById(item.avaliadoId());

            avaliacoes.add(montarOuAtualizar(
                    existentes.get(item.avaliadoId()), sessao, avaliador, avaliado,
                    item.nota(), item.justificativa(), agora));
        }

        List<AvaliacaoPar> salvas = avaliacaoParRepository.saveAll(avaliacoes);

        // Uma recalculada por avaliado
        for (UUID avaliadoId : avaliadosDoLote) {
            recalcularNotaAvaliacaoPares(sessaoId, avaliadoId);
        }

        return salvas.stream().map(AvaliacaoParResponseDTO::toDTO).toList();
    }

    /**
     * Retorna, para a tela do aluno, as avaliações que ele fez na sessão e o que ainda falta.
     *
     * <p>Exige que a sessão não esteja arquivada e que o aluno tenha participação nela.
     * A presença <b>não</b> é exigida para consultar e o perfil do usuário não é verificado.
     * Funciona em qualquer status de sessão, inclusive depois da conclusão.
     *
     * <p>Os indicadores {@code autoavaliacaoEditavel} e {@code paresEditavel} são verdadeiros
     * só quando a sessão está {@code EM_ANDAMENTO}, o aluno está presente e o tipo de
     * avaliação está habilitado, ou seja, as mesmas condições que as submissões verificam.
     * Quando são falsos, a interface deve mostrar os registros apenas para leitura.
     *
     * <p>{@code colegasPendentes} lista os colegas presentes que o aluno ainda não avaliou.
     * A pendência é calculada pela ausência de registro: não há coluna de pendência no
     * banco. A lista só é preenchida quando {@code paresEditavel} é verdadeiro e fica vazia
     * nos outros casos. {@code autoavaliacao} é {@code null} se o aluno ainda não enviou a sua.
     *
     * <p>Somente leitura; não altera o banco.
     *
     * @param sessaoId ID da sessão
     * @param alunoId  ID do aluno autenticado
     * @return autoavaliação, avaliações feitas aos colegas, colegas pendentes e indicadores
     *         de edição
     * @throws ResourceNotFoundException    sessão inexistente ou arquivada
     * @throws AutorizacaoInvalidaException aluno sem participação na sessão
     */
    @Transactional(readOnly = true)
    public MinhasAvaliacoesResponseDTO consultarMinhasAvaliacoes(UUID sessaoId, UUID alunoId) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, alunoId);

        boolean podeEditar = sessao.getStatus() == StatusSessao.EM_ANDAMENTO
                && participacao.isPresente();

        boolean autoavaliacaoEditavel = podeEditar && sessao.isHabilitaAutoavaliacao();
        boolean paresEditavel = podeEditar && sessao.isHabilitaAvaliacaoPares();

        AvaliacaoParResponseDTO autoavaliacao = null;
        List<AvaliacaoParResponseDTO> avaliacoesColegas = new ArrayList<>();

        for (AvaliacaoPar a : avaliacaoParRepository
                .findBySessao_IdAndAvaliador_Id(sessaoId, alunoId)) {
            if (a.isAutoavaliacao()) {
                autoavaliacao = AvaliacaoParResponseDTO.toDTO(a);
            } else {
                avaliacoesColegas.add(AvaliacaoParResponseDTO.toDTO(a));
            }
        }

        List<UUID> colegasPendentes = paresEditavel
                ? avaliacaoParRepository.findColegasPendentes(sessaoId, alunoId)
                : List.of();

        return new MinhasAvaliacoesResponseDTO(
                autoavaliacaoEditavel,
                paresEditavel,
                autoavaliacao,
                avaliacoesColegas,
                colegasPendentes);
    }

    // ====================================================================
    // TUTOR
    // ====================================================================

    /**
     * Retorna, para a tela do tutor, as autoavaliações enviadas na sessão e os alunos que
     * ainda não enviaram a sua.
     *
     * <p>Exige que a sessão não esteja arquivada e que {@code tutorId} seja o professor da
     * turma da sessão. Funciona em qualquer status de sessão.
     *
     * <ul>
     *   <li>{@code retificavel}: verdadeiro só com a sessão {@code CONCLUIDA}, que é a
     *       condição exigida por {@link #retificarAutoavaliacao}.</li>
     *   <li>{@code autoavaliacoes}: todas as autoavaliações gravadas na sessão, sem filtrar
     *       pela presença atual do aluno.</li>
     *   <li>{@code IdsAlunosSemAutoavaliacao}: alunos <b>presentes</b> sem registro de
     *       autoavaliação. A pendência é calculada pela ausência do registro. Fica vazia
     *       quando a autoavaliação está desabilitada na sessão.</li>
     * </ul>
     *
     * <p>Somente leitura; não altera o banco.
     *
     * @param sessaoId ID da sessão
     * @param tutorId  ID do usuário autenticado
     * @return autoavaliações, pendentes e indicador de retificação
     * @throws ResourceNotFoundException    sessão inexistente ou arquivada
     * @throws AutorizacaoInvalidaException o usuário não é o tutor da turma da sessão
     */
    @Transactional(readOnly = true)
    public AutoavaliacoesSessaoResponseDTO consultarAutoavaliacoesDaSessao(
            UUID sessaoId, UUID tutorId) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirTutorDaSessao(sessao, tutorId);

        boolean retificavel = sessao.getStatus() == StatusSessao.CONCLUIDA;

        List<AvaliacaoParResponseDTO> autoavaliacoes = avaliacaoParRepository
                .findAutoavaliacoesDaSessao(sessaoId)
                .stream()
                .map(AvaliacaoParResponseDTO::toDTO)
                .toList();

        // Com a autoavaliação desabilitada, "sem autoavaliação" seria todo mundo
        List<UUID> alunosSemAutoavaliacao = sessao.isHabilitaAutoavaliacao()
                ? avaliacaoParRepository.findAlunosSemAutoavaliacao(sessaoId)
                : List.of();

        return new AutoavaliacoesSessaoResponseDTO(
                retificavel, autoavaliacoes, alunosSemAutoavaliacao);
    }

    /**
     * Permite ao tutor corrigir a nota de uma autoavaliação, registrando uma justificativa.
     *
     * <p>Pré-condições, verificadas nesta ordem: a avaliação existe; a sessão dela não está
     * arquivada; {@code tutorId} é o professor da turma; a sessão está {@code CONCLUIDA}.
     * A entidade ({@link AvaliacaoPar#retificar}) ainda exige que a avaliação seja uma
     * autoavaliação com status {@link StatusAvaliacao#SUBMETIDA}. Por isso cada
     * autoavaliação só pode ser retificada uma vez.
     *
     * <p>A nota e a justificativa originais do aluno são mantidas. São gravados
     * {@code notaRetificada}, {@code justificativaTutor} e {@code dataRetificacao}, e o
     * status muda para {@code RETIFICADA}. A partir daí, a nota efetiva
     * ({@link AvaliacaoPar#getNotaEfetiva()}) é a retificada, e
     * {@code ParticipacaoSessao.notaAutoavaliacao} do aluno é recalculada com ela.
     *
     * @param avaliacaoId ID da autoavaliação
     * @param tutorId     ID do usuário autenticado
     * @param dto         nova nota e justificativa do tutor
     * @return a autoavaliação retificada
     * @throws ResourceNotFoundException    avaliação inexistente; sessão arquivada
     * @throws AutorizacaoInvalidaException o usuário não é o tutor da turma da sessão; o aluno
     *                                      avaliado não tem mais participação na sessão (lançada
     *                                      ao recalcular a nota)
     * @throws RegraDeNegocioException      sessão não concluída; a avaliação não é uma
     *                                      autoavaliação; já foi retificada
     */
    @Transactional
    public AvaliacaoParResponseDTO retificarAutoavaliacao(
            UUID avaliacaoId, UUID tutorId, RetificacaoAutoavaliacaoRequestDTO dto) {

        AvaliacaoPar avaliacao = avaliacaoParRepository.findById(avaliacaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada"));

        Sessao sessao = buscarSessaoVisivel(avaliacao.getSessao().getId());
        exigirTutorDaSessao(sessao, tutorId);
        exigirConcluida(sessao);

        // A entity valida: precisa ser autoavaliação e estar SUBMETIDA
        avaliacao.retificar(dto.novaNota(), dto.justificativa(), LocalDateTime.now(FUSO));

        AvaliacaoPar salva = avaliacaoParRepository.save(avaliacao);

        recalcularNotaAutoavaliacao(sessao.getId(), salva.getAvaliado().getId());

        return AvaliacaoParResponseDTO.toDTO(salva);
    }

    // ====================================================================
    // PRIVADOS: sessão e permissões
    // ====================================================================

    /**
     * Busca a sessão. Uma sessão arquivada recebe a mesma resposta de uma inexistente (404),
     * para não revelar que ela existe.
     *
     * @throws ResourceNotFoundException sessão inexistente ou arquivada
     */
    private Sessao buscarSessaoVisivel(UUID sessaoId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        if (sessao.getStatus() == StatusSessao.ARQUIVADA) {
            throw new ResourceNotFoundException("Sessão não encontrada");
        }
        return sessao;
    }

    /**
     * Garante que a janela de submissão está aberta. A janela é o próprio status
     * {@code EM_ANDAMENTO}, conferido a cada chamada; nenhum prazo é gravado.
     *
     * @throws RegraDeNegocioException sessão em qualquer outro status
     */
    private void exigirEmAndamento(Sessao sessao) {
        if (sessao.getStatus() != StatusSessao.EM_ANDAMENTO) {
            throw new RegraDeNegocioException("A sessão não está em andamento");
        }
    }

    private void exigirConcluida(Sessao sessao) {
        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException(
                    "A retificação só é permitida em sessões concluídas");
        }
    }

    private void exigirHabilitado(boolean habilitado, String mensagem) {
        if (!habilitado) {
            throw new RegraDeNegocioException(mensagem);
        }
    }

    /**
     * Autoriza o tutor comparando {@code tutorId} com o professor da turma
     * dona do problema da sessão. Só esse professor passa: outros tutores e administradores
     * são recusados.
     *
     * @throws AutorizacaoInvalidaException o usuário não é o professor da turma
     */
    private void exigirTutorDaSessao(Sessao sessao, UUID tutorId) {
        UUID tutorDaTurmaId = sessao.getProblema().getTurma().getProfessor().getId();

        if (!tutorDaTurmaId.equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta sessão");
        }
    }

    /**
     * Busca a participação do aluno na sessão. Se ela não existir, o aluno é tratado como
     * sem permissão para atuar na sessão (403), e não como recurso inexistente.
     *
     * @throws AutorizacaoInvalidaException o aluno não tem participação na sessão
     */
    private ParticipacaoSessao buscarParticipacao(UUID sessaoId, UUID alunoId) {
        return participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new AutorizacaoInvalidaException(
                        "O aluno não pertence a esta sessão"));
    }

    private void exigirPresente(ParticipacaoSessao participacao) {
        if (!participacao.isPresente()) {
            throw new RegraDeNegocioException("Aluno não esteve presente nesta sessão");
        }
    }

    /**
     * Carrega o usuário e confirma que ele tem perfil {@code ALUNO}. Assim, um tutor ou
     * administrador inscrito por engano numa sessão não consegue avaliar.
     *
     * @throws ResourceNotFoundException    usuário inexistente
     * @throws AutorizacaoInvalidaException usuário sem perfil {@code ALUNO}
     */
    private Usuario buscarAluno(UUID alunoId) {
        Usuario aluno = userRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado"));

        if (aluno.getTipo() != Role.ALUNO) {
            throw new AutorizacaoInvalidaException("Usuário não é um aluno");
        }
        return aluno;
    }

    // ====================================================================
    // PRIVADOS: upsert e notas
    // ====================================================================

    /**
     * Prepara a avaliação para gravação, sem salvar.
     *
     * <p>Se {@code existente} for {@code null}, cria uma nova com sessão, avaliador,
     * avaliado e {@code dataSubmissao}, que não mudam depois. O status começa como
     * {@code SUBMETIDA}. Se já existir, atualiza nota e justificativa do aluno e preenche
     * {@code dataAtualizacao} só quando algum desses valores mudou. As notas são comparadas
     * por {@code compareTo}, então {@code 7.0} e {@code 7.00} contam como iguais. Os campos
     * de retificação do tutor nunca são alterados aqui.
     *
     * <p>A unicidade (sessão, avaliador, avaliado) depende de quem chama: cabe a ele
     * buscar o registro existente e passá-lo, para que seja atualizado em vez de duplicado.
     * A constraint {@code uk_avaliacao_sessao_avaliador_avaliado} é a última barreira.
     *
     * @param existente     avaliação já gravada nessa direção, ou {@code null}
     * @param sessao        sessão da avaliação; usada só na criação
     * @param avaliador     aluno que avalia; usado só na criação
     * @param avaliado      aluno avaliado (igual ao avaliador na autoavaliação); usado só
     *                      na criação
     * @param nota          nota enviada pelo aluno
     * @param justificativa justificativa do aluno; pode ser {@code null}, e esse valor
     *                      também substitui uma justificativa anterior
     * @param agora         horário de referência ({@code America/Sao_Paulo}), gravado em
     *                      {@code dataSubmissao} na criação ou em {@code dataAtualizacao}
     *                      quando há mudança
     * @return a entidade nova ou a existente, ainda não salva
     */
    private AvaliacaoPar montarOuAtualizar(
            AvaliacaoPar existente, Sessao sessao, Usuario avaliador, Usuario avaliado,
            BigDecimal nota, String justificativa, LocalDateTime agora) {

        if (existente == null) {
            AvaliacaoPar nova = new AvaliacaoPar();
            nova.setSessao(sessao);         // Só é setado uma única vez.
            nova.setAvaliador(avaliador);   // Só é setado uma única vez.
            nova.setAvaliado(avaliado);     // Só é setado uma única vez.
            nova.setNota(nota);
            nova.setJustificativaAluno(justificativa);
            nova.setDataSubmissao(agora);               // Só é setado uma única vez.
            // status nasce SUBMETIDA pelo valor padrão do campo
            return nova;
        }

        // Verifica se nota ou justificativa mudaram
        boolean mudou = existente.getNota().compareTo(nota) != 0
                || !Objects.equals(existente.getJustificativaAluno(), justificativa);

        if (mudou) {
            existente.setNota(nota);
            existente.setJustificativaAluno(justificativa);
            existente.setDataAtualizacao(agora);
        }
        return existente;
    }

    private void recalcularNotaAutoavaliacao(UUID sessaoId, UUID alunoId) {

        // Procura a Autoavaliação e extrai a nota contida. Se não existir, é null E NÃO 0! QUEM FOR DO FRONT FICA ESPERTO NISSO.
        // Usa getNotaEfetiva, não se preocupando se foi retificada ou não.
        BigDecimal nota = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessaoId, alunoId, alunoId)
                .map(AvaliacaoPar::getNotaEfetiva)
                .orElse(null);

        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, alunoId);
        participacao.setNotaAutoavaliacao(nota);
        participacaoSessaoRepository.save(participacao);
    }

    /**
     * Recalcula {@code ParticipacaoSessao.notaAvaliacaoPares} do avaliado com
     * <b>todas</b> as notas que ele recebeu de colegas na sessão, não só as do lote atual.
     * A consulta ignora a autoavaliação e usa o campo {@code nota}, porque avaliações
     * por pares não são retificáveis.
     *
     * @throws AutorizacaoInvalidaException o avaliado não tem participação na sessão
     */
    private void recalcularNotaAvaliacaoPares(UUID sessaoId, UUID avaliadoId) {
        List<BigDecimal> notas = avaliacaoParRepository
                .findNotasRecebidasDePares(sessaoId, avaliadoId);

        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, avaliadoId);
        participacao.setNotaAvaliacaoPares(calcularMedia(notas));
        participacaoSessaoRepository.save(participacao);
    }

    /**
     * Média aritmética simples, com 2 casas decimais e arredondamento {@code HALF_UP}.
     *
     * @return {@code null} (e não zero) quando a lista está vazia, para distinguir
     *         "sem avaliações" de "média zero"
     */
    private BigDecimal calcularMedia(List<BigDecimal> notas) {
        if (notas.isEmpty()) {
            return null;
        }
        BigDecimal soma = notas.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return soma.divide(BigDecimal.valueOf(notas.size()), 2, RoundingMode.HALF_UP);
    }
}