package org.akashihi.mdg.service

import org.akashihi.mdg.api.v1.MdgException
import org.akashihi.mdg.dao.AccountRepository
import org.akashihi.mdg.dao.OperationRepository
import org.akashihi.mdg.dao.TagRepository
import org.akashihi.mdg.dao.TransactionRepository
import org.akashihi.mdg.entity.Account
import org.akashihi.mdg.entity.AccountType
import org.akashihi.mdg.entity.Currency
import org.akashihi.mdg.entity.Operation
import org.akashihi.mdg.entity.Rate
import org.akashihi.mdg.entity.Tag
import org.akashihi.mdg.entity.Transaction
import org.junit.jupiter.api.Assertions
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.TestInstance
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.ArgumentMatchers
import org.mockito.Mock
import org.mockito.Mockito
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.any
import org.mockito.kotlin.eq
import org.springframework.data.domain.Pageable
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDateTime
import java.util.Optional

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@ExtendWith(MockitoExtension::class)
internal class TransactionServiceTest(@param:Mock private val accountRepository: AccountRepository,
                                      @param:Mock private val transactionRepository: TransactionRepository,
                                      @param:Mock private val tagRepository: TagRepository,
                                      @param:Mock private val operationRepository: OperationRepository,
                                      @param:Mock private val searchService: SearchService,
                                      @param:Mock private val rateService: RateService) {

    private val transactionService: TransactionService = TransactionService(accountRepository, transactionRepository, tagRepository, operationRepository, searchService, rateService)

    private fun makeAccount(currencyId: Long): Account {
        val currency = Currency(code="", name="", active = true, id = currencyId)
        return Account(accountType = AccountType.ASSET, balance = BigDecimal.ZERO, primaryBalance = BigDecimal.ZERO, name = "TEST", currency = currency)
    }

    private fun makeOperation(currencyId: Long, rate: String, amount: String, tx: Transaction): Operation {
        val account = makeAccount(currencyId)
        return Operation(rate = BigDecimal(rate), amount = BigDecimal(amount), account = account, transaction = tx)
    }

    @Test
    fun replaceCurrencyKeepingDefault() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        val usdOp = makeOperation(840L, "0.84", "-119", tx)
        val eurOp = makeOperation(978L, "1", "200", tx)
        val czkOp1 = makeOperation(203L, "0.04", "-1250", tx)
        val czkOp2 = makeOperation(203L, "0.04", "-1250", tx)
        val ops = mutableListOf(usdOp, eurOp, czkOp1, czkOp2)
        tx.operations = ops
        val newTx = transactionService.replaceCurrency(tx, czkOp1.account!!, eurOp.account!!.currency!!)
        val replaced = newTx.operations.stream().filter { o: Operation -> o.account == czkOp1.account }.findFirst().get()
        Assertions.assertEquals(BigDecimal.ONE, replaced.rate)
        Assertions.assertEquals(BigDecimal("-50.04"), replaced.amount)
        val eurSum = newTx.operations.stream().map { o: Operation -> o.amount.multiply(o.rate) }.reduce(BigDecimal.ZERO) { obj: BigDecimal, augend: BigDecimal? -> obj.add(augend) }
        Assertions.assertEquals(BigDecimal.ZERO, eurSum.stripTrailingZeros())
    }

    @Test
    fun replaceCurrencySkippingDefault() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        val usdOp = makeOperation(840L, "0.84", "-119", tx)
        val eurOp = makeOperation(978L, "1", "200", tx)
        val czkOp1 = makeOperation(203L, "0.04", "-1250", tx)
        val czkOp2 = makeOperation(203L, "0.04", "-1250", tx)
        val ops = mutableListOf(usdOp, eurOp, czkOp1, czkOp2)
        tx.operations = ops
        Mockito.`when`(
            rateService.getPair(any(), eq(eurOp.account!!.currency!!), eq(usdOp.account!!.currency!!))
        ).thenReturn(Rate(LocalDateTime.MIN, LocalDateTime.MAX, eurOp.account!!.currency!!.id!!, usdOp.account!!.currency!!.id!!, BigDecimal("0.84"), 1L))
        val newTx = transactionService.replaceCurrency(tx, czkOp1.account!!, usdOp.account!!.currency!!)
        val replaced = newTx.operations.stream().filter { o: Operation -> o.account == czkOp1.account }.findFirst().get()
        Assertions.assertEquals(BigDecimal("0.84"), replaced.rate)
        Assertions.assertEquals(BigDecimal("-59.57"), replaced.amount)
        val eurSum = newTx.operations.stream().map { o: Operation -> o.amount.multiply(o.rate) }.reduce(BigDecimal.ZERO) { obj: BigDecimal, augend: BigDecimal? -> obj.add(augend) }
        Assertions.assertEquals(BigDecimal.ZERO, eurSum.setScale(2, RoundingMode.DOWN).stripTrailingZeros())
    }

    @Test
    fun replaceDefault() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        val usdOp = makeOperation(840L, "0.84", "-119", tx)
        val eurOp = makeOperation(978L, "1", "200", tx)
        val czkOp1 = makeOperation(203L, "0.04", "-1250", tx)
        val czkOp2 = makeOperation(203L, "0.04", "-1250", tx)
        val ops = mutableListOf(usdOp, eurOp, czkOp1, czkOp2)
        tx.operations = ops
        Mockito.`when`(
            rateService.getPair(any(), eq(usdOp.account!!.currency!!), eq(czkOp1.account!!.currency!!))
        ).thenReturn(Rate(LocalDateTime.MIN, LocalDateTime.MAX, usdOp.account!!.currency!!.id!!, usdOp.account!!.currency!!.id!!, BigDecimal("21.00"), 1L))
        val newTx = transactionService.replaceCurrency(tx, eurOp.account!!, czkOp1.account!!.currency!!)
        val replaced = newTx.operations.stream().filter { o: Operation -> o.account == eurOp.account }.findFirst().get()
        Assertions.assertEquals(BigDecimal.ONE, replaced.rate)
        Assertions.assertEquals(BigDecimal("4999"), replaced.amount.stripTrailingZeros())
        val eurSum = newTx.operations.stream().map { o: Operation -> o.amount.multiply(o.rate) }.reduce(BigDecimal.ZERO) { obj: BigDecimal, augend: BigDecimal? -> obj.add(augend) }
        Assertions.assertEquals(BigDecimal.ZERO, eurSum.setScale(2, RoundingMode.DOWN).stripTrailingZeros())
    }

    // A limit below one used to reach PageRequest.of, which raises IllegalArgumentException and
    // ends up in the catch-all handler as a 500. See MIGRATION-NOTES.md #25.
    @Test
    fun rejectsPageLimitBelowOne() {
        listOf(0, -1).forEach { limit ->
            val e = Assertions.assertThrows(MdgException::class.java) {
                transactionService.list(mapOf(), listOf(), limit, null)
            }
            Assertions.assertEquals("REQUEST_PARAMETER_INVALID", e.code)
        }
    }

    // An operation without an account_id used to reach findByIdOrNull with a null id, which
    // Spring Data rejects before any lookup happens, ending in the catch-all handler as a
    // 500. See MIGRATION-NOTES.md #30.
    @Test
    fun rejectsOperationWithoutAccount() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        tx.operations = mutableListOf(Operation(rate = null, amount = BigDecimal.ONE, transaction = tx))

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_DATA_INVALID", e.code)
    }

    // Jackson accepts a null array element past a declared element type that forbids one, so
    // `"operations": [null]` used to reach the first dereference and end in the catch-all
    // handler as a 500. See MIGRATION-NOTES.md #30.
    @Test
    fun rejectsNullOperation() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        // Erasure is how Jackson gets a null past the declared element type in the first place.
        @Suppress("UNCHECKED_CAST")
        tx.operations = mutableListOf<Operation?>(null) as MutableCollection<Operation>

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_DATA_INVALID", e.code)
    }

    // `"tags": [null]` gets past Jackson the same way, and both create and update dereferenced
    // the tag before anything checked it. See MIGRATION-NOTES.md #35.
    @Test
    fun rejectsNullTag() {
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        @Suppress("UNCHECKED_CAST")
        tx.tags = mutableSetOf<Tag?>(null) as MutableSet<Tag>

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_DATA_INVALID", e.code)
    }

    @Test
    fun rejectsNullTagOnUpdate() {
        val stored = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        Mockito.`when`(transactionRepository.findById(1L)).thenReturn(Optional.of(stored))
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        @Suppress("UNCHECKED_CAST")
        tx.tags = mutableSetOf<Tag?>(null) as MutableSet<Tag>

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.update(1L, tx) }
        Assertions.assertEquals("TRANSACTION_DATA_INVALID", e.code)
    }

    private fun balancedOperations(accountId: Long) = mutableListOf(
        Operation(rate = BigDecimal.ONE, amount = BigDecimal("10"), account_id = accountId),
        Operation(rate = BigDecimal.ONE, amount = BigDecimal("-10"), account_id = accountId)
    )

    // BigDecimal equality also compares the scale, so 0.00 is not equal to 0 and 1.00 is not equal to 1
    @Test
    fun operationsWithScaledZeroAmountAreDropped() {
        val operations = mutableListOf(
            Operation(rate = BigDecimal.ONE, amount = BigDecimal("0.00"), account_id = 11L),
            Operation(rate = BigDecimal.ONE, amount = BigDecimal("0.0"), account_id = 11L)
        )
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = operations)

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_EMPTY", e.code)
    }

    @Test
    fun scaledZeroRateIsRejected() {
        Mockito.`when`(accountRepository.findById(11L)).thenReturn(Optional.of(makeAccount(840L)))
        val operations = balancedOperations(11L)
        operations.add(Operation(rate = BigDecimal("0.00"), amount = BigDecimal("5"), account_id = 11L))
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = operations)

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_ZERO_RATE", e.code)
    }

    @Test
    fun scaledOneIsTheDefaultRate() {
        Mockito.`when`(accountRepository.findById(11L)).thenReturn(Optional.of(makeAccount(840L)))
        Mockito.`when`(transactionRepository.save(any<Transaction>())).thenAnswer { (it.arguments[0] as Transaction).apply { id = 42L } }
        val operations = balancedOperations(11L).onEach { it.rate = BigDecimal("1.00") }
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = operations)

        Assertions.assertEquals(2, transactionService.create(tx).operations.size)
    }

    @Test
    fun scaledOneIsAmbiguousForSeveralCurrencies() {
        Mockito.`when`(accountRepository.findById(11L)).thenReturn(Optional.of(makeAccount(840L)))
        Mockito.`when`(accountRepository.findById(12L)).thenReturn(Optional.of(makeAccount(978L)))
        val operations = mutableListOf(
            Operation(rate = BigDecimal.ONE, amount = BigDecimal("10"), account_id = 11L),
            Operation(rate = BigDecimal("1.00"), amount = BigDecimal("-10"), account_id = 12L)
        )
        val tx = Transaction(ts = LocalDateTime.now(), tags = mutableSetOf(), operations = operations)

        val e = Assertions.assertThrows(MdgException::class.java) { transactionService.create(tx) }
        Assertions.assertEquals("TRANSACTION_AMBIGUOUS_RATE", e.code)
    }

    @Test
    fun listReturnsEmptyPageWithoutQueryWhenSearchMatchesNothing() {
        val filter = mapOf("comment" to "nothing like this")
        Mockito.`when`(searchService.resolve(filter)).thenReturn(SearchCriteria(matchesNothing = true))

        val result = transactionService.list(filter, listOf(), 10, null)

        Assertions.assertTrue(result.items.isEmpty())
        Assertions.assertEquals(0L, result.left)
        Mockito.verify(transactionRepository, Mockito.never()).findAll(any<Specification<Transaction>>(), any<Pageable>())
        Mockito.verify(transactionRepository, Mockito.never()).findAll(any<Specification<Transaction>>(), any<Sort>())
    }

    @Test
    fun createStoresSearchTermsOfTheSavedTransaction() {
        Mockito.`when`(accountRepository.findById(11L)).thenReturn(Optional.of(makeAccount(840L)))
        Mockito.`when`(transactionRepository.save(any<Transaction>())).thenAnswer {
            val saved = it.arguments[0] as Transaction
            saved.id = 42L
            saved
        }
        val tx = Transaction(comment = "fresh milk", ts = LocalDateTime.now(), tags = mutableSetOf(), operations = balancedOperations(11L))

        transactionService.create(tx)

        Mockito.verify(searchService).store(42L, "fresh milk")
    }

    @Test
    fun updateStoresSearchTermsOfTheNewComment() {
        val stored = Transaction(comment = "old comment", ts = LocalDateTime.now(), tags = mutableSetOf(), operations = mutableListOf())
        Mockito.`when`(transactionRepository.findById(7L)).thenReturn(Optional.of(stored))
        Mockito.`when`(transactionRepository.save(stored)).thenReturn(stored)
        Mockito.`when`(accountRepository.findById(12L)).thenReturn(Optional.of(makeAccount(840L)))
        val newTx = Transaction(comment = "new comment", ts = LocalDateTime.now(), tags = mutableSetOf(), operations = balancedOperations(12L))

        transactionService.update(7L, newTx)

        Mockito.verify(searchService).store(7L, "new comment")
    }
}
