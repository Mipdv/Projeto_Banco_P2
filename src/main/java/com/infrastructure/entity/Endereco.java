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
public class Endereco {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Identificador gerado pelo servidor", accessMode = Schema.AccessMode.READ_ONLY)
    private Long id;
    @Column(name = "rua")
    @Schema(description = "Logradouro", example = "das Ostras")
    private String rua;
    @Column(name = "numero")
    @Schema(description = "Número", example = "13")
    private Long numero;
    @Column(name = "complemento", length = 10)
    @Schema(description = "Complemento, até 10 caracteres", example = "apto 2")
    private String complemento;
    @Column(name = "cidade", length = 150)
    @Schema(description = "Cidade, até 150 caracteres", example = "Santa Terezinha")
    private String cidade;
    @Column(name = "estado", length = 2)
    @Schema(description = "UF, 2 letras", example = "PE")
    private String estado;
    @Column(name = "cep", length = 9)
    @Schema(description = "CEP com hífen, até 9 caracteres", example = "58899-240")
    private String cep;
}
