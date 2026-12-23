package org.akashihi.mdg.service

import org.akashihi.mdg.dao.AccountRepository
import org.akashihi.mdg.dao.CategoryRepository
import org.akashihi.mdg.entity.AccountType
import org.akashihi.mdg.entity.Category
import org.junit.jupiter.api.Assertions
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever

internal class CategoryServiceTest {
    private val categoryRepository = mock<CategoryRepository>()
    private val service = CategoryService(categoryRepository, mock<AccountRepository>())

    @Test
    fun categoriesAreListedByTypeKeepingPriorityOrder() {
        // The repository orders by priority only
        whenever(categoryRepository.findTopCategories()).thenReturn(
            listOf(
                Category(AccountType.EXPENSE, "Food", 1, id = 1),
                Category(AccountType.INCOME, "Salary", 2, id = 2),
                Category(AccountType.ASSET, "Current", 3, id = 3),
                Category(AccountType.EXPENSE, "Rent", 4, id = 4),
                Category(AccountType.INCOME, "Bonuses", 5, id = 5),
                Category(AccountType.ASSET, "Savings", 6, id = 6)
            )
        )

        Assertions.assertEquals(listOf("Current", "Savings", "Salary", "Bonuses", "Food", "Rent"), service.list().map { it.name })
    }
}
