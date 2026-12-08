package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.dto.response.mcp.RegrasMcpDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.HexFormat;
import java.util.regex.Pattern;

@Service
public class InstrucoesMcpService {
    private static final int LIMITE_CARACTERES = 2400;
    private static final Pattern TITULO = Pattern.compile("(?m)^## (.+)$");
    private final String versao;
    private final Map<String, Secao> secoes;

    public InstrucoesMcpService(@Value("${tutoria.mcp.instrucoes}") Resource arquivo) throws IOException {
        String manual = arquivo.getContentAsString(StandardCharsets.UTF_8);
        // Identifica o conteúdo carregado; não é uma assinatura de segurança.
        versao = calcularVersao(manual);
        Map<String, Secao> indice = new LinkedHashMap<>();
        indice.put("completo", new Secao("Manual completo", paginar(manual)));
        var titulos = TITULO.matcher(manual).results().toList();
        for (int i = 0; i < titulos.size(); i++) {
            var titulo = titulos.get(i);
            int fim = i + 1 < titulos.size() ? titulos.get(i + 1).start() : manual.length();
            String codigo = normalizar(titulo.group(1));
            if (indice.putIfAbsent(codigo, new Secao(titulo.group(1),
                    paginar(manual.substring(titulo.start(), fim)))) != null) {
                throw new IllegalArgumentException("Assunto repetido no manual MCP: " + codigo);
            }
        }
        secoes = java.util.Collections.unmodifiableMap(indice);
    }

    public String versao() {
        return versao;
    }

    public RegrasMcpDTO consultar(String assunto, Integer pagina) {
        int numero = pagina == null ? 0 : pagina;
        if (assunto == null || assunto.isBlank()) {
            if (numero != 0) {
                throw new RegraDeNegocioException("O índice usa página 0; informe um assunto para consultar suas páginas.");
            }
            var indice = secoes.entrySet().stream().map(item -> new RegrasMcpDTO.Assunto(
                    item.getKey(), item.getValue().titulo(), item.getValue().paginas().size())).toList();
            return new RegrasMcpDTO(versao, null, 0, 1, null,
                    "Escolha um código de assunto. Leia suas páginas até proximaPagina ser nula. "
                            + "O assunto completo permite ler todo o arquivo instrucoes.md.", indice);
        }
        String codigo = normalizar(assunto);
        Secao secao = secoes.get(codigo);
        if (secao == null) {
            throw new RegraDeNegocioException("Assunto desconhecido. Consulte o índice omitindo assunto.");
        }
        if (numero < 0 || numero >= secao.paginas().size()) {
            throw new RegraDeNegocioException("Página inválida para o assunto; use valores entre 0 e "
                    + (secao.paginas().size() - 1) + ".");
        }
        Integer proxima = numero + 1 < secao.paginas().size() ? numero + 1 : null;
        return new RegrasMcpDTO(versao, codigo, numero, secao.paginas().size(), proxima,
                secao.paginas().get(numero), List.of());
    }

    private static List<String> paginar(String texto) {
        List<String> paginas = new ArrayList<>();
        for (int inicio = 0; inicio < texto.length();) {
            int quantidade = Math.min(LIMITE_CARACTERES, texto.codePointCount(inicio, texto.length()));
            int fim = texto.offsetByCodePoints(inicio, quantidade);
            // Prefere terminar em uma linha completa, preservando o texto original.
            int quebra = texto.lastIndexOf('\n', fim - 1);
            if (fim < texto.length() && quebra > inicio + quantidade / 2) {
                fim = quebra + 1;
            }
            paginas.add(texto.substring(inicio, fim));
            inicio = fim;
        }
        return paginas.isEmpty() ? List.of("") : List.copyOf(paginas);
    }

    private static String normalizar(String assunto) {
        return Normalizer.normalize(assunto, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }

    private static String calcularVersao(String manual) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(manual.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível para identificar o manual MCP", e);
        }
    }

    private record Secao(String titulo, List<String> paginas) {}
}
