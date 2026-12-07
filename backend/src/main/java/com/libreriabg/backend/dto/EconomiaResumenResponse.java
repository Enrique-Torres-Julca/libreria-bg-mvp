package com.libreriabg.backend.dto;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class EconomiaResumenResponse {
    private MetricaPeriodo hoy;
    private MetricaPeriodo semana;
    private MetricaPeriodo general;
    private BigDecimal pendientePorCobrarFiados;
    private DesgloseMedioPago porMedioPago;
    private List<DiaEconomia> diasSemana;

    @Data
    @Builder
    public static class MetricaPeriodo {
        private BigDecimal ingresos;
        private BigDecimal costos;
        private BigDecimal ganancia;
        private int cantidadVentas;
    }

    @Data
    @Builder
    public static class DesgloseMedioPago {
        private BigDecimal efectivo;
        private BigDecimal yapePlin;
        private BigDecimal fiado;
    }

    @Data
    @Builder
    public static class DiaEconomia {
        private String fecha;
        private String etiquetaDia;
        private BigDecimal ingresos;
        private BigDecimal ganancia;
        private int ventas;
    }
}