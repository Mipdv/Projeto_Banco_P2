package com.infrastructure.config;

// Exemplos de corpo de requisição exibidos no Swagger (constantes, para as anotações poderem usá-las).
public final class ExemplosApi {

    private ExemplosApi() {
    }

    public static final String CADASTRO = """
            {
              "nome": "Investidor Mister",
              "cpf": "97460856894",
              "email": "investidor@mister.com",
              "senha": "123456",
              "dataDeNascimento": "1990-03-15T00:00:00",
              "telefone": [{ "ddd": "11", "numero": "987654321" }],
              "objetivo": "Crescimento do patrimônio no longo prazo",
              "volume": "Até R$ 1.000.000",
              "perfil": "Invisto por conta própria"
            }""";

    public static final String LOGIN = """
            { "email": "investidor@mister.com", "senha": "123456" }""";

    public static final String REDEFINIR_SENHA = """
            {
              "email": "investidor@mister.com",
              "cpf": "974.608.568-94",
              "dataDeNascimento": "1990-03-15T00:00:00",
              "senha": "novaSenha123"
            }""";

    public static final String ALTERAR_EMAIL = """
            { "email": "novo@email.com", "senha": "senha-atual" }""";

    public static final String ATUALIZAR_USUARIO = """
            { "nome": "Investidor Mister Silva" }""";

    public static final String TELEFONE = """
            { "ddd": "83", "numero": "987654321" }""";

    public static final String ENDERECO = """
            {
              "rua": "das Ostras",
              "numero": 13,
              "complemento": "apto 2",
              "cidade": "Santa Terezinha",
              "estado": "PE",
              "cep": "58899-240"
            }""";

    public static final String CONVERSAO = """
            { "moedaOrigem": "USD", "moedaDestino": "BRL", "valor": 100 }""";

    public static final String CONTATO = """
            { "email": "voce@email.com", "telefone": "(11) 98765-4321" }""";

    public static final String CARTEIRA = """
            {
              "acoes": [
                { "acao": "ITUB4", "quantidade": 2, "precoAtual": 48.30, "total": 96.60 },
                { "acao": "PETR4", "quantidade": 7, "precoAtual": 58.68, "total": 410.76 }
              ],
              "saldo": 1000.00,
              "patrimonio": 1507.36
            }""";
}
