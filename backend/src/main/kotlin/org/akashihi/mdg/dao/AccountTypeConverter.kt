package org.akashihi.mdg.dao

import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter
import org.akashihi.mdg.entity.AccountType
import org.akashihi.mdg.entity.AccountType.Companion.from

@Converter
class AccountTypeConverter : AttributeConverter<AccountType, String> {
    override fun convertToDatabaseColumn(accountType: AccountType): String {
        return accountType.toDbValue()
    }

    override fun convertToEntityAttribute(s: String): AccountType {
        return from(s)
    }
}
