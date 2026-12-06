package com.controller;

import com.business.BancoService;
import com.infrastructure.entity.Endereco;
import com.infrastructure.entity.Telefone;
import com.infrastructure.entity.Usuario;
import com.infrastructure.security.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import com.infrastructure.config.ExemplosApi;
import io.swagger.v3.oas.annotations.media.Schema;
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
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Usuário criado, com a conta (saldo 0, limite 0). A senha não volta na resposta e `acesso` é sempre USER."),
        @ApiResponse(responseCode = "400", description = "Menor de 18 anos, e-mail inválido ou campo obrigatório ausente (nome, cpf, email, senha, dataDeNascimento)."),
        @ApiResponse(responseCode = "409", description = "E-mail ou CPF já cadastrado.")
    })
    @SecurityRequirements
    @PostMapping
    ResponseEntity<Usuario> criaUsuario(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.CADASTRO))) @RequestBody Usuario usuario){
        return ResponseEntity.ok(bancoService.cadastraUsuario(usuario));
    }

    @Operation(summary = "Login", description = "Rota pública. Envie apenas `email` e `senha`. Devolve `Bearer <token>`, válido por 1 hora.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Token no formato `Bearer <jwt>`, válido por 1 hora.", content = @Content(mediaType = "text/plain", examples = @ExampleObject(value = "Bearer eyJhbGciOiJIUzI1NiJ9..."))),
        @ApiResponse(responseCode = "401", description = "E-mail ou senha incorretos.")
    })
    @SecurityRequirements
    @PostMapping("/login")
    public String login(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.LOGIN))) @RequestBody Usuario usuario){
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(usuario.getEmail(),
                        usuario.getSenha())
        );
        return "Bearer " + jwtUtil.generateToken(authentication.getName());
    }

    @Operation(summary = "Buscar usuário por id", description = "O usuário só vê os próprios dados (403 caso contrário). ADMIN vê qualquer um.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Dados do usuário."),
        @ApiResponse(responseCode = "403", description = "Usuário comum consultando o id de outra pessoa."),
        @ApiResponse(responseCode = "404", description = "Id inexistente (só aparece para ADMIN).")
    })
    @GetMapping("/{id}")
    ResponseEntity<Usuario> buscarUsuario(@Parameter(description = "Id do usuário", example = "7") @PathVariable Long id,
                                          @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.localizaPorId(token, id));
    }
//    @GetMapping
//    ResponseEntity<List<Usuario>> listaDeUsuarios(){
//        return ResponseEntity.ok(bancoService.listarTodos());
//    }
    @Operation(summary = "Atualizar dados do usuário logado")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Usuário atualizado. Só os campos enviados mudam; com corpo `{}` devolve os dados atuais."),
        @ApiResponse(responseCode = "400", description = "Tentativa de alterar CPF ou e-mail, menor de 18 anos ou senha vazia.")
    })
    @PatchMapping
    ResponseEntity<Usuario> atualizaParcialmenteUsuario(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.ATUALIZAR_USUARIO))) @RequestBody Usuario usuario,
                                                        @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizarDadosUsuario(token, usuario));
    }

    @Operation(summary = "Cadastrar telefone")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Telefone criado, com o `id` gerado."),
        @ApiResponse(responseCode = "400", description = "Campo acima do tamanho máximo (`ddd` 3, `numero` 10).")
    })
    @PostMapping("/telefone")
     public ResponseEntity<Telefone> cadastraTelefone(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.TELEFONE))) @RequestBody Telefone telefone,
                                                      @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.cadastraTelefone(token, telefone));
    }

    @Operation(summary = "Atualizar telefone", description = "`id` é o id do telefone, que precisa pertencer ao usuário logado.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Telefone atualizado (só os campos enviados)."),
        @ApiResponse(responseCode = "400", description = "Campo acima do tamanho máximo."),
        @ApiResponse(responseCode = "404", description = "Telefone inexistente ou de outro usuário.")
    })
    @PatchMapping("/telefone")
    ResponseEntity<Telefone> atualizaTelefone(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.TELEFONE))) @RequestBody Telefone telefone,
                                              @Parameter(description = "Id do telefone (veja os ids em GET /usuario/me)", example = "3") @RequestParam("id") Long id,
                                              @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizaTelefone(token, id, telefone));
    }

    @Operation(summary = "Cadastrar endereço")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Endereço criado, com o `id` gerado."),
        @ApiResponse(responseCode = "400", description = "Campo acima do tamanho máximo (`complemento` 10, `estado` 2, `cep` 9).")
    })
    @PostMapping("/endereco")
    public ResponseEntity<Endereco> cadastraEndereco(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.ENDERECO))) @RequestBody Endereco endereco,
                                                     @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.cadastraEndereco(token, endereco));
    }

    @Operation(summary = "Atualizar endereço", description = "`id` é o id do endereço, que precisa pertencer ao usuário logado.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Endereço atualizado (só os campos enviados)."),
        @ApiResponse(responseCode = "400", description = "Campo acima do tamanho máximo."),
        @ApiResponse(responseCode = "404", description = "Endereço inexistente ou de outro usuário.")
    })
    @PatchMapping("/endereco")
    public ResponseEntity<Endereco> atualizaEndereco(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.ENDERECO))) @RequestBody Endereco endereco,
                                                     @Parameter(description = "Id do endereço (veja os ids em GET /usuario/me)", example = "5") @RequestParam("id") Long id,
                                                     @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.atualizaEndereco(token, id, endereco));
    }


    @Operation(summary = "Excluir conta", description = "O usuário exclui a própria conta; ADMIN exclui qualquer uma. Remove também conta, transações e negociações. Retorna 409 se for o último ADMIN.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Conta excluída, com telefones, endereços, extrato, negociações e foto."),
        @ApiResponse(responseCode = "403", description = "Usuário comum informando o e-mail de outra pessoa."),
        @ApiResponse(responseCode = "404", description = "E-mail inexistente (só aparece para ADMIN)."),
        @ApiResponse(responseCode = "409", description = "É o último ADMIN: não pode ser removido.")
    })
    @DeleteMapping("/{email}")
    ResponseEntity<Void> deletaPorEmail(@Parameter(description = "E-mail da conta a excluir. Vai no caminho da URL, não depois do `?`", example = "fulano@mister.com") @PathVariable String email,
                                        @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.deletaPorEmail(token, email);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Usuário logado", description = "Devolve os dados do dono do token, incluindo `acesso` (USER ou ADMIN). Use para decidir o que exibir no front.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Dados do dono do token, incluindo `acesso` (USER ou ADMIN).")
    })
    @GetMapping("/me")
    ResponseEntity<Usuario> retornaUsuario(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(bancoService.usuarioLogado(token));
    }

    @Operation(summary = "Redefinir senha (esqueci minha senha)", description = "Rota pública. Envie `email`, `cpf`, `dataDeNascimento` (ex.: 1990-03-15T00:00:00) e `senha` (nova, mínimo 6 caracteres). Se CPF e data baterem com o cadastro, a senha é trocada e os tokens antigos deixam de valer. Qualquer falha de validação devolve a mesma mensagem 400 (não revela se o e-mail existe). Após 5 tentativas erradas por e-mail, bloqueia por 15 minutos (429).")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Senha trocada. Os tokens emitidos antes deixam de valer."),
        @ApiResponse(responseCode = "400", description = "CPF ou data de nascimento não conferem, e-mail inexistente (mesma mensagem nos três casos) ou senha com menos de 6 caracteres."),
        @ApiResponse(responseCode = "429", description = "Mais de 5 tentativas erradas para o mesmo e-mail. Bloqueio de 15 minutos.")
    })
    @SecurityRequirements
    @PostMapping("/senha/redefinir")
    ResponseEntity<Void> redefineSenha(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.REDEFINIR_SENHA))) @RequestBody Usuario dados){
        bancoService.redefinirSenha(dados);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Alterar e-mail", description = "Exige a senha atual. Envie `email` (novo) e `senha` (atual). Devolve um novo `Bearer <token>`: o token antigo deixa de valer. 403 se a senha estiver errada, 409 se o e-mail já existir.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "E-mail alterado. Corpo: novo `Bearer <jwt>`; o token antigo deixa de valer.", content = @Content(mediaType = "text/plain", examples = @ExampleObject(value = "Bearer eyJhbGciOiJIUzI1NiJ9..."))),
        @ApiResponse(responseCode = "400", description = "E-mail inválido ou igual ao atual."),
        @ApiResponse(responseCode = "403", description = "Senha atual incorreta."),
        @ApiResponse(responseCode = "409", description = "E-mail já cadastrado.")
    })
    @PatchMapping("/email")
    public String alteraEmail(@io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.ALTERAR_EMAIL))) @RequestBody Usuario dados,
                              @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return bancoService.alterarEmail(token, dados);
    }

    @Operation(summary = "Enviar foto de perfil", description = "Multipart com o campo `arquivo`. JPG, PNG ou WebP, até 5 MB. Substitui a foto anterior.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Foto salva (substitui a anterior)."),
        @ApiResponse(responseCode = "400", description = "Arquivo vazio ou que não é JPG, PNG ou WebP. O tipo é conferido pelo conteúdo, não pela extensão."),
        @ApiResponse(responseCode = "413", description = "Arquivo maior que 5 MB.")
    })
    @PutMapping(value = "/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<Void> enviaFoto(@Parameter(description = "Imagem JPG, PNG ou WebP, até 5 MB") @RequestParam("arquivo") MultipartFile arquivo,
                                   @Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.salvarFoto(token, arquivo);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Baixar foto de perfil", description = "Devolve a imagem (bytes). 204 se o usuário ainda não tem foto.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Bytes da imagem (`image/jpeg`, `image/png` ou `image/webp`).", content = @Content(mediaType = "image/*", schema = @Schema(type = "string", format = "binary"))),
        @ApiResponse(responseCode = "204", description = "O usuário ainda não tem foto.")
    })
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
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Foto removida (também responde 204 se não havia foto).")
    })
    @DeleteMapping("/foto")
    ResponseEntity<Void> removeFoto(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        bancoService.removerFoto(token);
        return ResponseEntity.noContent().build();
    }
}
