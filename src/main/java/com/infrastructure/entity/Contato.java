package com.infrastructure.entity;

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
    private Long id;
    @Column(name = "email", nullable = false, length = 100)
    private String email;
    @Column(name = "telefone", nullable = false, length = 11)
    private String telefone; // só dígitos, DDD + número
    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;
}
