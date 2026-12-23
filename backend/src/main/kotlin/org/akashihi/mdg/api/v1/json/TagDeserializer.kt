package org.akashihi.mdg.api.v1.json

import org.akashihi.mdg.entity.Tag
import tools.jackson.core.JsonParser
import tools.jackson.databind.DeserializationContext
import tools.jackson.databind.deser.std.StdDeserializer
import java.io.IOException

open class TagDeserializer : StdDeserializer<Tag>(Tag::class.java) {
    @Throws(IOException::class)
    override fun deserialize(jsonParser: JsonParser, deserializationContext: DeserializationContext): Tag {
        val tagString = deserializationContext.readValue(jsonParser, String::class.java)
        return Tag(tagString)
    }
}
