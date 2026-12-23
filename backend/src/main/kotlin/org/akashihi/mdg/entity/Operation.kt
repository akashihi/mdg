package org.akashihi.mdg.entity

import com.fasterxml.jackson.annotation.JsonIgnore
import com.fasterxml.jackson.annotation.JsonInclude
import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSetter
import com.fasterxml.jackson.annotation.Nulls
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import org.hibernate.Hibernate
import org.hibernate.annotations.Formula
import java.math.BigDecimal

@Entity
class Operation(
    @ManyToOne
    @JoinColumn(name = "tx_id", nullable = false)
    @JsonIgnore
    var transaction: Transaction? = null,
    @JsonSetter(nulls = Nulls.SET)
    var rate: BigDecimal?,
    var amount: BigDecimal,

    @ManyToOne
    @JoinColumn(name = "account_id", nullable = false)
    @field:JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    var account: Account? = null,

    @Formula("account_id")
    var account_id: Long? = null,

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonIgnore
    val id: Long? = null
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) {
            return true
        }
        if (other == null || Hibernate.getClass(this) != Hibernate.getClass(other)) {
            return false
        }
        val operation = other as Operation
        return id != null && id == operation.id
    }

    override fun hashCode(): Int {
        return id?.hashCode() ?: 0
    }
}
