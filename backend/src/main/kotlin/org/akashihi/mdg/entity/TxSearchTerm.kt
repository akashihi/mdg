package org.akashihi.mdg.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.IdClass
import jakarta.persistence.Table
import java.io.Serializable

data class TxSearchTermId(var txId: Long = 0, var termId: Long = 0) : Serializable

@Entity
@Table(name = "tx_search_term")
@IdClass(TxSearchTermId::class)
class TxSearchTerm(
    @Id
    @Column(name = "tx_id")
    var txId: Long = 0,

    @Id
    @Column(name = "term_id")
    var termId: Long = 0
)
