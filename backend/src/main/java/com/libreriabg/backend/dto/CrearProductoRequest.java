package com.libreriabg.backend.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class CrearProductoRequest {
    private String sku;                // Opcional: si viene vacío se genera automático (ej. LIB-009)
    private String nombre;
    private String categoria;
    private BigDecimal precioUnitario;
    private BigDecimal costoUnitario;
    private Integer stockReferencial;
    private Integer usuarioId;
}