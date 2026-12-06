package com.controller;

import com.business.ContatoService;
import com.infrastructure.entity.Contato;
import io.swagger.v3.oas.annotations.Operation;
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
    @SecurityRequirements
    @PostMapping
    ResponseEntity<Contato> solicita(@RequestBody Contato contato) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contatoService.registra(contato));
    }
}
