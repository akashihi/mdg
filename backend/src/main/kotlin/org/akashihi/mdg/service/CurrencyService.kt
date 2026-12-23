package org.akashihi.mdg.service

import jakarta.transaction.Transactional
import org.akashihi.mdg.dao.CurrencyRepository
import org.akashihi.mdg.entity.Currency
import org.springframework.data.domain.Sort
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import java.util.*

@Service
class CurrencyService(private val currencyRepository: CurrencyRepository) {
    fun list(): Collection<Currency> = currencyRepository.findAll(Sort.by("active").descending().and(Sort.by("name").ascending()))

    fun listActive(): Collection<Currency> = currencyRepository.findAllByActiveTrueOrderByNameAsc()

    operator fun get(id: Long): Currency? = currencyRepository.findByIdOrNull(id)

    @Transactional
    fun update(id: Long, currency: Currency): Currency? {
        return currencyRepository.findByIdOrNull(id)?.let {
            it.active = currency.active
            currencyRepository.save(it)
            return it
        }
    }
}
