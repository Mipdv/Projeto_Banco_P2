package com.infrastructure.entity;

import io.swagger.v3.oas.annotations.media.Schema;
import com.business.Acesso;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Entity


public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(name = "Id", description = "Identificador gerado pelo servidor. No JSON do usuário vem com I maiúsculo", accessMode = Schema.AccessMode.READ_ONLY)
    private Long Id;

    @Column(name = "nome", nullable = false)
    @Schema(description = "Nome completo", example = "Investidor Mister")
    private String nome;
    @Enumerated(EnumType.STRING)
    @Column(name = "acesso", nullable = false)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Builder.Default
    @Schema(description = "Perfil de acesso. Somente leitura: se vier no corpo de uma requisição, é ignorado", accessMode = Schema.AccessMode.READ_ONLY)
    private Acesso acesso = Acesso.USER;
    @Column(name = "cpf", nullable = false, unique = true)
    @Schema(description = "CPF, com ou sem máscara. Não pode ser alterado depois do cadastro", example = "97460856894")
    private String cpf;
    @Column(name= "data_de_nascimento", nullable = false)
    @Schema(description = "Data de nascimento. Idade mínima de 18 anos", example = "1990-03-15T00:00:00")
    private LocalDateTime dataDeNascimento;
    @Column(name = "email", length = 100)
    @Schema(description = "E-mail de acesso, único no sistema", example = "investidor@mister.com")
    private String email;
    @Column(name = "senha")
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) // recebe no cadastro, nunca devolve o hash
    @Schema(description = "Mínimo de 6 caracteres. Só entra nas requisições, nunca volta nas respostas", example = "123456")
    private String senha;
    @JsonIgnore
    @Column(name = "senha_alterada_em")
    private LocalDateTime senhaAlteradaEm;
    // Respostas do passo 2 do cadastro no front
    @Column(name = "objetivo")
    @Schema(description = "Objetivo de investimento (passo 2 do cadastro)", example = "Crescimento do patrimônio no longo prazo")
    private String objetivo;
    @Column(name = "volume")
    @Schema(description = "Volume que pretende investir (passo 2 do cadastro)", example = "Até R$ 1.000.000")
    private String volume;
    @Column(name = "perfil")
    @Schema(description = "Como investe hoje (passo 2 do cadastro)", example = "Invisto por conta própria")
    private String perfil;
    @OneToMany(cascade = CascadeType.ALL)
    @JoinColumn(name = "usuario_id", referencedColumnName = "id")
    @Schema(description = "Telefones do usuário")
    private List<Telefone> telefone;
    @OneToMany(cascade = CascadeType.ALL)
    @JoinColumn(name = "usuario_id", referencedColumnName = "id")
    @Schema(description = "Endereços do usuário")
    private List<Endereco> endereco;


}
