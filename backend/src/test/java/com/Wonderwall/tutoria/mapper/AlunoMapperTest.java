package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.FotoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AlunoMapperTest {
    private final AlunoMapper mapper = new AlunoMapperImpl();
    @Mock FotoService fotoService;

    @Test
    void deveMapearCadastroSemCopiarSenhaOuCamposDeControle() {
        var usuario = mapper.toEntity(new AlunoRequestDTO("Lucas", "lucas@example.com", "senha-teste", "123456"));
        assertEquals("Lucas", usuario.getNome());
        assertEquals("lucas@example.com", usuario.getEmail());
        assertEquals("123456", usuario.getMatricula());
        assertNull(usuario.getSenhaHash());
        assertNull(usuario.getId());
        assertNull(usuario.getTipo());
        verifyNoInteractions(fotoService);
    }

    @Test
    void deveRetornarNuloParaEntradasNulas() {
        assertNull(mapper.toEntity(null));
        assertNull(mapper.toResponse(null, fotoService));
        verifyNoInteractions(fotoService);
    }

    @Test
    void devePreservarCamposNulosESemFotoNaResposta() {
        var entidade = mapper.toEntity(new AlunoRequestDTO(null, null, null, null));
        var resposta = mapper.toResponse(entidade, fotoService);
        assertNull(resposta.id());
        assertNull(resposta.nome());
        assertNull(resposta.email());
        assertNull(resposta.matricula());
        assertNull(resposta.fotoPerfilUrl());
        assertNull(mapper.paraUrlAssinada("   ", fotoService));
        assertNull(mapper.paraUrlAssinada("", fotoService));
        verifyNoInteractions(fotoService);
    }

    @Test
    void deveMapearAlunoComFotoAssinadaEDadosBasicos() {
        var usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setNome("Lucas");
        usuario.setEmail("lucas@example.com");
        usuario.setMatricula("123456");
        usuario.setFotoPerfilUrl("alunos/foto.png");
        usuario.setAtivo(false);
        when(fotoService.gerarUrlAssinada("alunos/foto.png", 3600)).thenReturn("https://foto.example.com/assinada");
        var resposta = mapper.toResponse(usuario, fotoService);
        assertEquals(usuario.getId(), resposta.id());
        assertEquals(usuario.getNome(), resposta.nome());
        assertEquals(usuario.getEmail(), resposta.email());
        assertEquals(usuario.getMatricula(), resposta.matricula());
        assertEquals("https://foto.example.com/assinada", resposta.fotoPerfilUrl());
        assertFalse(resposta.ativo());
        verify(fotoService).gerarUrlAssinada("alunos/foto.png", 3600);
    }
}
