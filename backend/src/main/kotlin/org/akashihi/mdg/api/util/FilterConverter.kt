package org.akashihi.mdg.api.util

import tools.jackson.core.JacksonException
import tools.jackson.databind.ObjectMapper
import java.util.Collections
import kotlin.collections.HashMap

object FilterConverter {
    fun buildFilter(query: String?, objectMapper: ObjectMapper): Map<String, String> {
        if (query == null) {
            return Collections.emptyMap()
        }
        val parsedQuery = try {
            objectMapper.readValue(query, Map::class.java)
        } catch (_: JacksonException) {
            null
        } ?: return Collections.emptyMap()
        val queryMap = HashMap<String, String>()
        parsedQuery
            .keys.filter { it is String && parsedQuery[it] is String }
            .forEach { queryMap[it as String] = parsedQuery[it] as String }
        return queryMap
    }
}
