package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AcessoMcpService {

    private final Validator validator;

    public AcessoMcpService(Validator validator) {
        this.validator = validator;
    }

    public UUID tutorId() {
        Usuario usuario = SecurityUtil.getUsuarioAutenticado();
        if (!usuario.isAtivo() || usuario.getTipo() != Role.TUTOR) {
            throw new AutorizacaoInvalidaException("O acesso MCP exige um tutor ativo autenticado.");
        }
        return usuario.getId();
    }

    // Chamadas MCP não passam pelo @Valid dos controllers REST.
    public <T> T validar(T dados) {
        if (dados == null) {
            throw new RegraDeNegocioException("Os dados da operação são obrigatórios.");
        }
        var violacoes = validator.validate(dados);
        if (!violacoes.isEmpty()) {
            throw new ConstraintViolationException(violacoes);
        }
        return dados;
    }

    public UUID idObrigatorio(UUID id) {
        if (id == null) {
            throw new RegraDeNegocioException("O ID é obrigatório.");
        }
        return id;
    }

    public PageRequest pagina(Integer pagina, Integer tamanho) {
        int numero = pagina == null ? 0 : pagina;
        int limite = tamanho == null ? 20 : tamanho;
        if (numero < 0 || limite < 1 || limite > 100) {
            throw new RegraDeNegocioException("Use página a partir de 0 e tamanho entre 1 e 100.");
        }
        return PageRequest.of(numero, limite);
    }
}
