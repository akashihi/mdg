package org.akashihi.mdg.api.v1

import io.kotest.matchers.shouldBe
import org.akashihi.mdg.dao.ErrorRepository
import org.akashihi.mdg.entity.Error
import org.junit.jupiter.api.Test
import org.mockito.kotlin.doReturn
import org.mockito.kotlin.mock
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.web.bind.MissingServletRequestParameterException
import org.springframework.web.context.request.ServletWebRequest
import java.util.Optional

class RestExceptionHandlerTest {
    // Spring hands over read-only headers for this exception
    @Test
    fun missingParameterIsReportedWithTheApiMediaType() {
        val errors = mock<ErrorRepository> {
            on { findById("REQUEST_PARAMETER_MISSING") } doReturn Optional.of(Error(400, "Missing", "Detail", "REQUEST_PARAMETER_MISSING"))
        }
        val request = ServletWebRequest(MockHttpServletRequest("GET", "/reports/assets/simple"))

        val response = RestExceptionHandler(errors).handleException(MissingServletRequestParameterException("startDate", "LocalDate"), request)!!

        response.statusCode.value() shouldBe 400
        response.headers.getFirst("Content-Type") shouldBe "application/vnd.mdg+json;version=1"
        (response.body as Problem).code shouldBe "REQUEST_PARAMETER_MISSING"
    }
}
