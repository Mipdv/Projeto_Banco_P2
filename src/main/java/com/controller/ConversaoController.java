package com.controller;


import com.business.ConversaoService;
import com.infrastructure.entity.CotacaoRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import com.infrastructure.config.ExemplosApi;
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
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Valor convertido, com 2 casas decimais. Usa a cotação de compra (`bid`) da AwesomeAPI; a conversão não é salva."),
        @ApiResponse(responseCode = "400", description = "Par de moedas inexistente, moeda ausente ou valor menor ou igual a zero."),
        @ApiResponse(responseCode = "503", description = "Serviço de câmbio indisponível.")
    })
    @PostMapping
    public ResponseEntity<BigDecimal> conversao (@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.CONVERSAO))) @RequestBody CotacaoRequest cotacaoRequest){
        return ResponseEntity.ok(conversaoService.converter(cotacaoRequest));
    }

}
