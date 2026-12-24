package org.akashihi.mdg.entity

import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSetter
import com.fasterxml.jackson.annotation.Nulls
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.JoinTable
import jakarta.persistence.ManyToMany
import jakarta.persistence.OneToMany
import jakarta.persistence.OrderBy
import jakarta.persistence.Table
import java.time.LocalDateTime

@Entity
@Table(name = "tx")
class Transaction(
    @JsonSetter(nulls = Nulls.SET)
    var comment: String? = null,

    @JsonProperty("timestamp")
    var ts: LocalDateTime,

    @ManyToMany
    @JoinTable(name = "tx_tags", joinColumns = [JoinColumn(name = "tx_id")], inverseJoinColumns = [JoinColumn(name = "tag_id")])
    var tags: MutableSet<Tag> = mutableSetOf(),

    @OneToMany(mappedBy = "transaction")
    @OrderBy("id")
    var operations: MutableCollection<Operation>,

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null
)
