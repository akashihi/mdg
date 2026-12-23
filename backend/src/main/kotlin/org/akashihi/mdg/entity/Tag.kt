package org.akashihi.mdg.entity

import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import org.akashihi.mdg.api.v1.json.TagDeserializer
import org.akashihi.mdg.api.v1.json.TagSerializer
import tools.jackson.databind.annotation.JsonDeserialize
import tools.jackson.databind.annotation.JsonSerialize

@Entity
@JsonSerialize(using = TagSerializer::class)
@JsonDeserialize(using = TagDeserializer::class)
class Tag(
    val tag: String,
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null

)
