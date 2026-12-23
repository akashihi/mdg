package org.akashihi.mdg.api.v1.json

import tools.jackson.core.JsonGenerator
import tools.jackson.databind.SerializationContext
import tools.jackson.databind.ser.std.StdSerializer
import java.io.IOException
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

open class TsSerializer : StdSerializer<LocalDateTime>(LocalDateTime::class.java) {
    @Throws(IOException::class)
    override fun serialize(localDateTime: LocalDateTime, jsonGenerator: JsonGenerator, serializationContext: SerializationContext) {
        jsonGenerator.writeString(localDateTime.format(DateTimeFormatter.ISO_DATE_TIME) + "Z")
    }
}
