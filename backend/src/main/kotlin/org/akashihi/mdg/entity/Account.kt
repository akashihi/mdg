package org.akashihi.mdg.entity

import com.fasterxml.jackson.annotation.JsonInclude
import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSetter
import com.fasterxml.jackson.annotation.Nulls
import jakarta.persistence.Convert
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import org.akashihi.mdg.dao.AccountTypeConverter
import org.hibernate.annotations.Formula
import java.math.BigDecimal

private const val BALANCE_QUERY = "coalesce((select ab.balance from account_balance as ab where ab.account_id=id), 0)"

@Entity
class Account(
    @Convert(converter = AccountTypeConverter::class)
    @JsonProperty("account_type")
    val accountType: AccountType,

    @JsonSetter(nulls = Nulls.SET)
    var name: String?,

    @ManyToOne
    @JoinColumn(name = "currency_id", nullable = false)
    @field:JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    var currency: Currency? = null,

    @Formula("currency_id")
    @JsonProperty("currency_id")
    var currencyId: Long? = null,

    @ManyToOne
    @JoinColumn(name = "category_id")
    @field:JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    var category: Category? = null,

    @Formula("category_id")
    @JsonSetter(nulls = Nulls.SET)
    @JsonProperty("category_id")
    @field:JsonInclude(JsonInclude.Include.NON_NULL)
    var categoryId: Long? = null,

    @Formula(BALANCE_QUERY)
    var balance: BigDecimal = BigDecimal.ZERO,

    @Formula("to_current_default_currency(currency_id, $BALANCE_QUERY)")
    @JsonProperty("primary_balance")
    var primaryBalance: BigDecimal = BigDecimal.ZERO,
    @JsonSetter(nulls = Nulls.SET)
    var hidden: Boolean? = null,
    @JsonSetter(nulls = Nulls.SET)
    var operational: Boolean? = null,
    @JsonSetter(nulls = Nulls.SET)
    var favorite: Boolean? = null,

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null
)
