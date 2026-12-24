package org.akashihi.mdg.api.util

import tools.jackson.core.JacksonException
import tools.jackson.databind.ObjectMapper

object FilterConverter {
    fun buildFilter(query: String?, objectMapper: ObjectMapper): Map<String, String> {
        if (query == null) {
            return emptyMap()
        }
        val parsedQuery = try {
            objectMapper.readValue(query, Map::class.java)
        } catch (_: JacksonException) {
            null
        } ?: return emptyMap()
        return buildMap {
            for ((key, value) in parsedQuery) {
                if (key is String && value is String) {
                    put(key, value)
                }
            }
        }
    }
}
