package com.Wonderwall.tutoria.config;

import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.TokenService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class SecurityFilter extends OncePerRequestFilter {

    private final TokenService tokenService;
    private final UserRepository userRepository;
    private final ObjectProvider<JwtDecoder> oauthJwtDecoder;
    private final String publicBaseUrl;

    public SecurityFilter(TokenService tokenService, UserRepository userRepository,
                          ObjectProvider<JwtDecoder> oauthJwtDecoder,
                          @Value("${app.public-base-url:http://localhost:8080}") String publicBaseUrl) {
        this.tokenService = tokenService;
        this.userRepository = userRepository;
        this.oauthJwtDecoder = oauthJwtDecoder;
        this.publicBaseUrl = publicBaseUrl.replaceAll("/$", "");
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,@NonNull HttpServletResponse response,@NonNull FilterChain filterChain) throws ServletException, IOException {
        var token = this.recoverToken(request);

        if (token != null) {
            var email = emailAutenticado(request, token);

            if (email != null && !email.isEmpty()) {
                var usuario = userRepository.findByEmail(email).orElse(null);

                // só autentica se o usuário existir E estiver ativo
                if (usuario != null && usuario.isAtivo()) {
                    var authentication = new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities());
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        }

        // Passa a requisição para o próximo filtro
        filterChain.doFilter(request, response);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getServletPath().startsWith("/test-support");
    }

    private String recoverToken(HttpServletRequest request) {
        var authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.regionMatches(true, 0, "Bearer ", 0, 7)) return null;
        String token = authHeader.substring(7).trim();
        return token.isEmpty() ? null : token;
    }

    private String emailAutenticado(HttpServletRequest request, String token) {
        // APIs existentes continuam usando o JWT legado. O MCP só aceita o
        // token OAuth de escopo próprio, emitido após autorização com PKCE.
        if (!request.getServletPath().startsWith("/mcp")) {
            return tokenService.validarToken(token);
        }

        JwtDecoder decoder = oauthJwtDecoder.getIfAvailable();
        if (decoder == null) return "";
        try {
            Jwt jwt = decoder.decode(token);
            if (!jwt.getAudience().contains(recursoMcp())) {
                return "";
            }
            String scope = jwt.getClaimAsString("scope");
            return scope != null && java.util.Arrays.asList(scope.split(" ")).contains(OAuthAuthorizationServerConfig.MCP_SCOPE)
                    ? jwt.getSubject() : "";
        } catch (JwtException exception) {
            return "";
        }
    }

    private String recursoMcp() {
        return publicBaseUrl + "/mcp";
    }
}
