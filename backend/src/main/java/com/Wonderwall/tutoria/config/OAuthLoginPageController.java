package com.Wonderwall.tutoria.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

/** Página de autenticação exibida durante a autorização OAuth do MCP. */
@Controller
public class OAuthLoginPageController {

    @GetMapping(value = "/login", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public String login(HttpServletRequest request,
                        @RequestParam(value = "error", required = false) String error) {
        CsrfToken csrf = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        String campoCsrf = csrf == null ? "" : """
                <input type="hidden" name="%s" value="%s">
                """.formatted(csrf.getParameterName(), csrf.getToken());
        String mensagemErro = error == null ? "" : """
                <p class="erro" role="alert">E-mail ou senha incorretos. Tente novamente.</p>
                """;

        return """
                <!doctype html>
                <html lang="pt-BR">
                <head>
                  <meta charset="utf-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1">
                  <title>Entrar | Tutoria</title>
                  <link rel="preconnect" href="https://fonts.googleapis.com">
                  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
                  <style>
                    * { box-sizing: border-box; }
                    body { margin: 0; min-height: 100vh; background: #fff; color: #101828; font-family: Poppins, Arial, sans-serif; }
                    main { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
                    .conteudo { width: 100%%; max-width: 340px; display: flex; flex-direction: column; align-items: stretch; }
                    .marca { width: 247px; height: 53px; object-fit: contain; align-self: center; }
                    .slogan { max-width: 250px; margin: 5px auto 28px; color: #056bb5; font-size: 16px; line-height: 100%%; text-align: center; }
                    label { display: block; margin: 0 0 7px; color: #101828; font-size: 16px; font-weight: 600; }
                    .campo { position: relative; margin-bottom: 20px; }
                    .campo input { width: 100%%; height: 56px; border: 2px solid #dedede; border-radius: 16px; padding: 0 47px; color: #344054; font: 400 16px Poppins, Arial, sans-serif; outline: none; transition: border-color .2s, box-shadow .2s; }
                    .campo input:focus { border-color: #056bb5; box-shadow: 0 0 0 3px rgba(5, 107, 181, .14); }
                    .campo input::placeholder { color: #7b7b7b; }
                    .icone { position: absolute; top: 50%%; left: 15px; width: 22px; height: 22px; transform: translateY(-50%%); color: #7b7b7b; pointer-events: none; }
                    .alternar-senha { position: absolute; top: 50%%; right: 13px; width: 34px; height: 34px; transform: translateY(-50%%); border: 0; background: transparent; color: #7b7b7b; cursor: pointer; border-radius: 50%%; display: grid; place-items: center; }
                    .alternar-senha:hover, .alternar-senha:focus-visible { background: #f2f4f7; outline: none; }
                    .alternar-senha svg { width: 22px; height: 22px; }
                    .entrar { width: 100%%; height: 56px; margin-top: 16px; border: 0; border-radius: 14px; background: #fc5020; color: #fff; cursor: pointer; font: 700 20px Poppins, Arial, sans-serif; box-shadow: 0 4px 7px rgba(16, 24, 40, .22); transition: background .2s, transform .1s; }
                    .entrar:hover { background: #e8471b; }
                    .entrar:active { transform: translateY(1px); }
                    .erro { margin: 0 0 18px; padding: 10px 12px; border-radius: 10px; color: #b42318; background: #fef3f2; font-size: 14px; text-align: center; }
                    @media (max-width: 420px) { main { padding: 18px; } .marca { width: 230px; } }
                  </style>
                </head>
                <body>
                  <main>
                    <form class="conteudo" method="post" action="/login">
                      <img class="marca" src="https://wonderwalltutoriav2.vercel.app/assets/vertical_logo.png" alt="Tutoria — sua plataforma de aprendizado baseado em problemas.">
                      <p class="slogan">Sua plataforma de aprendizado baseado em problemas.</p>
                      %s
                      <label for="username">E-mail:</label>
                      <div class="campo">
                        <svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M3.5 6.5h17v11h-17zM4 7l8 6 8-6"/></svg>
                        <input id="username" name="username" type="email" placeholder="nome@exemplo.com" autocomplete="email" required autofocus>
                      </div>
                      <label for="password">Senha:</label>
                      <div class="campo">
                        <svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>
                        <input id="password" name="password" type="password" placeholder="Digite sua senha" autocomplete="current-password" required>
                        <button class="alternar-senha" type="button" aria-label="Mostrar senha" aria-pressed="false">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M2.5 12s3.4-5.5 9.5-5.5S21.5 12 21.5 12 18.1 17.5 12 17.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
                        </button>
                      </div>
                      %s
                      <button class="entrar" type="submit">↪ Entrar</button>
                    </form>
                  </main>
                  <script>
                    const botao = document.querySelector('.alternar-senha');
                    const senha = document.querySelector('#password');
                    botao.addEventListener('click', () => {
                      const mostrar = senha.type === 'password';
                      senha.type = mostrar ? 'text' : 'password';
                      botao.setAttribute('aria-pressed', String(mostrar));
                      botao.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
                    });
                  </script>
                </body>
                </html>
                """.formatted(mensagemErro, campoCsrf);
    }
}
