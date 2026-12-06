package com.Wonderwall.tutoria.exception;

import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // 1. Trata erros de validação do @Valid / DTO (@Email, @NotBlank, etc.) -> HTTP 400
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> erros = new HashMap<>();

        ex.getBindingResult().getFieldErrors().forEach(error ->
                erros.put(error.getField(), error.getDefaultMessage())
        );

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(erros);
    }

    // 2. Trata erros de regra de negócio -> HTTP 409
    @ExceptionHandler(RegraDeNegocioException.class)
    public ResponseEntity<Map<String, String>> handleRegraDeNegocio(RegraDeNegocioException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("erro", ex.getMessage()));
    }

    // 3. Trata erros de recurso não encontrado -> HTTP 404
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleResourceNotFound(ResourceNotFoundException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(Map.of("erro", ex.getMessage()));
    }

    // 4. Código de recuperação inválido/expirado -> HTTP 400
    @ExceptionHandler(CodigoRecuperacaoInvalidoException.class)
    public ResponseEntity<Map<String, String>> handleCodigoRecuperacaoInvalido(
            CodigoRecuperacaoInvalidoException ex) {

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", ex.getMessage()));
    }

    @ExceptionHandler(CodigoConfirmacaoInvalidoException.class)
    public ResponseEntity<Map<String, String>> handleCodigoConfirmacaoInvalido(
            CodigoConfirmacaoInvalidoException ex) {

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", ex.getMessage()));
    }

    // 5. Falha de autenticação -> HTTP 401
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, String>> handleBadCredentials(BadCredentialsException ex) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("erro", "Email ou senha inválidos"));
    }

    // 6. Trata erro de usuário não autenticado
    @ExceptionHandler(UsuarioNaoAutenticadoException.class)
    public ResponseEntity<?> handleUsuarioNaoAutenticado(
            UsuarioNaoAutenticadoException ex) {

        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("erro", ex.getMessage()));
    }

    // 7. Trata erro de JSON inválido chegando no RequestBody.
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<?> handleMessageNotReadable(
            HttpMessageNotReadableException ex) {

        return ResponseEntity
                .badRequest()
                .body(Map.of("erro", "JSON inválido ou malformado"));
    }

    @ExceptionHandler(AutorizacaoInvalidaException.class)
    public ResponseEntity<?> handleAutorizacaoInvalida(
            AutorizacaoInvalidaException ex) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(Map.of("erro", ex.getMessage()));
    }

    // Quando algum usuario pede um sort ou qualquer filtro que use campos de Entidades.
    // Por exemplo, usar sort = nome em listarAlunos e o campo nao existe.
    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<?> handlePropertyReferenceException(
            PropertyReferenceException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", ex.getMessage()));
    }

}