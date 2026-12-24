package org.akashihi.mdg.dao

import jakarta.persistence.criteria.CriteriaBuilder
import jakarta.persistence.criteria.CriteriaQuery
import jakarta.persistence.criteria.Root
import org.akashihi.mdg.entity.Budget
import org.springframework.data.jpa.domain.Specification

object BudgetSpecification {
    fun followingBudgets(pointer: Long): Specification<Budget> = Specification { root: Root<Budget>, _: CriteriaQuery<*>?, criteriaBuilder: CriteriaBuilder -> criteriaBuilder.lessThan(root.get("id"), pointer) }
}
