package com.Wonderwall.tutoria.util;

import java.security.SecureRandom;

public class CodigoGenerator {

    private static final String CARACTERES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private CodigoGenerator() {
        // Construtor privado para evitar instanciação
    }

    public static String gerarCodigoAlfanumerico(int tamanho) {
        StringBuilder codigo = new StringBuilder(tamanho);
        for (int i = 0; i < tamanho; i++) {
            codigo.append(CARACTERES.charAt(RANDOM.nextInt(CARACTERES.length())));
        }
        return codigo.toString();
    }
}