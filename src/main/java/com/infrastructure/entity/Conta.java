package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity
public class Conta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador da conta", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @JsonIgnore
    @OneToOne
    @JoinColumn(name = "usuario_id", unique = true)
    private Usuario usuario;
    @Column(name = "saldo", precision = 19, scale = 2)
    @Schema(description = "Saldo em reais")
    private BigDecimal saldo;
    @Column(name = "limiteCartao", precision = 19, scale = 2)
    @Schema(description = "Limite do cartão em reais. Só sobe: 50% do saldo a cada depósito, teto de R$ 10.000")
    private BigDecimal limiteCartao;
    @Version
    @Schema(description = "Controle de concorrência da conta. Não precisa ser enviado")
    private Long version;

}
