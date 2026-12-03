package com.libreriabg.backend.dto;

import lombok.Data;
import java.util.List;

@Data
public class CrearVentaRequest {
    private String canal;            // MOSTRADOR | WHATSAPP
    private String medioPago;        // EFECTIVO | YAPE_PLIN | FIADO
    private Boolean stockVerificado; // Verificación física humana (RSoI-C-01)
    private Integer clienteId;       // Obligatorio si medioPago = FIADO
    private String notaCliente;
    private Integer usuarioId;       // Quien registra el pedido

    // Evidencia manual Yape/Plin (RSoI-F-02)
    private String billetera;        // YAPE | PLIN
    private String codigoOperacion;
    private String horaAbono;

    // PIN opcional si la dueña autoriza en el momento
    private String pinAutorizacion;

    // Motivo obligatorio cuando se crea una nueva versión de un pedido existente
    private String motivoCambio;

    private List<ItemPedidoRequest> items;
}