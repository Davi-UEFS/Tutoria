package com.Wonderwall.tutoria.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Metadados RFC 9728 usados pelo Claude para iniciar OAuth no endpoint MCP. */
@RestController
public class McpOAuthMetadataController {

    private final String publicBaseUrl;

    public McpOAuthMetadataController(@Value("${app.public-base-url}") String publicBaseUrl) {
        this.publicBaseUrl = publicBaseUrl.replaceAll("/$", "");
    }

    @GetMapping(value = "/.well-known/oauth-protected-resource/mcp", produces = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> recursoProtegido() {
        return Map.of(
                "resource", publicBaseUrl + "/mcp",
                "authorization_servers", List.of(publicBaseUrl),
                "scopes_supported", List.of(OAuthAuthorizationServerConfig.MCP_SCOPE),
                "bearer_methods_supported", List.of("header")
        );
    }
}
