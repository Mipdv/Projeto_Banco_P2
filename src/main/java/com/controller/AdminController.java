package com.controller;

import com.business.Acesso;
import com.business.BancoService;
import com.business.ContatoService;
import com.infrastructure.entity.Contato;
import com.infrastructure.entity.Usuario;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Tudo em /admin/** exige ROLE_ADMIN (regra no SecurityConfig)
@RestController
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Somente ADMIN. Sem token retorna 401; com token de USER retorna 403.")
@RequestMapping("/admin")
public class AdminController {

    private final BancoService bancoService;
    private final ContatoService contatoService;

    @Operation(summary = "Listar todos os usuários")
    @GetMapping("/usuarios")
    ResponseEntity<List<Usuario>> listaDeUsuarios() {
        return ResponseEntity.ok(bancoService.listarTodos());
    }

    @Operation(summary = "Alterar acesso de um usuário", description = "Define USER ou ADMIN. Retorna 409 ao tentar rebaixar o último ADMIN.")
    @PatchMapping("/usuario/{id}/acesso")
    ResponseEntity<Usuario> alteraAcesso(@PathVariable Long id, @RequestParam Acesso acesso) {
        return ResponseEntity.ok(bancoService.alterarAcesso(id, acesso));
    }

    @Operation(summary = "Listar pedidos de contato", description = "Pedidos feitos no modal 'Fale com um especialista', do mais recente ao mais antigo.")
    @GetMapping("/contatos")
    ResponseEntity<List<Contato>> listaContatos() {
        return ResponseEntity.ok(contatoService.listarTodos());
    }
}
