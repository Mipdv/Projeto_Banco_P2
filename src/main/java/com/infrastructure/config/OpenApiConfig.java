package com.infrastructure.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BEARER = "bearerAuth";
    private static final String ERRO = "Erro";

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Banco Mister API")
                        .version("0.2")
                        .description("""
                                API do Banco Mister: cadastro e login de usuários, conta (depósito, saque, extrato), \
                                compra e venda de ações, conversão de moedas e área administrativa.

                                **Como autenticar no Swagger:** faça `POST /usuario/login`, copie o token devolvido \
                                **sem** o prefixo `Bearer ` e cole no botão **Authorize**.

                                **Perfis:** `USER` (padrão) e `ADMIN`. Rotas em `/admin/**` exigem `ADMIN`."""))
                .components(new Components()
                        .addSecuritySchemes(BEARER, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT"))
                        // Formato único de erro da API (GlobalExceptionHandler)
                        .addSchemas(ERRO, new ObjectSchema()
                                .description("Erro tratado pela API")
                                .addProperty("message", new StringSchema().example("Saldo insuficiente"))))
                // Todas as rotas exigem o token por padrão; login e cadastro sobrescrevem com @SecurityRequirements()
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }

    // Completa todas as operações: 401 nas rotas protegidas, 403 em /admin e o formato { "message": ... }
    // em toda resposta de erro, sem repetir isso em cada anotação.
    @Bean
    public OperationCustomizer respostasPadrao() {
        return (operation, handlerMethod) -> {
            ApiResponses respostas = operation.getResponses() == null ? new ApiResponses() : operation.getResponses();
            boolean protegida = operation.getSecurity() == null || !operation.getSecurity().isEmpty();
            if (protegida) {
                respostas.putIfAbsent("401", new ApiResponse()
                        .description("Token ausente, malformado, expirado ou emitido antes da última troca de senha. Sem token, o corpo vem vazio."));
            }
            if ("AdminController".equals(handlerMethod.getBeanType().getSimpleName())) {
                respostas.putIfAbsent("403", new ApiResponse().description("Usuário sem o perfil ADMIN."));
            }
            respostas.forEach((codigo, resposta) -> {
                boolean erro = codigo.startsWith("4") || codigo.startsWith("5");
                if (erro && resposta.getContent() == null) {
                    resposta.setContent(new Content().addMediaType("application/json",
                            new MediaType().schema(new Schema<>().$ref("#/components/schemas/" + ERRO))));
                }
            });
            operation.setResponses(respostas);
            return operation;
        };
    }
}
