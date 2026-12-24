package org.akashihi.mdg.api.v1.json

import tools.jackson.databind.DatabindException
import tools.jackson.databind.module.SimpleModule
import tools.jackson.module.kotlin.jacksonMapperBuilder
import tools.jackson.module.kotlin.readValue
import io.kotest.matchers.shouldBe
import io.kotest.matchers.string.shouldContain
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.TestInstance
import org.junit.jupiter.api.assertThrows

data class TestNamed(val name: String?, val tags: List<String>?)

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class StrictStringDeserializerTest {

    private val objectMapper = jacksonMapperBuilder().addModule(SimpleModule().addDeserializer(String::class.java, StrictStringDeserializer())).build()

    @Test
    fun plainStringsAreAccepted() {
        val actual = objectMapper.readValue<TestNamed>("""{"name":"Wallet","tags":["food"]}""")
        actual shouldBe TestNamed("Wallet", listOf("food"))
    }

    @Test
    fun nullIsAccepted() {
        objectMapper.readValue<TestNamed>("""{"name":null}""") shouldBe TestNamed(null, null)
    }

    @Test
    fun numberIsNotAString() {
        // Jackson's own reader would have taken the textual form and stored the account name "42"
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":42}""") }
        e.message shouldContain "A string is expected"
    }

    @Test
    fun floatIsNotAString() {
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":1.5}""") }
        e.message shouldContain "A string is expected"
    }

    @Test
    fun booleanIsNotAString() {
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":false}""") }
        e.message shouldContain "A string is expected"
    }

    @Test
    fun numberIsNotAStringInAListElementEither() {
        // Tags go through the same deserializer, by way of TagDeserializer.readValue
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":"Wallet","tags":[42]}""") }
        e.message shouldContain "A string is expected"
    }

    @Test
    fun nulInPropertyIsRejected() {
        // PostgreSQL refuses U+0000 in text, so it has to be stopped before the insert
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":"a\u0000b"}""") }
        e.message shouldContain "NUL character is not allowed"
    }

    @Test
    fun nulInListElementIsRejected() {
        val e = assertThrows<DatabindException> { objectMapper.readValue<TestNamed>("""{"name":"Wallet","tags":["\u0000"]}""") }
        e.message shouldContain "NUL character is not allowed"
    }
}
