package com.Wonderwall.tutoria.config;

import com.Wonderwall.tutoria.entity.Papel;
import com.Wonderwall.tutoria.repository.PapelRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.StreamSupport;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PapelDataInitializerTest {

    @Mock
    private PapelRepository papelRepository;

    @InjectMocks
    private PapelDataInitializer papelDataInitializer;

    @Test
    void criaPapeisPadraoQuandoAindaNaoExistemPapeisCadastrados() {
        when(papelRepository.findAll()).thenReturn(List.of());

        papelDataInitializer.run();

        verify(papelRepository).saveAll(org.mockito.ArgumentMatchers.argThat((Iterable<Papel> papeis) -> {
            List<Papel> lista = StreamSupport.stream(papeis.spliterator(), false).toList();
            assertEquals(
                    List.of("Coordenador(a)", "Secretário(a) de Mesa", "Secretário(a) de Quadro"),
                    lista.stream().map(Papel::getNome).toList()
            );
            assertEquals(
                    List.of(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO),
                    lista.stream().map(Papel::getNotaFixa).toList()
            );
            return true;
        }));
    }

    @Test
    void criaSomentePapeisPadraoAusentes() {
        Papel coordenador = new Papel();
        coordenador.setNome("Coordenador(a)");
        when(papelRepository.findAll()).thenReturn(List.of(coordenador));

        papelDataInitializer.run();

        verify(papelRepository).saveAll(org.mockito.ArgumentMatchers.argThat((Iterable<Papel> papeis) -> {
            List<Papel> lista = StreamSupport.stream(papeis.spliterator(), false).toList();
            assertEquals(
                    List.of("Secretário(a) de Mesa", "Secretário(a) de Quadro"),
                    lista.stream().map(Papel::getNome).toList()
            );
            return true;
        }));
    }

    @Test
    void naoSalvaQuandoTodosOsPapeisPadraoJaExistem() {
        when(papelRepository.findAll()).thenReturn(List.of(
                papel("Coordenador(a)"),
                papel("Secretário(a) de Mesa"),
                papel("Secretário(a) de Quadro")
        ));

        papelDataInitializer.run();

        verify(papelRepository, never()).saveAll(org.mockito.ArgumentMatchers.<Iterable<Papel>>any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"dev", "api", "e2e"})
    void registraInicializadorNosPerfisDeDesenvolvimentoETestes(String perfil) {
        assertTrue(inicializadorAtivo(perfil));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"prod", "test"})
    void naoRegistraInicializadorForaDosPerfisPermitidos(String perfil) {
        assertFalse(inicializadorAtivo(perfil));
    }

    private boolean inicializadorAtivo(String perfil) {
        try (var contexto = new AnnotationConfigApplicationContext()) {
            if (perfil != null) {
                contexto.getEnvironment().setActiveProfiles(perfil);
            }
            contexto.registerBean(PapelRepository.class, () -> papelRepository);
            contexto.register(PapelDataInitializer.class);
            contexto.refresh();
            return !contexto.getBeansOfType(PapelDataInitializer.class).isEmpty();
        }
    }

    private Papel papel(String nome) {
        Papel papel = new Papel();
        papel.setNome(nome);
        return papel;
    }
}
