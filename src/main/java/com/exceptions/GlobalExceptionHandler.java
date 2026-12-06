package com.exceptions;

import feign.FeignException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<Map<String, String>> conflito(ConflictException e) {
        return resposta(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> dadoDuplicado(DataIntegrityViolationException e) {
        String causa = String.valueOf(e.getMostSpecificCause().getMessage()).toLowerCase();
        if (causa.contains("value too long")) {
            return resposta(HttpStatus.BAD_REQUEST, "Algum campo excede o tamanho máximo permitido");
        }
        if (causa.contains("null value")) {
            return resposta(HttpStatus.BAD_REQUEST, "Campo obrigatório não informado");
        }
        return resposta(HttpStatus.CONFLICT, "Já existe um cadastro com estes dados");
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> operacaoConcorrente(OptimisticLockingFailureException e) {
        return resposta(HttpStatus.CONFLICT, "A conta foi alterada por outra operação, tente novamente");
    }

    @ExceptionHandler(ResoucerNotFoundException.class)
    public ResponseEntity<Map<String, String>> naoEncontrado(ResoucerNotFoundException e) {
        return resposta(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> arquivoGrande(MaxUploadSizeExceededException e) {
        return resposta(HttpStatus.CONTENT_TOO_LARGE, "A foto deve ter no máximo 5 MB");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> requisicaoInvalida(IllegalArgumentException e) {
        return resposta(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> statusDefinido(ResponseStatusException e) {
        return resposta(HttpStatus.valueOf(e.getStatusCode().value()), e.getReason());
    }

    // Falhas de rede com a API de cotação (timeout, conexão recusada) não passam pelo FeignErrorDecoder
    @ExceptionHandler(FeignException.class)
    public ResponseEntity<Map<String, String>> servicoExterno(FeignException e) {
        return resposta(HttpStatus.SERVICE_UNAVAILABLE, "Serviço de cotação indisponível, tente novamente");
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, String>> naoAutenticado(AuthenticationException e) {
        return resposta(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos");
    }

    private ResponseEntity<Map<String, String>> resposta(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("message", mensagem == null ? status.getReasonPhrase() : mensagem));
    }
}
