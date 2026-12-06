package com.controller;

import com.business.AcaoService;

import com.infrastructure.entity.CotacaoAcaoResponse;
import com.infrastructure.entity.Negociacao;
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

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Ações", description = "Cotação, compra, venda, carteira e histórico de ações")
@RequestMapping("/acoes")
public class AcaoController {

    private final AcaoService acaoService;

    @Operation(summary = "Carteira do usuário", description = "Posição atual das ações do usuário logado.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Ações que o usuário possui (compras menos vendas), com o preço atual, o saldo e o patrimônio (saldo + valor das ações).", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = ExemplosApi.CARTEIRA))),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada."),
        @ApiResponse(responseCode = "503", description = "Serviço de cotação indisponível.")
    })
    @GetMapping("/carteira")
    public ResponseEntity<Map<String, Object>> carteira(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(acaoService.carteira(token));
    }

    @Operation(summary = "Histórico de negociações", description = "Compras e vendas do usuário logado.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Compras e vendas, da mais recente à mais antiga."),
        @ApiResponse(responseCode = "404", description = "Conta não encontrada.")
    })
    @GetMapping("/historico")
    public ResponseEntity<List<Negociacao>> historico(@Parameter(hidden = true) @RequestHeader("Authorization") String token){
        return ResponseEntity.ok(acaoService.historico(token));
    }

    @Operation(summary = "Cotação de uma ação", description = "Consulta a cotação atual pelo código (ex.: PETR4).")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Cotação atual. Fora do horário da B3, é o preço de fechamento."),
        @ApiResponse(responseCode = "400", description = "Código fora do formato da B3 (4 letras + 1 ou 2 números)."),
        @ApiResponse(responseCode = "404", description = "Código bem formado, mas inexistente."),
        @ApiResponse(responseCode = "503", description = "Serviço de cotação indisponível.")
    })
    @GetMapping("/{acao}")
    public ResponseEntity<CotacaoAcaoResponse> consulta(@Parameter(description = "Código da ação na B3: 4 letras + 1 ou 2 números. Aceita minúsculas", example = "PETR4") @PathVariable String acao){
        return ResponseEntity.ok(acaoService.buscar(acao));
    }

    @Operation(summary = "Comprar ação", description = "Debita o valor do saldo. Falha com 422 se o saldo for insuficiente.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Compra feita. O saldo é debitado em `precoFinal` e a operação entra no extrato e no histórico."),
        @ApiResponse(responseCode = "400", description = "Quantidade que não é inteira maior que zero, ou código fora do formato."),
        @ApiResponse(responseCode = "404", description = "Código inexistente ou conta não encontrada."),
        @ApiResponse(responseCode = "409", description = "A conta foi alterada por outra operação ao mesmo tempo. Tente novamente."),
        @ApiResponse(responseCode = "422", description = "Saldo insuficiente."),
        @ApiResponse(responseCode = "503", description = "Serviço de cotação indisponível.")
    })
    @PostMapping("/comprar")
    public ResponseEntity<Negociacao> comprar (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                               @Parameter(description = "Código da ação na B3", example = "PETR4") @RequestParam String acao,
                                               @Parameter(description = "Quantidade inteira, maior que zero", example = "10") @RequestParam Integer quantidade){
        return ResponseEntity.ok(acaoService.comprar(token, acao, quantidade));
    }

    @Operation(summary = "Vender ação", description = "Credita o valor no saldo. Falha se o usuário não tiver a quantidade informada.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Venda feita. O saldo é creditado em `precoFinal`."),
        @ApiResponse(responseCode = "400", description = "Quantidade que não é inteira maior que zero, ou código fora do formato."),
        @ApiResponse(responseCode = "404", description = "Código inexistente ou conta não encontrada."),
        @ApiResponse(responseCode = "409", description = "A conta foi alterada por outra operação ao mesmo tempo. Tente novamente."),
        @ApiResponse(responseCode = "422", description = "Quantidade insuficiente: o usuário não possui essa quantidade da ação."),
        @ApiResponse(responseCode = "503", description = "Serviço de cotação indisponível.")
    })
    @PostMapping("/vender")
    public ResponseEntity<Negociacao> vender (@Parameter(hidden = true) @RequestHeader("Authorization") String token,
                                              @Parameter(description = "Código da ação na B3", example = "PETR4") @RequestParam String acao,
                                              @Parameter(description = "Quantidade inteira, maior que zero", example = "10") @RequestParam Integer quantidade){
        return ResponseEntity.ok(acaoService.vender(token, acao, quantidade));
    }
}
