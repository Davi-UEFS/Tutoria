package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class InstrucoesMcpServiceTest {

    @Test
    void indiceDescobreAssuntosDoMarkdownSemDevolverTodoOConteudo() throws Exception {
        var regras = servico("# Manual\n\n## Sessões\nRegra da sessão.\n\n## Avaliações\nRegra da avaliação.\n");
        var indice = regras.consultar(null, null);
        assertEquals(3, indice.assuntos().size());
        assertEquals("completo", indice.assuntos().getFirst().codigo());
        assertEquals("sessoes", indice.assuntos().get(1).codigo());
        assertFalse(indice.texto().contains("Regra da sessão"));
        assertEquals("sessoes", regras.consultar("Sessões", 0).assunto());
        assertTrue(regras.consultar("sessoes", 0).texto().contains("Regra da sessão"));
        assertFalse(regras.consultar("sessoes", 0).texto().contains("Regra da avaliação"));
    }

    @Test
    void permiteReconstruirManualInteiroSemPerderTextoOuDividirEmoji() throws Exception {
        String manual = "# Manual\n\n## Sessões\n" + "á🚀 regra\n".repeat(900) + "FIM DO DOCUMENTO\n";
        var regras = servico(manual);
        StringBuilder reconstruido = new StringBuilder();
        Integer numero = 0;
        while (numero != null) {
            var pagina = regras.consultar("completo", numero);
            assertEquals(numero.intValue(), pagina.pagina());
            assertTrue(pagina.totalPaginas() > 1);
            assertTrue(pagina.texto().codePointCount(0, pagina.texto().length()) <= 2400);
            assertFalse(Character.isHighSurrogate(pagina.texto().charAt(pagina.texto().length() - 1)));
            assertFalse(Character.isLowSurrogate(pagina.texto().charAt(0)));
            assertEquals(regras.versao(), pagina.versaoDocumento());
            reconstruido.append(pagina.texto());
            numero = pagina.proximaPagina();
        }
        assertEquals(manual, reconstruido.toString());
    }

    @Test
    void versaoMudaSomenteQuandoConteudoMuda() throws Exception {
        assertEquals(servico("texto").versao(), servico("texto").versao());
        assertNotEquals(servico("texto").versao(), servico("outro texto").versao());
    }

    @Test
    void rejeitaAssuntoOuPaginaInvalidos() throws Exception {
        var regras = servico("## Sessões\nRegras\n");
        assertThrows(RegraDeNegocioException.class, () -> regras.consultar("inexistente", 0));
        assertThrows(RegraDeNegocioException.class, () -> regras.consultar("sessoes", -1));
        assertThrows(RegraDeNegocioException.class, () -> regras.consultar("sessoes", 1));
        assertThrows(RegraDeNegocioException.class, () -> regras.consultar(null, 1));
    }

    @Test
    void rejeitaTitulosComCodigosDuplicados() {
        assertThrows(IllegalArgumentException.class, () -> servico("## Sessões\nA\n## Sessoes\nB\n"));
    }

    private InstrucoesMcpService servico(String manual) throws Exception {
        return new InstrucoesMcpService(new ByteArrayResource(manual.getBytes(StandardCharsets.UTF_8)));
    }
}
