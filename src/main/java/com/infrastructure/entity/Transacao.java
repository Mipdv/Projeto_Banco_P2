package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import com.business.TipoTransacao;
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
public class Transacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador da transação", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "conta_id")
    private Conta conta;
    @Enumerated(EnumType.STRING)
    @Schema(description = "Tipo da movimentação")
    private TipoTransacao tipo;
    @Column(name = "valor", precision = 19, scale = 2, nullable = false)
    @Schema(description = "Valor da movimentação em reais")
    private BigDecimal valor;
    @Column(name = "saldoApos", precision = 19, scale = 2)
    @Schema(description = "Saldo da conta logo depois da operação")
    private BigDecimal saldoApos;
    @Column(name = "data_hora", nullable = false)
    @Schema(description = "Quando a operação aconteceu")
    private LocalDateTime dataHora;




}
