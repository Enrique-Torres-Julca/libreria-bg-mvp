package com.libreriabg.backend.service;

import com.libreriabg.backend.dto.EconomiaResumenResponse;
import com.libreriabg.backend.model.*;
import com.libreriabg.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EconomiaService {

    private final VentaRepository ventaRepository;
    private final VentaVersionRepository versionRepository;
    private final VentaItemRepository itemRepository;
    private final ProductoRepository productoRepository;
    private final ClienteFiadoRepository clienteFiadoRepository;

    public EconomiaResumenResponse obtenerResumenEconomico() {
        ZoneId zonaLima = ZoneId.of("America/Lima");
        LocalDate hoy = LocalDate.now(zonaLima);
        LocalDate inicioSemana = hoy.minusDays(6);

        Map<Integer, ProductoCatalogo> productosMap = productoRepository.findAll().stream()
                .collect(Collectors.toMap(p -> p.getProductoId(), p -> p));

        BigDecimal ingHoy = BigDecimal.ZERO, cosHoy = BigDecimal.ZERO;
        int cntHoy = 0;

        BigDecimal ingSem = BigDecimal.ZERO, cosSem = BigDecimal.ZERO;
        int cntSem = 0;

        BigDecimal ingGen = BigDecimal.ZERO, cosGen = BigDecimal.ZERO;
        int cntGen = 0;

        BigDecimal totEfectivo = BigDecimal.ZERO;
        BigDecimal totYapePlin = BigDecimal.ZERO;
        BigDecimal totFiado = BigDecimal.ZERO;

        // Inicializar los últimos 7 días para la gráfica semanal
        Map<LocalDate, BigDecimal> ingPorDia = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> ganPorDia = new LinkedHashMap<>();
        Map<LocalDate, Integer> cntPorDia = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = hoy.minusDays(i);
            ingPorDia.put(d, BigDecimal.ZERO);
            ganPorDia.put(d, BigDecimal.ZERO);
            cntPorDia.put(d, 0);
        }

        for (Venta venta : ventaRepository.findAll()) {
            if (!"ENTREGADA".equals(venta.getEstadoGeneral())) {
                continue;
            }
            VentaVersion version = versionRepository
                    .findFirstByVentaIdAndEstadoVigencia(venta.getVentaId(), "VIGENTE")
                    .orElse(null);
            if (version == null) {
                continue;
            }

            BigDecimal ingresoVenta = BigDecimal.ZERO;
            BigDecimal costoVenta = BigDecimal.ZERO;

            for (VentaItem item : itemRepository.findByVersionId(version.getVersionId())) {
                ProductoCatalogo prod = productosMap.get(item.getProductoId());
                BigDecimal costoUnit = (prod != null && prod.getCostoUnitario() != null)
                        ? prod.getCostoUnitario() : BigDecimal.ZERO;

                ingresoVenta = ingresoVenta.add(item.getSubtotal());
                costoVenta = costoVenta.add(costoUnit.multiply(BigDecimal.valueOf(item.getCantidad())));
            }

            BigDecimal gananciaVenta = ingresoVenta.subtract(costoVenta);
            LocalDate fechaVenta = venta.getFechaCreacion() != null
                    ? venta.getFechaCreacion().toLocalDate()
                    : hoy;

            // General
            ingGen = ingGen.add(ingresoVenta);
            cosGen = cosGen.add(costoVenta);
            cntGen++;

            // Desglose por medio de pago
            String medio = version.getMedioPago();
            if ("EFECTIVO".equals(medio)) {
                totEfectivo = totEfectivo.add(ingresoVenta);
            } else if ("YAPE_PLIN".equals(medio)) {
                totYapePlin = totYapePlin.add(ingresoVenta);
            } else if ("FIADO".equals(medio)) {
                totFiado = totFiado.add(ingresoVenta);
            }

            // Hoy
            if (fechaVenta.equals(hoy)) {
                ingHoy = ingHoy.add(ingresoVenta);
                cosHoy = cosHoy.add(costoVenta);
                cntHoy++;
            }

            // Últimos 7 días (Semana)
            if (!fechaVenta.isBefore(inicioSemana) && !fechaVenta.isAfter(hoy)) {
                ingSem = ingSem.add(ingresoVenta);
                cosSem = cosSem.add(costoVenta);
                cntSem++;

                if (ingPorDia.containsKey(fechaVenta)) {
                    ingPorDia.put(fechaVenta, ingPorDia.get(fechaVenta).add(ingresoVenta));
                    ganPorDia.put(fechaVenta, ganPorDia.get(fechaVenta).add(gananciaVenta));
                    cntPorDia.put(fechaVenta, cntPorDia.get(fechaVenta) + 1);
                }
            }
        }

        List<EconomiaResumenResponse.DiaEconomia> listaDias = new ArrayList<>();
        for (LocalDate d : ingPorDia.keySet()) {
            listaDias.add(EconomiaResumenResponse.DiaEconomia.builder()
                    .fecha(d.toString())
                    .etiquetaDia(d.equals(hoy) ? "Hoy" : nombreDiaCorto(d.getDayOfWeek()))
                    .ingresos(ingPorDia.get(d))
                    .ganancia(ganPorDia.get(d))
                    .ventas(cntPorDia.get(d))
                    .build());
        }

        BigDecimal deudaTotalFiados = BigDecimal.ZERO;
        for (ClienteFiado c : clienteFiadoRepository.findByActivoTrueOrderBySaldoActualDesc()) {
        if (c.getSaldoActual() != null) {
            deudaTotalFiados = deudaTotalFiados.add(c.getSaldoActual());
    }
}

        return EconomiaResumenResponse.builder()
                .hoy(EconomiaResumenResponse.MetricaPeriodo.builder()
                        .ingresos(ingHoy)
                        .costos(cosHoy)
                        .ganancia(ingHoy.subtract(cosHoy))
                        .cantidadVentas(cntHoy)
                        .build())
                .semana(EconomiaResumenResponse.MetricaPeriodo.builder()
                        .ingresos(ingSem)
                        .costos(cosSem)
                        .ganancia(ingSem.subtract(cosSem))
                        .cantidadVentas(cntSem)
                        .build())
                .general(EconomiaResumenResponse.MetricaPeriodo.builder()
                        .ingresos(ingGen)
                        .costos(cosGen)
                        .ganancia(ingGen.subtract(cosGen))
                        .cantidadVentas(cntGen)
                        .build())
                .pendientePorCobrarFiados(deudaTotalFiados)
                .porMedioPago(EconomiaResumenResponse.DesgloseMedioPago.builder()
                        .efectivo(totEfectivo)
                        .yapePlin(totYapePlin)
                        .fiado(totFiado)
                        .build())
                .diasSemana(listaDias)
                .build();
    }

    private String nombreDiaCorto(DayOfWeek day) {
        return switch (day) {
            case MONDAY -> "Lun";
            case TUESDAY -> "Mar";
            case WEDNESDAY -> "Mié";
            case THURSDAY -> "Jue";
            case FRIDAY -> "Vie";
            case SATURDAY -> "Sáb";
            case SUNDAY -> "Dom";
        };
    }
}