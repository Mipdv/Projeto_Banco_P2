package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class CotacaoRequest {
    @Schema(description = "Moeda de origem (código ISO). Aceita minúsculas", example = "USD")
    private String moedaOrigem;   // ex.: USD

    @Schema(description = "Moeda de destino (código ISO)", example = "BRL")
    private String moedaDestino;  // ex.: BRL

    @Schema(description = "Quantia a converter, maior que zero", example = "100")
    private BigDecimal valor;     // quantia a converter na moeda de origem
    // Monta o par no formato esperado pela AwesomeAPI, ex.: USD-BRL
    public String montaPar() {
        return moedaOrigem.toUpperCase() + "-" + moedaDestino.toUpperCase();
    }
}
