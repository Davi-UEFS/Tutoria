package com.Wonderwall.tutoria.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                // Habilita o suporte a CORS para o React
                .cors(Customizer.withDefaults())

                // Desabilita CSRF para API REST
                .csrf(AbstractHttpConfigurer::disable)

                // Configura sessão como STATELESS
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                .authorizeHttpRequests(auth -> auth
                        // Libera POST em /api/alunos E em /api/alunos/*
                        .requestMatchers(HttpMethod.POST, "/api/alunos", "/api/alunos/**", "/login", "/api/auth/**").permitAll()

                        // Exige autentincação de ADMIN para o endpoint
                        //.requestMatchers("/api/admin/**").hasRole("ADMIN")

                        .requestMatchers("/api/admin/**").permitAll() // libera para testes

                        // Libera requisições OPTIONS (pré-flight CORS)
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Exige autenticação para o restante
                        .anyRequest().permitAll() // authenticated() //utilizar .anyRequest().permitAll() para conseguir acessar a api sem o token de login por enquanto
                )
                .build();
    }

    @Bean
    public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
        org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
        configuration.setAllowedOrigins(java.util.List.of("http://localhost:5173")); // Porta do seu Vite
        configuration.setAllowedMethods(java.util.List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(java.util.List.of("*"));
        configuration.setAllowCredentials(true);

        org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}