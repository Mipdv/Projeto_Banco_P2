package com.controller;

import com.business.ContatoService;
import com.infrastructure.entity.Contato;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import com.infrastructure.config.ExemplosApi;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@Tag(name = "Contato", description = "Pedidos de contato do site (modal 'Fale com um especialista')")
@RequestMapping("/contatos")
public class ContatoController {

    private final ContatoService contatoService;

    @Operation(summary = "Solicitar contato de um especialista", description = "Rota pública. Envie apenas `email` e `telefone` (com DDD). Os pedidos são lidos por um ADMIN em `GET /admin/contatos`.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Pedido registrado. `id` e `criadoEm` são definidos pelo servidor."),
        @ApiResponse(responseCode = "400", description = "E-mail inválido ou telefone sem 10 ou 11 dígitos (DDD + número).")
    })
    @SecurityRequirements
    @PostMapping
    ResponseEntity<Contato> solicita(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.CONTATO))) @RequestBody Contato contato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contatoService.registra(contato));
    }
}
