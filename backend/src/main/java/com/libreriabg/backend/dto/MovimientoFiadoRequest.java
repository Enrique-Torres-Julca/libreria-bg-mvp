package com.libreriabg.backend.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class MovimientoFiadoRequest {
    private String tipoMovimiento; // ABONO | AUMENTO
    private BigDecimal monto;
    private String nota;
    private Integer usuarioId;
}