package com.libreriabg.backend.dto;

import com.libreriabg.backend.model.PagoYFiado;
import com.libreriabg.backend.model.Venta;
import com.libreriabg.backend.model.VentaVersion;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class VentaDetalleResponse {
    private Venta venta;
    private VentaVersion versionVigente;
    private PagoYFiado pagoYFiado;
    private String nombreCliente;
    private String nombreCreador;
    private List<ItemDetalle> items;

    @Data
    @Builder
    public static class ItemDetalle {
        private Integer itemId;
        private Integer productoId;
        private String sku;
        private String nombreProducto;
        private Integer cantidad;
        private BigDecimal precioAplicado;
        private BigDecimal subtotal;
    }
}