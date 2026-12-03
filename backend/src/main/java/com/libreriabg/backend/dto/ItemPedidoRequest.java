package com.libreriabg.backend.dto;

import lombok.Data;

@Data
public class ItemPedidoRequest {
    private Integer productoId;
    private Integer cantidad;
}