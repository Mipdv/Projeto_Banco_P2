package com.business;


import com.exceptions.ResoucerNotFoundException;
import com.infrastructure.Client.AcaoClient;
import com.infrastructure.entity.BrapiResponse;
import com.infrastructure.entity.Conta;
import com.infrastructure.entity.CotacaoAcaoResponse;
import com.infrastructure.entity.Negociacao;
import com.infrastructure.entity.Transacao;
import com.infrastructure.security.JwtUtil;
import com.repository.ContaRepository;
import com.repository.NegociacaoRepository;
import com.repository.PosicaoCarteira;
import com.repository.TransacaoRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AcaoService {
    private final JwtUtil jwtUtil;
    private final AcaoClient acaoClient;
    private final NegociacaoRepository negociacaoRepository;
    private final ContaRepository contaRepository;
    private final TransacaoRepository transacaoRepository;
    @Value("${brapi.token}")
    private String brapiToken;

    public CotacaoAcaoResponse buscar (String acao){
        if(acao == null || acao.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o tipo da ação");
        }
        String tipo = acao.trim().toUpperCase();
        if(!tipo.matches("[A-Z]{4}\\d{1,2}")){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo inválido " + tipo);
        }
        BrapiResponse resposta = acaoClient.buscarCotacao(tipo, brapiToken);
        if(resposta == null|| resposta.getResults() == null || resposta.getResults().isEmpty()){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Açao não encontrada " + tipo);
        }

        CotacaoAcaoResponse cotacaoAcaoResponse = resposta.getResults().get(0);
        if(cotacaoAcaoResponse.getRegularMarketPrice() == null){
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Cotacao indisponivel para " + tipo);
        }
        return cotacaoAcaoResponse;

    }

    public Map<String, Object> carteira(String token){
        Conta conta = buscaContaDoToken(token);

        List<Map<String, Object>> acoes = new ArrayList<>();
        BigDecimal totalAcoes = BigDecimal.ZERO;

        for (PosicaoCarteira posicao : negociacaoRepository.buscarCarteira(conta)) {
            BigDecimal precoAtual = buscar(posicao.getAcao()).getRegularMarketPrice();
            BigDecimal total = precoAtual.multiply(BigDecimal.valueOf(posicao.getQuantidade()))
                    .setScale(2, RoundingMode.HALF_EVEN);
            totalAcoes = totalAcoes.add(total);

            Map<String, Object> linha = new LinkedHashMap<>();
            linha.put("acao", posicao.getAcao());
            linha.put("quantidade", posicao.getQuantidade());
            linha.put("precoAtual", precoAtual);
            linha.put("total", total);
            acoes.add(linha);
        }

        Map<String, Object> resposta = new LinkedHashMap<>();
        resposta.put("acoes", acoes);
        resposta.put("saldo", conta.getSaldo());
        resposta.put("patrimonio", conta.getSaldo().add(totalAcoes));
        return resposta;
    }

    private Conta buscaContaDoToken(String token){
        String email = jwtUtil.extractUsername(token.substring(7));
        return contaRepository.findByUsuarioEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Conta não encontrada"));
    }

    @Transactional
    public Negociacao comprar (String token, String acao, Integer quantidade){
        validaQuantidade(quantidade);
        Conta conta = buscaContaDoToken(token);
        CotacaoAcaoResponse cotacao = buscar(acao);
        BigDecimal custo = calculaTotal(cotacao, quantidade);
        if(conta.getSaldo().compareTo(custo) <0){
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "Saldo insuficiente");
        }
        conta.setSaldo(conta.getSaldo().subtract(custo));
        contaRepository.save(conta);
        registraTransacao(conta, TipoTransacao.COMPRA, custo);
        return registraNegociacao(conta, cotacao, AcaoEnum.COMPRA, quantidade, custo);
    }

    @Transactional
    public Negociacao vender (String token, String acao, Integer quantidade){
        validaQuantidade(quantidade);
        Conta conta = buscaContaDoToken(token);
        CotacaoAcaoResponse cotacao = buscar(acao);
        Long possui = negociacaoRepository.quantidadeDaAcao(conta, cotacao.getSymbol());
        if (possui < quantidade) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT,
                    "Quantidade insuficiente: você possui " + possui + " " + cotacao.getSymbol());
        }
        BigDecimal valorVenda = calculaTotal(cotacao, quantidade);
        conta.setSaldo(conta.getSaldo().add(valorVenda));
        contaRepository.save(conta);
        registraTransacao(conta, TipoTransacao.VENDA, valorVenda);
        return registraNegociacao(conta, cotacao, AcaoEnum.VENDA, quantidade, valorVenda);
    }

    public List<Negociacao> historico(String token){
        Conta conta = buscaContaDoToken(token);
        return negociacaoRepository.findByContaOrderByDataHoraDesc(conta);
    }

    private void validaQuantidade(Integer quantidade){
        if (quantidade == null || quantidade <= 0){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantidade deve ser maior que zero");
        }
    }

    private BigDecimal calculaTotal(CotacaoAcaoResponse cotacao, Integer quantidade){
        return cotacao.getRegularMarketPrice()
                .multiply(BigDecimal.valueOf(quantidade))
                .setScale(2, RoundingMode.HALF_EVEN);
    }

    private Negociacao registraNegociacao(Conta conta, CotacaoAcaoResponse cotacao, AcaoEnum tipo,
                                          Integer quantidade, BigDecimal total){
        return negociacaoRepository.save(Negociacao.builder()
                .conta(conta)
                .acao(cotacao.getSymbol())
                .tipo(tipo)
                .quantidade(quantidade)
                .precoUnitario(cotacao.getRegularMarketPrice())
                .precoFinal(total)
                .dataHora(LocalDateTime.now())
                .build());
    }

    private void registraTransacao(Conta conta, TipoTransacao tipo, BigDecimal valor){
        transacaoRepository.save(Transacao.builder()
                .conta(conta)
                .tipo(tipo)
                .valor(valor)
                .saldoApos(conta.getSaldo())
                .dataHora(LocalDateTime.now())
                .build());
    }
}
