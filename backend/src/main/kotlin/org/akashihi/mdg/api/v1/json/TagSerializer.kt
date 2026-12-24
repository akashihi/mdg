package org.akashihi.mdg.api.v1.json

import org.akashihi.mdg.entity.Tag
import tools.jackson.core.JsonGenerator
import tools.jackson.databind.SerializationContext
import tools.jackson.databind.ser.std.StdSerializer
import java.io.IOException

class TagSerializer : StdSerializer<Tag>(Tag::class.java) {
    @Throws(IOException::class)
    override fun serialize(tag: Tag, jsonGenerator: JsonGenerator, serializationContext: SerializationContext) {
        jsonGenerator.writeString(tag.tag)
    }
}
