package com.controller;


import com.business.ContaService;
import com.infrastructure.entity.Conta;
import com.infrastructure.entity.Transacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Conta", description = "Saldo, depósito, saque, extrato e limite do usuário logado")
@RequestMapping("/conta")
public class ContaController {

    private final ContaService contaService;

    @Operation(summary = "Depositar", description = "Soma o valor ao saldo da conta do usuário logado.")
    @PostMapping("/deposito")
    public ResponseEntity<Conta> deposito (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                           @RequestParam BigDecimal valor){
        return ResponseEntity.ok(contaService.depositar(valor, token));
    }

    @Operation(summary = "Sacar", description = "Subtrai o valor do saldo. Falha se o saldo for insuficiente.")
    @PostMapping("/saque")
    public ResponseEntity<Conta> saque(@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                       @RequestParam BigDecimal valor){
        return ResponseEntity.ok(contaService.sacar(valor, token));
    }

    @Operation(summary = "Consultar saldo")
    @GetMapping("/saldo")
    public ResponseEntity<BigDecimal> verSaldo(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultarSaldo(token));
    }

    @Operation(summary = "Extrato", description = "Lista as transações da conta.")
    @GetMapping("/extrato")
    public ResponseEntity<List<Transacao>> verExtrato(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultarExtrato(token));
    }

    @Operation(summary = "Consultar limite do cartão")
    @GetMapping("/limite")
    public ResponseEntity<BigDecimal> verLimite(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultaLimite(token));
    }

}
