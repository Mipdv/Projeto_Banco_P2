package com.infrastructure.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BEARER = "bearerAuth";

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
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                // Todas as rotas exigem o token por padrão; login e cadastro sobrescrevem com @SecurityRequirements()
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
