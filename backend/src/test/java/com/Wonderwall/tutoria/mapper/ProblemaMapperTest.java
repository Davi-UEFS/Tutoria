package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Turma;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

// Teste puro (sem Spring): o MapStruct gera ProblemaMapperImpl em tempo de compilação,
// e Mappers.getMapper instancia essa classe direto. Roda em milissegundos.
//
// Se um teste de "campo copiado" falhar com valor null, confira o processador do Lombok:
// com @Getter/@Setter na entidade, o pom precisa do lombok-mapstruct-binding e da ordem
// Lombok -> MapStruct em annotationProcessorPaths. Sem isso, o MapStruct não enxerga os
// getters/setters e gera um mapper que não copia nada.
class ProblemaMapperTest {

    private final ProblemaMapper mapper = Mappers.getMapper(ProblemaMapper.class);

    private static final LocalDate INICIO = LocalDate.of(2026, 3, 2);
    private static final LocalDate FIM = LocalDate.of(2026, 3, 13);

    private Problema criaProblema(UUID id, String titulo, LocalDate inicio, LocalDate fim) {
        Problema p = new Problema();
        p.setId(id);
        p.setTitulo(titulo);
        p.setDataInicio(inicio);
        p.setDataFim(fim);
        return p;
    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////////// toEntity() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCopiarTituloEDatasDoDtoParaAEntidade() {
        var dto = new ProblemaRequestDTO("Problema 1", INICIO, FIM);

        Problema entidade = mapper.toEntity(dto);

        assertEquals("Problema 1", entidade.getTitulo());
        assertEquals(INICIO, entidade.getDataInicio());
        assertEquals(FIM, entidade.getDataFim());
    }

    // id e turma são ignorados de propósito: o id é gerado pelo banco e a turma é
    // vinculada pelo ProblemaService (a partir do turmaId da URL), nunca vem do cliente.
    @Test
    void naoDevePreencherIdNemTurmaAoMapearParaEntidade() {
        var dto = new ProblemaRequestDTO("Problema 1", INICIO, FIM);

        Problema entidade = mapper.toEntity(dto);

        assertNull(entidade.getId());
        assertNull(entidade.getTurma());
    }

    @Test
    void deveManterDatasNulasAoMapearParaEntidade() {
        var dto = new ProblemaRequestDTO("Problema 1", null, null);

        Problema entidade = mapper.toEntity(dto);

        assertEquals("Problema 1", entidade.getTitulo());
        assertNull(entidade.getDataInicio());
        assertNull(entidade.getDataFim());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////// toResponseDTO() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCopiarTodosOsCamposDaEntidadeParaOResponse() {
        UUID id = UUID.randomUUID();
        // Turma preenchida de propósito: o response não a expõe, e o mapper não deve falhar com ela
        Problema entidade = criaProblema(id, "Problema 1", INICIO, FIM);
        entidade.setTurma(new Turma());

        ProblemaResponseDTO response = mapper.toResponseDTO(entidade);

        // Record tem equals: compara os 4 campos de uma vez
        assertEquals(new ProblemaResponseDTO(id, "Problema 1", INICIO, FIM, true), response);
    }

    @Test
    void deveManterDatasNulasAoMapearParaResponse() {
        UUID id = UUID.randomUUID();
        Problema entidade = criaProblema(id, "Problema 1", null, null);

        ProblemaResponseDTO response = mapper.toResponseDTO(entidade);

        assertEquals(id, response.id());
        assertEquals("Problema 1", response.titulo());
        assertNull(response.dataInicio());
        assertNull(response.dataFim());
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// toResponseDTOList() ///////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveMapearListaPreservandoAOrdem() {
        UUID id1 = UUID.randomUUID();
        UUID id2 = UUID.randomUUID();
        List<Problema> entidades = List.of(
                criaProblema(id1, "Problema 1", INICIO, FIM),
                criaProblema(id2, "Problema 2", null, null));

        List<ProblemaResponseDTO> responses = mapper.toResponseDTOList(entidades);

        assertEquals(List.of(
                        new ProblemaResponseDTO(id1, "Problema 1", INICIO, FIM, true),
                        new ProblemaResponseDTO(id2, "Problema 2", null, null, true)),
                responses);
    }

    @Test
    void deveMapearListaVaziaParaListaVazia() {
        List<ProblemaResponseDTO> responses = mapper.toResponseDTOList(List.of());

        assertNotNull(responses);
        assertTrue(responses.isEmpty());
    }
}