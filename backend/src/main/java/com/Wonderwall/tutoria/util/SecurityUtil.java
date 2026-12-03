package com.Wonderwall.tutoria.util;

import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.UsuarioNaoAutenticadoException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

public final class SecurityUtil {

    private SecurityUtil() {
    }

    public static Usuario getUsuarioAutenticado() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated() ||
                !(authentication.getPrincipal() instanceof Usuario usuario)) {

            throw new UsuarioNaoAutenticadoException("Usuário não Autenticado");
        }

        return usuario;
    }

    public static UUID getIdUsuarioAutenticado() {
        return getUsuarioAutenticado().getId();
    }

    public static String getEmailUsuarioAutenticado() {
        return getUsuarioAutenticado().getEmail();
    }
}
