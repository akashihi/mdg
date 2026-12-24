package org.akashihi.mdg.entity

import jakarta.persistence.Entity
import jakarta.persistence.Id

@Entity
class Error(
    val status: Int,
    val title: String,
    val detail: String,
    @Id
    val code: String
)
