package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.*;
import lombok.*;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity


public class Telefone {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador gerado pelo servidor", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @Column(name = "numero", length = 10)
    @Schema(description = "Número sem o DDD, até 10 caracteres", example = "987654321")
    private String numero;
    @Column(name = "ddd", length = 3)
    @Schema(description = "DDD, até 3 caracteres", example = "11")
    private String ddd;
}
