package org.akashihi.mdg

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpHeaders
import org.springframework.web.client.RestClient

@Configuration
class RestClientConfig {
    /** Yahoo Finance answers 429 to the JDK client's default User-Agent, so an explicit one is required. */
    @Bean
    fun restClient(): RestClient = RestClient.builder().defaultHeader(HttpHeaders.USER_AGENT, "RestClient").build()
}
