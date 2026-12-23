package org.akashihi.mdg.service

import org.akashihi.mdg.RestClientConfig
import org.akashihi.mdg.dao.RateRepository
import org.akashihi.mdg.entity.Currency
import org.akashihi.mdg.entity.Rate
import org.hamcrest.Matchers.endsWith
import org.junit.jupiter.api.Assertions
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.argumentCaptor
import org.mockito.kotlin.mock
import org.mockito.kotlin.never
import org.mockito.kotlin.times
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.test.web.client.ExpectedCount.manyTimes
import org.springframework.test.web.client.MockRestServiceServer
import org.springframework.test.web.client.match.MockRestRequestMatchers.header
import org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo
import org.springframework.test.web.client.response.MockRestResponseCreators.withStatus
import org.springframework.web.client.HttpServerErrorException
import java.math.BigDecimal

internal class RateServiceTest {
    private val rateRepository = mock<RateRepository>()
    private val currencyService = mock<CurrencyService>()
    private val restClientBuilder = RestClientConfig().restClient().mutate()
    private val server = MockRestServiceServer.bindTo(restClientBuilder).ignoreExpectOrder(true).build()
    private val service = RateService(currencyService, rateRepository, mock<SettingService>(), restClientBuilder.build())

    init {
        whenever(currencyService.listActive()).thenReturn(listOf(Currency("EUR", "Euro", true, 978), Currency("CZK", "Koruna", true, 203)))
    }

    private fun respond(symbols: String, status: HttpStatus, price: String = "0") {
        val body = """{"spark":{"result":[{"response":[{"meta":{"regularMarketPrice":$price}}]}]}}"""
        server.expect(manyTimes(), requestTo(endsWith("&symbols=$symbols%3DX")))
            .andExpect(header(HttpHeaders.USER_AGENT, "RestClient"))
            .andRespond(withStatus(status).contentType(MediaType.APPLICATION_JSON).body(body))
    }

    private fun savedRates(): Map<Pair<Long, Long>, BigDecimal> {
        val saved = argumentCaptor<Rate>()
        verify(rateRepository, times(2)).save(saved.capture())
        return saved.allValues.associate { Pair(it.from, it.to) to it.rate }
    }

    @Test
    fun directRatesAreSaved() {
        respond("EURCZK", HttpStatus.OK, "24.5")
        respond("CZKEUR", HttpStatus.OK, "0.04")

        service.updateRates()

        Assertions.assertEquals(mapOf(Pair(978L, 203L) to BigDecimal("24.5"), Pair(203L, 978L) to BigDecimal("0.04")), savedRates())
    }

    @Test
    fun missingDirectRateIsComputedOverUsd() {
        respond("EURCZK", HttpStatus.NOT_FOUND)
        respond("EURUSD", HttpStatus.OK, "1.5")
        respond("USDCZK", HttpStatus.OK, "20.5")
        respond("CZKEUR", HttpStatus.OK, "0.04")

        service.updateRates()

        Assertions.assertEquals(0, BigDecimal("30.75").compareTo(savedRates()[Pair(978L, 203L)]))
    }

    @Test
    fun responsesOtherThanOkGiveNoRate() {
        listOf("EURCZK", "EURUSD", "USDCZK", "CZKEUR", "CZKUSD", "USDEUR").forEach { respond(it, HttpStatus.ACCEPTED, "1.5") }

        service.updateRates()

        verify(rateRepository, never()).save(any<Rate>())
    }

    @Test
    fun serverErrorAbortsTheUpdate() {
        respond("EURCZK", HttpStatus.INTERNAL_SERVER_ERROR)

        Assertions.assertThrows(HttpServerErrorException::class.java) { service.updateRates() }

        verify(rateRepository, never()).save(any<Rate>())
    }
}
