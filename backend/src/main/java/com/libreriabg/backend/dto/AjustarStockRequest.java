package com.libreriabg.backend.dto;

import lombok.Data;

@Data
public class AjustarStockRequest {
    private Integer cantidadDelta; // Ej. +1, +5, +10 o -2 para corrección
    private String motivo;
    private Integer usuarioId;
}