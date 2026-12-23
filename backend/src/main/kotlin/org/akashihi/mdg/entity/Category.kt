package org.akashihi.mdg.entity

import com.fasterxml.jackson.annotation.JsonInclude
import com.fasterxml.jackson.annotation.JsonProperty
import jakarta.persistence.Convert
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Transient
import org.akashihi.mdg.dao.AccountTypeConverter

@Entity
class Category(
    @Convert(converter = AccountTypeConverter::class)
    @JsonProperty("account_type")
    val accountType: AccountType,
    var name: String,
    var priority: Int,

    @Transient
    @JsonProperty("parent_id")
    @field:JsonInclude(JsonInclude.Include.NON_NULL)
    var parentId: Long? = null,

    @Transient
    var children: Collection<Category> = emptyList(),

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null
)
