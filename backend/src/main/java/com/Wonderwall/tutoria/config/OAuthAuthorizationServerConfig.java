package com.Wonderwall.tutoria.config;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.oauth2.server.authorization.OAuth2AuthorizationServerConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.authorization.client.InMemoryRegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.settings.AuthorizationServerSettings;
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings;
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext;
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenCustomizer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.RequestMatcher;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.util.List;
import java.util.UUID;

/** Configura o login OAuth do cliente MCP via Authorization Code com PKCE. */
@Configuration
public class OAuthAuthorizationServerConfig {

    public static final String MCP_SCOPE = "tutoria.mcp";

    @Bean
    @Order(1)
    public SecurityFilterChain authorizationServerSecurityFilterChain(HttpSecurity http) throws Exception {
        OAuth2AuthorizationServerConfigurer authorizationServer = new OAuth2AuthorizationServerConfigurer();
        RequestMatcher endpoints = authorizationServer.getEndpointsMatcher();

        http.securityMatcher(endpoints)
                .with(authorizationServer, Customizer.withDefaults())
                .authorizeHttpRequests(authorize -> authorize.anyRequest().authenticated())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(new LoginUrlAuthenticationEntryPoint("/login")));

        return http.build();
    }

    /**
     * O login do Authorization Code precisa de sessão apenas durante o redirecionamento
     * OAuth. Mantê-lo numa cadeia própria impede que as APIs JWT percam o comportamento
     * stateless e seus códigos de resposta já estabelecidos.
     */
    @Bean
    @Order(2)
    public SecurityFilterChain oauthLoginSecurityFilterChain(HttpSecurity http) throws Exception {
        return http
                .securityMatcher("/login")
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .authorizeHttpRequests(authorize -> authorize.anyRequest().permitAll())
                .formLogin(login -> login.loginPage("/login").permitAll())
                .build();
    }

    @Bean
    public RegisteredClientRepository registeredClientRepository(
            @Value("${tutoria.oauth.mcp.client-id}") String clientId,
            @Value("${tutoria.oauth.mcp.redirect-uri}") String redirectUri) {
        RegisteredClient mcpClient = RegisteredClient.withId(UUID.randomUUID().toString())
                .clientId(clientId)
                .clientAuthenticationMethod(ClientAuthenticationMethod.NONE)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri(redirectUri)
                .scope(MCP_SCOPE)
                .clientSettings(ClientSettings.builder()
                        .requireProofKey(true)
                        // O MCP possui um único cliente público previamente cadastrado.
                        // Sem uma tela de consentimento implementada, exigir confirmação
                        // redireciona o usuário autenticado para uma autorização inexistente.
                        .requireAuthorizationConsent(false)
                        .build())
                .build();
        return new InMemoryRegisteredClientRepository(mcpClient);
    }

    @Bean
    public JWKSource<SecurityContext> jwkSource() {
        KeyPair keyPair = generateRsaKey();
        RSAKey rsaKey = new RSAKey.Builder((RSAPublicKey) keyPair.getPublic())
                .privateKey((RSAPrivateKey) keyPair.getPrivate())
                .keyID(UUID.randomUUID().toString())
                .build();
        return new ImmutableJWKSet<>(new JWKSet(rsaKey));
    }

    @Bean
    public JwtDecoder oauthJwtDecoder(JWKSource<SecurityContext> jwkSource,
                                      @Value("${app.public-base-url}") String issuer) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSource(jwkSource).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuer.replaceAll("/$", "")));
        return decoder;
    }

    @Bean
    public AuthorizationServerSettings authorizationServerSettings(
            @Value("${app.public-base-url}") String issuer) {
        return AuthorizationServerSettings.builder().issuer(issuer.replaceAll("/$", "")).build();
    }

    @Bean
    public OAuth2TokenCustomizer<JwtEncodingContext> mcpAccessTokenCustomizer(
            @Value("${app.public-base-url}") String publicBaseUrl) {
        String recursoMcp = publicBaseUrl.replaceAll("/$", "") + "/mcp";
        return context -> {
            if ("access_token".equals(context.getTokenType().getValue())) {
                context.getClaims().audience(List.of(recursoMcp));
                // Alguns clientes MCP não enviam o parâmetro opcional "scope"
                // na autorização inicial. Este servidor possui apenas o cliente
                // MCP pré-cadastrado; portanto o token emitido para ele recebe o
                // escopo exclusivo que o endpoint /mcp exige.
                context.getClaims().claim("scope", MCP_SCOPE);
            }
        };
    }

    private static KeyPair generateRsaKey() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (Exception exception) {
            throw new IllegalStateException("Não foi possível gerar a chave OAuth", exception);
        }
    }
}
