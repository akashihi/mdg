package org.akashihi.mdg.api.v1.json

import com.fasterxml.jackson.annotation.JsonSetter
import com.fasterxml.jackson.annotation.Nulls
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer
import org.springframework.context.annotation.Configuration
import tools.jackson.databind.cfg.CoercionAction
import tools.jackson.databind.cfg.CoercionInputShape
import tools.jackson.databind.json.JsonMapper
import tools.jackson.databind.module.SimpleModule
import tools.jackson.databind.type.LogicalType
import tools.jackson.module.kotlin.KotlinFeature
import tools.jackson.module.kotlin.kotlinModule

internal fun applyStrictCoercions(builder: JsonMapper.Builder) {
    builder.withCoercionConfig(LogicalType.Integer) { config ->
        config
            .setCoercion(CoercionInputShape.String, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.EmptyString, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.Boolean, CoercionAction.Fail)
    }
    builder.withCoercionConfig(LogicalType.Float) { config ->
        config
            .setCoercion(CoercionInputShape.String, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.EmptyString, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.Boolean, CoercionAction.Fail)
    }
    builder.withCoercionConfig(LogicalType.Boolean) { config ->
        config
            .setCoercion(CoercionInputShape.String, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.EmptyString, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.Integer, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.Float, CoercionAction.Fail)
    }
    builder.withCoercionConfig(LogicalType.Enum) { config ->
        config
            .setCoercion(CoercionInputShape.Integer, CoercionAction.Fail)
            .setCoercion(CoercionInputShape.EmptyString, CoercionAction.Fail)
    }
    // The specification lets most optional properties be absent, but not null: {"id": null} is not an
    // integer. The Kotlin module hands both to a nullable parameter as null, and a primitive Int or
    // Boolean silently turns an explicit null into 0 or false, so an explicit null has to be refused
    // while the body is read. Properties the specification types as nullable opt back in with
    // @JsonSetter(nulls = Nulls.SET).
    builder.changeDefaultNullHandling { JsonSetter.Value.forValueNulls(Nulls.FAIL) }
    // The Kotlin module would also refuse a null inside a list. The services answer those with their own, more precise errors.
    builder.addModule(kotlinModule { disable(KotlinFeature.StrictNullChecks) })
}

@Configuration
open class StrictCoercionCustomizer : JsonMapperBuilderCustomizer {
    override fun customize(builder: JsonMapper.Builder) {
        applyStrictCoercions(builder)
        builder.addModule(strictIntegralModule())
    }
}
