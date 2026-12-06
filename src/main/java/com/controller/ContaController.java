package com.controller;


import com.business.ContaService;
import com.infrastructure.entity.Conta;
import com.infrastructure.entity.Transacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import com.infrastructure.config.ExemplosApi;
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
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Depósito feito. Devolve a conta com o novo saldo e o limite do cartão atualizado."),
        @ApiResponse(responseCode = "400", description = "Valor menor ou igual a zero."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada."),
        @ApiResponse(responseCode = "409", description = "A conta foi alterada por outra operação ao mesmo tempo. Tente novamente.")
    })
    @PostMapping("/deposito")
    public ResponseEntity<Conta> deposito (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                           @Parameter(description = "Valor em reais, maior que zero", example = "100.50") @RequestParam BigDecimal valor){
        return ResponseEntity.ok(contaService.depositar(valor, token));
    }

    @Operation(summary = "Sacar", description = "Subtrai o valor do saldo. Falha se o saldo for insuficiente.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Saque feito. Devolve a conta com o novo saldo."),
        @ApiResponse(responseCode = "400", description = "Valor menor ou igual a zero."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada."),
        @ApiResponse(responseCode = "409", description = "A conta foi alterada por outra operação ao mesmo tempo. Tente novamente."),
        @ApiResponse(responseCode = "422", description = "Saldo insuficiente.")
    })
    @PostMapping("/saque")
    public ResponseEntity<Conta> saque(@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                       @Parameter(description = "Valor em reais, maior que zero", example = "100.50") @RequestParam BigDecimal valor){
        return ResponseEntity.ok(contaService.sacar(valor, token));
    }

    @Operation(summary = "Consultar saldo")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Saldo atual, em reais."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada.")
    })
    @GetMapping("/saldo")
    public ResponseEntity<BigDecimal> verSaldo(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultarSaldo(token));
    }

    @Operation(summary = "Extrato", description = "Lista as transações da conta.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Transações do mais recente ao mais antigo. `tipo`: DEPOSITO, SAQUE, COMPRA ou VENDA."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada.")
    })
    @GetMapping("/extrato")
    public ResponseEntity<List<Transacao>> verExtrato(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultarExtrato(token));
    }

    @Operation(summary = "Consultar limite do cartão")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Limite do cartão, em reais. Só sobe: 50% do saldo a cada depósito, teto de R$ 10.000, liberado a partir de R$ 100 de saldo."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada.")
    })
    @GetMapping("/limite")
    public ResponseEntity<BigDecimal> verLimite(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(contaService.consultaLimite(token));
    }

}
