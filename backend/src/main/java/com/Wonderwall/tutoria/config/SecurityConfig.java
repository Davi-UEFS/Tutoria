package com.Wonderwall.tutoria.config;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.lang.reflect.Array;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final SecurityFilter securityFilter;

    @Value("${cors.allowed-origins}")
    private String[] allowedOrigins;


    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                // Habilita o suporte a CORS para o React
                .cors(Customizer.withDefaults())

                // Desabilita o CSRF
                .csrf(AbstractHttpConfigurer::disable)

                //API Stateless (sem guardar sessão)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Tratamento para usuarios anonimos do spring
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.sendError(
                                    HttpServletResponse.SC_UNAUTHORIZED,
                                    "Usuário não autenticado"
                            );
                        })
                )

                .authorizeHttpRequests(authorize -> authorize
                        // Pré-flight do CORS
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Rotas de Autenticação da MAIN
                        .requestMatchers("/api/auth/login").permitAll()
                        .requestMatchers("/api/recuperacao-senha").permitAll()
                        .requestMatchers("/api/recuperacao-senha/redefinir").permitAll()

                        // Rotas de Cadastro liberadas pela equipe
                        .requestMatchers(HttpMethod.POST, "/api/usuarios/alunos").permitAll()

                        // Rotas de Cadastro de tutores, get e delete para admin
                        .requestMatchers("/api/usuarios/tutores").hasRole("ADMIN")

                        // Rotas de Get de alunos para admin
                        .requestMatchers(HttpMethod.GET, "/api/usuarios/alunos").hasRole("ADMIN")

                        // Rotas de operacoes do usuario sobre seu proprio usuario
                        .requestMatchers("/api/usuarios/me").authenticated()

                        // Rotas de operacoes sobre qualquer usuario para admin
                        .requestMatchers("/api/usuarios/**").hasRole("ADMIN")

                        // Rotas de Leitura (GET) de Problemas liberadas para todos
                        .requestMatchers(HttpMethod.GET, "/api/turmas/*/problemas").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/problemas/*").permitAll()

                        // Rotas de Criacao, Atualizacao e Delecao de Problemas restritas a Tutores e Admins
                        .requestMatchers(HttpMethod.POST, "/api/turmas/*/problemas").hasAnyRole("TUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/problemas/*").hasAnyRole("TUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/problemas/*").hasAnyRole("TUTOR", "ADMIN")

                        // Rota de check de health
                        .requestMatchers("/actuator/health/**").permitAll()

                        // Rotas do Swagger
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()

                        // Permite ver o erro real no Postman (
                        .requestMatchers("/error").permitAll()

                        //Autenticação via Token JWT
                        .anyRequest().authenticated()
                )
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }


    @Bean
    public AuthenticationProvider authenticationProvider(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder);
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }


    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList(allowedOrigins)); // Porta do Vite/React
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}