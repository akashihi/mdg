package org.akashihi.mdg.entity

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id

@Entity
class Setting(
    var value: String,
    @Id
    @Column(name = "name")
    val id: String? = null
)
