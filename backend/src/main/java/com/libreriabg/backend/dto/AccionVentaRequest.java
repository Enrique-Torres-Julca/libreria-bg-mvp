package com.libreriabg.backend.dto;

import lombok.Data;

@Data
public class AccionVentaRequest {
    private Integer usuarioId;
    private String pinAutorizacion; // Para autorizar excepción de fiado (rol DUENA)
    private String billetera;       // YAPE | PLIN
    private String codigoOperacion;
    private String horaAbono;
    private String nuevoEstado;     // ENTREGABLE | ENTREGADA | NO_CONCRETADA
    private String motivoSinVenta;  // SIN_STOCK_FISICO | CLIENTE_DESISTIO | FIADO_RECHAZADO
    private Boolean stockVerificado;
}