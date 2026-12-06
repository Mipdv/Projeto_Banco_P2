package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class CotacaoAcaoResponse {
    @Schema(description = "Código da ação", example = "PETR4")
    private String symbol;
    @Schema(description = "Nome da empresa", example = "Petroleo Brasileiro SA Pfd")
    private String longName;
    @Schema(description = "Preço atual (ou de fechamento, fora do horário da B3)", example = "53.18")
    private BigDecimal regularMarketPrice;
}
