package com.controller;

import com.business.AcaoService;

import com.infrastructure.entity.CotacaoAcaoResponse;
import com.infrastructure.entity.Negociacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Ações", description = "Cotação, compra, venda, carteira e histórico de ações")
@RequestMapping("/acoes")
public class AcaoController {

    private final AcaoService acaoService;

    @Operation(summary = "Carteira do usuário", description = "Posição atual das ações do usuário logado.")
    @GetMapping("/carteira")
    public ResponseEntity<Map<String, Object>> carteira(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(acaoService.carteira(token));
    }

    @Operation(summary = "Histórico de negociações", description = "Compras e vendas do usuário logado.")
    @GetMapping("/historico")
    public ResponseEntity<List<Negociacao>> historico(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(acaoService.historico(token));
    }

    @Operation(summary = "Cotação de uma ação", description = "Consulta a cotação atual pelo código (ex.: PETR4).")
    @GetMapping("/{acao}")
    public ResponseEntity<CotacaoAcaoResponse> consulta(@PathVariable String acao){
        return ResponseEntity.ok(acaoService.buscar(acao));
    }

    @Operation(summary = "Comprar ação", description = "Debita o valor do saldo. Falha com 409/400 se o saldo for insuficiente.")
    @PostMapping("/comprar")
    public ResponseEntity<Negociacao> comprar (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                               @RequestParam String acao,
                                               @RequestParam Integer quantidade){
        return ResponseEntity.ok(acaoService.comprar(token, acao, quantidade));
    }

    @Operation(summary = "Vender ação", description = "Credita o valor no saldo. Falha se o usuário não tiver a quantidade informada.")
    @PostMapping("/vender")
    public ResponseEntity<Negociacao> vender (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                              @RequestParam String acao,
                                              @RequestParam Integer quantidade){
        return ResponseEntity.ok(acaoService.vender(token, acao, quantidade));
    }
}
