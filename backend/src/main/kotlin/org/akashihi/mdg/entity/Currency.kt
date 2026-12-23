package org.akashihi.mdg.entity

import jakarta.persistence.Entity
import jakarta.persistence.Id
import org.hibernate.Hibernate

@Entity
class Currency(
    var code: String,
    var name: String,
    var active: Boolean,
    @Id
    val id: Long? = null
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) {
            return true
        }
        if (other == null || Hibernate.getClass(this) != Hibernate.getClass(other)) {
            return false
        }
        val currency = other as Currency
        return id != null && id == currency.id
    }

    override fun hashCode(): Int {
        return javaClass.hashCode()
    }
}
