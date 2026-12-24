package org.akashihi.mdg.entity

enum class BudgetEntryMode {
    SINGLE, EVEN, PRORATED;

    fun toDbValue(): String {
        return name.lowercase()
    }

    companion object {
        fun from(status: String): BudgetEntryMode {
            return valueOf(status.uppercase())
        }

        fun from(even: Boolean, prorated: Boolean): BudgetEntryMode {
            return when {
                even && prorated -> PRORATED
                even -> EVEN
                else -> SINGLE
            }
        }

        fun flatten(modes: Collection<BudgetEntryMode>): BudgetEntryMode {
            return when {
                SINGLE in modes -> SINGLE
                EVEN in modes -> EVEN
                else -> PRORATED
            }
        }
    }
}
