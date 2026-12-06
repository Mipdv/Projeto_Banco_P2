package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

// Pedido de contato do modal "Fale com um especialista" (site público)
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity
public class Contato {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador do pedido", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @Column(name = "email", nullable = false, length = 100)
    @Schema(description = "E-mail para contato", example = "voce@email.com")
    private String email;
    @Column(name = "telefone", nullable = false, length = 11)
    @Schema(description = "DDD + número, com ou sem máscara. É gravado só com dígitos", example = "(11) 98765-4321")
    private String telefone; // só dígitos, DDD + número
    @Column(name = "criado_em", nullable = false)
    @Schema(description = "Quando o pedido foi feito. Definido pelo servidor", accessMode = Schema.AccessMode.READ_ONLY)
    private LocalDateTime criadoEm;
}
