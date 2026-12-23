package org.akashihi.mdg.api.v1.json

import tools.jackson.core.JsonParser
import tools.jackson.core.JsonToken
import tools.jackson.databind.DeserializationContext
import tools.jackson.databind.ValueDeserializer
import tools.jackson.databind.deser.jdk.NumberDeserializers
import tools.jackson.databind.deser.std.DelegatingDeserializer
import tools.jackson.databind.module.SimpleModule
import java.io.IOException

open class StrictIntegralDeserializer(delegatee: ValueDeserializer<*>) : DelegatingDeserializer(delegatee) {
    override fun newDelegatingInstance(newDelegatee: ValueDeserializer<*>): ValueDeserializer<*> = StrictIntegralDeserializer(newDelegatee)

    @Throws(IOException::class)
    override fun deserialize(jsonParser: JsonParser, deserializationContext: DeserializationContext): Any {
        if (jsonParser.hasToken(JsonToken.VALUE_NUMBER_FLOAT) && jsonParser.decimalValue.stripTrailingZeros().scale() > 0) {
            return deserializationContext.reportInputMismatch(handledType(), "An integer is expected, got %s", jsonParser.string)
        }
        return super.deserialize(jsonParser, deserializationContext)
    }
}

internal val INTEGRAL_TYPES: List<Class<*>> = listOf(
    Long::class.javaObjectType,
    Long::class.javaPrimitiveType!!,
    Int::class.javaObjectType,
    Int::class.javaPrimitiveType!!
)

internal fun strictIntegralDeserializerFor(type: Class<*>): ValueDeserializer<*> =
    StrictIntegralDeserializer(NumberDeserializers.find(type)!!)

@Suppress("UNCHECKED_CAST")
internal fun strictIntegralModule(): SimpleModule = SimpleModule("mdg-strict-integers").also { module ->
    INTEGRAL_TYPES.forEach { module.addDeserializer(it as Class<Any>, strictIntegralDeserializerFor(it) as ValueDeserializer<Any>) }
}
