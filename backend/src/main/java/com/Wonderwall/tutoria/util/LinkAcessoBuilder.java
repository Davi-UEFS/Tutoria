package com.Wonderwall.tutoria.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class LinkAcessoBuilder {

    private final String frontendBaseUrl;

    public LinkAcessoBuilder(@Value("${app.frontend.base-url}") String frontendBaseUrl) {
        this.frontendBaseUrl = frontendBaseUrl;
    }

    public String montar(String codigoConvite) {
        String base = frontendBaseUrl.endsWith("/")
                ? frontendBaseUrl.substring(0, frontendBaseUrl.length() - 1)
                : frontendBaseUrl;
        return base + "/entrar/" + codigoConvite;
    }
}
