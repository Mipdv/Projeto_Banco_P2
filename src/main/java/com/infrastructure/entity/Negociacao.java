package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;

import com.business.AcaoEnum;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity
public class Negociacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador da negociação", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "conta")
    private Conta conta;
    @Column(name = "acao")
    @Schema(description = "Código da ação, como devolvido pela brapi", example = "PETR4")
    private String acao;
    @Enumerated(EnumType.STRING)
    @Schema(description = "COMPRA ou VENDA")
    private AcaoEnum tipo;
    @Column(name = "quantidade")
    @Schema(description = "Quantidade negociada", example = "10")
    private Integer quantidade;
    @Column(name = "precoUnitario")
    @Schema(description = "Preço de uma ação no momento da operação", example = "53.18")
    private BigDecimal precoUnitario;
    @Column(name = "precoFinal", precision = 19, scale = 2)
    @Schema(description = "Total debitado (compra) ou creditado (venda) no saldo", example = "531.80")
    private BigDecimal precoFinal;
    @Column(name = "dataHora")
    @Schema(description = "Quando a operação aconteceu")
    private LocalDateTime dataHora;

}
