package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.auth.LoginDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor //adiciona todos os atributos private final no construtor (injeção de dependências)
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;
    private final FotoService fotoService;


    public AuthResponseDTO autenticar(LoginDTO loginDTO){

        //Spring Security verifica automaticamente se o email e a senha batem com o banco
        var usernamePassword = new UsernamePasswordAuthenticationToken(loginDTO.email(), loginDTO.senha());
        var auth = this.authenticationManager.authenticate(usernamePassword);

        //Se a senha estiver correta, recuperamos o objeto Usuario que foi validado
        Usuario usuarioValidado = (Usuario) auth.getPrincipal();

        String tokenJwt = tokenService.gerarToken(usuarioValidado);

        return new AuthResponseDTO(tokenJwt,
                usuarioValidado.getNome(),
                usuarioValidado.getTipo().name(),
                fotoService.gerarUrlAssinada(usuarioValidado.getFotoPerfilUrl(), 3600)); // retorna a URL da foto corretamenta agora
    }



}
