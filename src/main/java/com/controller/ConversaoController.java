package com.controller;


import com.business.ConversaoService;
import com.infrastructure.entity.CotacaoRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@RestController
@RequiredArgsConstructor
@Tag(name = "Conversão", description = "Conversão de moedas")
@RequestMapping("/conversao")
public class ConversaoController {

    private final ConversaoService conversaoService;

    @Operation(summary = "Converter moeda", description = "Converte o valor entre duas moedas (ex.: USD para BRL) usando a cotação atual.")
    @PostMapping
    public ResponseEntity<BigDecimal> conversao (@RequestBody CotacaoRequest cotacaoRequest){
        return ResponseEntity.ok(conversaoService.converter(cotacaoRequest));
    }

}
