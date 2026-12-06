package com.controller;

import com.business.BancoService;
import com.infrastructure.entity.Endereco;
import com.infrastructure.entity.Telefone;
import com.infrastructure.entity.Usuario;
import com.infrastructure.security.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequiredArgsConstructor
@Tag(name = "Usuário", description = "Cadastro, login e dados do usuário")
@RequestMapping("/usuario")


public class UsuarioController {
    private final BancoService bancoService;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    @Operation(summary = "Cadastrar usuário", description = "Rota pública. O campo `acesso` é ignorado no corpo: todo cadastro nasce como USER.")
    @SecurityRequirements
    @PostMapping
    ResponseEntity<Usuario> criaUsuario(@RequestBody Usuario usuario){
        return ResponseEntity.ok(bancoService.cadastraUsuario(usuario));
    }

    @Operation(summary = "Login", description = "Rota pública. Envie apenas `email` e `senha`. Devolve `Bearer <token>`, válido por 1 hora.")
    @SecurityRequirements
    @PostMapping("/login")
    public String login(@RequestBody Usuario usuario){
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(usuario.getEmail(),
                        usuario.getSenha())
        );
        return "Bearer " + jwtUtil.generateToken(authentication.getName());
    }

    @Operation(summary = "Buscar usuário por id", description = "O usuário só vê os próprios dados (403 caso contrário). ADMIN vê qualquer um.")
    @GetMapping("/{id}")
    ResponseEntity<Usuario> buscarUsuario(@PathVariable Long id,
                                          @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.localizaPorId(token, id));
    }
//    @GetMapping
//    ResponseEntity<List<Usuario>> listaDeUsuarios(){
//        return ResponseEntity.ok(bancoService.listarTodos());
//    }
    @Operation(summary = "Atualizar dados do usuário logado")
    @PatchMapping
    ResponseEntity<Usuario> atualizaParcialmenteUsuario(@RequestBody Usuario usuario,
                                                        @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizarDadosUsuario(token, usuario));
    }

    @Operation(summary = "Cadastrar telefone")
    @PostMapping("/telefone")
     public ResponseEntity<Telefone> cadastraTelefone(@RequestBody Telefone telefone,
                                                      @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.cadastraTelefone(token, telefone));
    }

    @Operation(summary = "Atualizar telefone", description = "`id` é o id do telefone, que precisa pertencer ao usuário logado.")
    @PatchMapping("/telefone")
    ResponseEntity<Telefone> atualizaTelefone(@RequestBody Telefone telefone,
                                              @RequestParam("id") Long id,
                                              @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizaTelefone(token, id, telefone));
    }

    @Operation(summary = "Cadastrar endereço")
    @PostMapping("/endereco")
    public ResponseEntity<Endereco> cadastraEndereco(@RequestBody Endereco endereco,
                                                     @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.cadastraEndereco(token, endereco));
    }

    @Operation(summary = "Atualizar endereço", description = "`id` é o id do endereço, que precisa pertencer ao usuário logado.")
    @PatchMapping("/endereco")
    public ResponseEntity<Endereco> atualizaEndereco(@RequestBody Endereco endereco,
                                                     @RequestParam("id") Long id,
                                                     @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizaEndereco(token, id, endereco));
    }


    @Operation(summary = "Excluir conta", description = "O usuário exclui a própria conta; ADMIN exclui qualquer uma. Remove também conta, transações e negociações. Retorna 409 se for o último ADMIN.")
    @DeleteMapping("/{email}")
    ResponseEntity<Void> deletaPorEmail(@PathVariable String email,
                                        @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.deletaPorEmail(token, email);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Usuário logado", description = "Devolve os dados do dono do token, incluindo `acesso` (USER ou ADMIN). Use para decidir o que exibir no front.")
    @GetMapping("/me")
    ResponseEntity<Usuario> retornaUsuario(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.usuarioLogado(token));
    }

    @Operation(summary = "Redefinir senha (esqueci minha senha)", description = "Rota pública. Envie `email`, `cpf`, `dataDeNascimento` (ex.: 1990-03-15T00:00:00) e `senha` (nova, mínimo 6 caracteres). Se CPF e data baterem com o cadastro, a senha é trocada e os tokens antigos deixam de valer. Qualquer falha de validação devolve a mesma mensagem 400 (não revela se o e-mail existe). Após 5 tentativas erradas por e-mail, bloqueia por 15 minutos (429).")
    @SecurityRequirements
    @PostMapping("/senha/redefinir")
    ResponseEntity<Void> redefineSenha(@RequestBody Usuario dados){
        bancoService.redefinirSenha(dados);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Alterar e-mail", description = "Exige a senha atual. Envie `email` (novo) e `senha` (atual). Devolve um novo `Bearer <token>`: o token antigo deixa de valer. 403 se a senha estiver errada, 409 se o e-mail já existir.")
    @PatchMapping("/email")
    public String alteraEmail(@RequestBody Usuario dados,
                              @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return bancoService.alterarEmail(token, dados);
    }

    @Operation(summary = "Enviar foto de perfil", description = "Multipart com o campo `arquivo`. JPG, PNG ou WebP, até 5 MB. Substitui a foto anterior.")
    @PutMapping(value = "/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<Void> enviaFoto(@RequestParam("arquivo") MultipartFile arquivo,
                                   @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.salvarFoto(token, arquivo);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Baixar foto de perfil", description = "Devolve a imagem (bytes). 204 se o usuário ainda não tem foto.")
    @GetMapping("/foto")
    ResponseEntity<byte[]> buscaFoto(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return bancoService.buscarFoto(token)
                .map(foto -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(foto.getTipo()))
                        .cacheControl(CacheControl.noCache().cachePrivate())
                        .body(foto.getDados()))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @Operation(summary = "Remover foto de perfil")
    @DeleteMapping("/foto")
    ResponseEntity<Void> removeFoto(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.removerFoto(token);
        return ResponseEntity.noContent().build();
    }
}
