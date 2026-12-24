package org.akashihi.mdg.api.v1

class MdgException(val code: String, cause: Throwable? = null) : RuntimeException(cause)
