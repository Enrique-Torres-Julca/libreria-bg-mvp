package com.libreriabg.backend.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class CrearClienteFiadoRequest {
    private String nombreCompleto;
    private String telefonoWhatsapp;
    private BigDecimal limiteCredito; // Si viene vacío, usa S/ 50.00 por defecto
    private Integer plazoDias;        // Si viene vacío, usa 15 días por defecto
    private BigDecimal saldoInicial;  // Opcional (ej. si ya tenía una deuda previa anotada en cuaderno)
    private Integer usuarioId;
}