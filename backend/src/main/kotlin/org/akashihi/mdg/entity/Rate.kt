package org.akashihi.mdg.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.akashihi.mdg.api.v1.json.TsSerializer
import tools.jackson.databind.annotation.JsonSerialize
import java.math.BigDecimal
import java.time.LocalDateTime

@Entity
@Table(name = "rates")
class Rate(
    @Column(name = "rate_beginning")
    @field:JsonSerialize(using = TsSerializer::class)
    var beginning: LocalDateTime,

    @Column(name = "rate_end")
    @field:JsonSerialize(using = TsSerializer::class)
    var end: LocalDateTime,

    @Column(name = "from_id")
    val from: Long,

    @Column(name = "to_id")
    val to: Long,
    val rate: BigDecimal,

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null
)
