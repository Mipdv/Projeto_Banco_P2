package com.infrastructure.entity;

import jakarta.persistence.*;
import lombok.*;

// Foto de perfil em tabela própria: assim os bytes só são lidos quando a foto é pedida
// (o Usuario é carregado a cada requisição pelo filtro JWT e não deve arrastar a imagem junto).
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity
public class FotoUsuario {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId; // mesmo id do usuário: no máximo uma foto por usuário

    @Column(name = "tipo", nullable = false, length = 30)
    private String tipo; // image/jpeg, image/png ou image/webp

    @Column(name = "dados", nullable = false, columnDefinition = "bytea")
    private byte[] dados;
}
