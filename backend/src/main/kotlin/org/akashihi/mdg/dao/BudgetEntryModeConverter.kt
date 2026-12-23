package org.akashihi.mdg.dao

import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter
import org.akashihi.mdg.entity.BudgetEntryMode

@Converter
class BudgetEntryModeConverter : AttributeConverter<BudgetEntryMode, String> {
    override fun convertToDatabaseColumn(budgetEntryMode: BudgetEntryMode): String {
        return budgetEntryMode.toDbValue()
    }

    override fun convertToEntityAttribute(s: String): BudgetEntryMode {
        return BudgetEntryMode.from(s)
    }
}
