package com.Wonderwall.tutoria.util;

import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.assertEquals;

@ExtendWith(MockitoExtension.class)
class LinkAcessoBuilderTest {
    @ParameterizedTest
    @ValueSource(strings = {"https://tutoria.example.com", "https://tutoria.example.com/"})
    void deveMontarLinkComOuSemBarraFinal(String baseUrl) {
        assertEquals("https://tutoria.example.com/entrar/convite-123",
                new LinkAcessoBuilder(baseUrl).montar("convite-123"));
    }
}
