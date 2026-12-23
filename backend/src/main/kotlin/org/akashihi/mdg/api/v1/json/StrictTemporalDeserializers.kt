package org.akashihi.mdg.api.v1.json

import org.springframework.boot.jackson.JacksonComponent
import tools.jackson.core.JsonParser
import tools.jackson.core.JsonToken
import tools.jackson.databind.DeserializationContext
import tools.jackson.databind.deser.std.StdScalarDeserializer
import tools.jackson.databind.ext.javatime.deser.LocalDateDeserializer
import tools.jackson.databind.ext.javatime.deser.LocalDateTimeDeserializer
import java.io.IOException
import java.time.LocalDate
import java.time.LocalDateTime

@JacksonComponent
open class StrictLocalDateDeserializer : StdScalarDeserializer<LocalDate>(LocalDate::class.java) {
    @Throws(IOException::class)
    override fun deserialize(jsonParser: JsonParser, deserializationContext: DeserializationContext): LocalDate {
        if (!jsonParser.hasToken(JsonToken.VALUE_STRING)) {
            return deserializationContext.reportInputMismatch(
                LocalDate::class.java,
                "A date is expected as a string, got %s",
                jsonParser.currentToken()
            )
        }
        return LocalDateDeserializer.INSTANCE.deserialize(jsonParser, deserializationContext)
    }
}

@JacksonComponent
open class StrictLocalDateTimeDeserializer : StdScalarDeserializer<LocalDateTime>(LocalDateTime::class.java) {
    @Throws(IOException::class)
    override fun deserialize(jsonParser: JsonParser, deserializationContext: DeserializationContext): LocalDateTime {
        if (!jsonParser.hasToken(JsonToken.VALUE_STRING)) {
            return deserializationContext.reportInputMismatch(
                LocalDateTime::class.java,
                "A date-time is expected as a string, got %s",
                jsonParser.currentToken()
            )
        }
        return LocalDateTimeDeserializer.INSTANCE.deserialize(jsonParser, deserializationContext)
    }
}
