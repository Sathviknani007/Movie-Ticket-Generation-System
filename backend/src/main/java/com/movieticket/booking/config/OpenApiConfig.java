package com.movieticket.booking.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI movieTicketOpenAPI(AppProperties appProperties) {
        return new OpenAPI()
                .info(new Info()
                        .title("Movie Ticket Generation System API")
                        .version("v1")
                        .description("Customer-facing REST API for browsing movies, booking seats, paying via an internal Mock Payment Gateway (for development and hackathon demonstration only), and generating QR/PDF tickets."))
                .components(new Components()
                        .addSecuritySchemes("cookieAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE)
                                .name(appProperties.getJwt().getCookieName())));
    }
}
