package com.libreriabg.backend.service;

import com.libreriabg.backend.dto.AccionVentaRequest;
import com.libreriabg.backend.dto.CrearVentaRequest;
import com.libreriabg.backend.dto.ItemPedidoRequest;
import com.libreriabg.backend.dto.VentaDetalleResponse;
import com.libreriabg.backend.model.*;
import com.libreriabg.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VentaService {

    private final VentaRepository ventaRepository;
    private final VentaVersionRepository versionRepository;
    private final VentaItemRepository itemRepository;
    private final PagoYFiadoRepository pagoYFiadoRepository;
    private final ProductoRepository productoRepository;
    private final ClienteFiadoRepository clienteFiadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final AuditoriaRepository auditoriaRepository;

    public List<VentaDetalleResponse> listarVentasConDetalle() {
    Map<Integer, ProductoCatalogo> productosMap = productoRepository.findAll().stream()
        .collect(Collectors.toMap(p -> p.getProductoId(), p -> p));
    Map<Integer, String> clientesMap = clienteFiadoRepository.findAll().stream()
        .collect(Collectors.toMap(c -> c.getClienteId(), c -> c.getNombreCompleto()));
    Map<Integer, String> usuariosMap = usuarioRepository.findAll().stream()
        .collect(Collectors.toMap(u -> u.getUsuarioId(), u -> u.getNombreCompleto()));

        List<VentaDetalleResponse> resultado = new ArrayList<>();
        for (Venta venta : ventaRepository.findAllByOrderByVentaIdDesc()) {
            VentaVersion version = versionRepository
                    .findFirstByVentaIdAndEstadoVigencia(venta.getVentaId(), "VIGENTE")
                    .orElse(null);

            PagoYFiado pago = (version != null)
                    ? pagoYFiadoRepository.findFirstByVersionIdAndEstadoVigencia(version.getVersionId(), "VIGENTE").orElse(null)
                    : null;

            List<VentaDetalleResponse.ItemDetalle> itemsDetalle = new ArrayList<>();
            if (version != null) {
                for (VentaItem item : itemRepository.findByVersionId(version.getVersionId())) {
                    ProductoCatalogo prod = productosMap.get(item.getProductoId());
                    itemsDetalle.add(VentaDetalleResponse.ItemDetalle.builder()
                            .itemId(item.getItemId())
                            .productoId(item.getProductoId())
                            .sku(prod != null ? prod.getSku() : "N/A")
                            .nombreProducto(prod != null ? prod.getNombre() : "Producto #" + item.getProductoId())
                            .cantidad(item.getCantidad())
                            .precioAplicado(item.getPrecioAplicado())
                            .subtotal(item.getSubtotal())
                            .build());
                }
            }

            resultado.add(VentaDetalleResponse.builder()
                    .venta(venta)
                    .versionVigente(version)
                    .pagoYFiado(pago)
                    .nombreCliente(venta.getClienteId() != null ? clientesMap.get(venta.getClienteId()) : "Cliente Mostrador")
                    .nombreCreador(usuariosMap.getOrDefault(venta.getCreadoPorId(), "Usuario"))
                    .items(itemsDetalle)
                    .build());
        }
        return resultado;
    }

    @Transactional
    public VentaDetalleResponse registrarNuevaVenta(CrearVentaRequest req) {
        validarItemsYUsuario(req);

        int siguienteNumero = ventaRepository.findAllByOrderByVentaIdDesc().stream()
                .findFirst()
                .map(v -> v.getVentaId() + 1)
                .orElse(1);

        Venta venta = new Venta();
        venta.setCodigoVenta(String.format("VTA-%04d", siguienteNumero));
        venta.setCanal(req.getCanal() != null ? req.getCanal() : "MOSTRADOR");
        venta.setEstadoGeneral("EN_PROCESO");
        venta.setVersionVigenteNum(1);
        venta.setClienteId(req.getClienteId());
        venta.setNotaCliente(limpiarTexto(req.getNotaCliente()));
        venta.setCreadoPorId(req.getUsuarioId());
        venta.setFechaCreacion(LocalDateTime.now());
        venta = ventaRepository.save(venta);

        procesarVersionYPago(venta, 1, req, "Registro inicial de pedido");

        registrarAuditoria("VENTA_REGISTRADA", venta.getVentaId(), req.getUsuarioId(), "EXITO",
                "Se registró " + venta.getCodigoVenta() + " (" + venta.getCanal() + ") en estado " + venta.getEstadoGeneral());

        return obtenerDetallePorId(venta.getVentaId());
    }

    @Transactional
    public VentaDetalleResponse crearNuevaVersion(Integer ventaId, CrearVentaRequest req) {
        validarItemsYUsuario(req);
        if (limpiarTexto(req.getMotivoCambio()) == null) {
            throw new IllegalArgumentException("Debe indicar el motivo del cambio para versionar el pedido.");
        }

        Venta venta = ventaRepository.findById(ventaId)
                .orElseThrow(() -> new IllegalArgumentException("Venta no encontrada."));

        if ("ENTREGADA".equals(venta.getEstadoGeneral()) || "NO_CONCRETADA".equals(venta.getEstadoGeneral())) {
            throw new IllegalStateException("No se puede versionar una venta ya cerrada (" + venta.getEstadoGeneral() + ").");
        }

        // Invalidar versión vigente anterior (inmutabilidad histórica)
        VentaVersion versionAnterior = versionRepository
                .findFirstByVentaIdAndEstadoVigencia(ventaId, "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("No existe versión vigente para esta venta."));

        versionAnterior.setEstadoVigencia("SIN_VIGENCIA");
        versionRepository.save(versionAnterior);

        // Invalidar operación de pago/fiado anterior y revertir saldo si había fiado autorizado
        pagoYFiadoRepository.findFirstByVersionIdAndEstadoVigencia(versionAnterior.getVersionId(), "VIGENTE")
                .ifPresent(pagoAnterior -> {
                    if ("FIADO".equals(pagoAnterior.getTipo()) && "AUTORIZADO".equals(pagoAnterior.getEstado()) && venta.getClienteId() != null) {
                        clienteFiadoRepository.findById(venta.getClienteId()).ifPresent(cliente -> {
                            BigDecimal ajustado = cliente.getSaldoActual().subtract(versionAnterior.getMontoTotal()).max(BigDecimal.ZERO);
                            cliente.setSaldoActual(ajustado);
                            clienteFiadoRepository.save(cliente);
                        });
                    }
                    pagoAnterior.setEstadoVigencia("SIN_VIGENCIA");
                    pagoYFiadoRepository.save(pagoAnterior);
                });

        int nuevaVersionNum = venta.getVersionVigenteNum() + 1;
        venta.setVersionVigenteNum(nuevaVersionNum);
        if (req.getClienteId() != null) {
            venta.setClienteId(req.getClienteId());
        }
        ventaRepository.save(venta);

        procesarVersionYPago(venta, nuevaVersionNum, req, limpiarTexto(req.getMotivoCambio()));

        registrarAuditoria("NUEVA_VERSION_VENTA", venta.getVentaId(), req.getUsuarioId(), "EXITO",
                venta.getCodigoVenta() + " pasó a v" + nuevaVersionNum + ". Motivo: " + req.getMotivoCambio());

        return obtenerDetallePorId(venta.getVentaId());
    }

    @Transactional
    public VentaDetalleResponse verificarPagoYapePlin(Integer ventaId, AccionVentaRequest req) {
        Venta venta = ventaRepository.findById(ventaId)
                .orElseThrow(() -> new IllegalArgumentException("Venta no encontrada."));
        VentaVersion version = versionRepository.findFirstByVentaIdAndEstadoVigencia(ventaId, "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("Versión vigente no encontrada."));
        PagoYFiado pago = pagoYFiadoRepository.findFirstByVersionIdAndEstadoVigencia(version.getVersionId(), "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("No existe registro de pago Yape/Plin vigente."));

        String billetera = limpiarTexto(req.getBilletera()) != null ? req.getBilletera().toUpperCase() : pago.getBilletera();
        String codigoOp = limpiarTexto(req.getCodigoOperacion()) != null ? req.getCodigoOperacion() : pago.getCodigoOperacion();
        String hora = limpiarTexto(req.getHoraAbono()) != null ? req.getHoraAbono() : pago.getHoraAbono();

        if (billetera == null || codigoOp == null) {
            throw new IllegalArgumentException("RSoI-F-02: Debe ingresar billetera (YAPE/PLIN) y código de operación para verificar.");
        }

        pago.setBilletera(billetera);
        pago.setCodigoOperacion(codigoOp);
        pago.setHoraAbono(hora);
        pago.setEstado("VERIFICADO");
        pago.setAutorizadoPorId(req.getUsuarioId());
        pago.setFechaAutorizacion(LocalDateTime.now());
        pagoYFiadoRepository.save(pago);

        venta.setEstadoGeneral(Boolean.TRUE.equals(version.getStockVerificado()) ? "ENTREGABLE" : "EN_PROCESO");
        ventaRepository.save(venta);

        registrarAuditoria("PAGO_YAPE_PLIN_VERIFICADO", ventaId, req.getUsuarioId(), "EXITO",
                "Abono " + billetera + " op. " + codigoOp + " verificado para " + venta.getCodigoVenta());

        return obtenerDetallePorId(ventaId);
    }

    @Transactional
    public VentaDetalleResponse autorizarExcepcionFiado(Integer ventaId, AccionVentaRequest req) {
        Optional<Usuario> duenaOpt = usuarioRepository
                .findFirstByRolAndPinAutorizacionAndActivoTrue("DUENA", limpiarTexto(req.getPinAutorizacion()));

        if (duenaOpt.isEmpty()) {
            registrarAuditoria("INTENTO_AUTORIZACION_FALLIDO", ventaId,
                    req.getUsuarioId() != null ? req.getUsuarioId() : 2, "RECHAZADO",
                    "PIN de autorización de Dueña inválido al intentar aprobar fiado.");
            throw new IllegalArgumentException("PIN de autorización incorrecto. Solo la Dueña puede autorizar excepciones de fiado (RSoI-C-01).");
        }

        Usuario duena = duenaOpt.get();
        Venta venta = ventaRepository.findById(ventaId)
                .orElseThrow(() -> new IllegalArgumentException("Venta no encontrada."));
        VentaVersion version = versionRepository.findFirstByVentaIdAndEstadoVigencia(ventaId, "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("Versión vigente no encontrada."));
        PagoYFiado pago = pagoYFiadoRepository.findFirstByVersionIdAndEstadoVigencia(version.getVersionId(), "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("Operación de fiado no encontrada."));

        if (!"AUTORIZADO".equals(pago.getEstado())) {
            pago.setEstado("AUTORIZADO");
            pago.setAutorizadoPorId(duena.getUsuarioId());
            pago.setFechaAutorizacion(LocalDateTime.now());
            pagoYFiadoRepository.save(pago);

            if (venta.getClienteId() != null) {
                clienteFiadoRepository.findById(venta.getClienteId()).ifPresent(cliente -> {
                    cliente.setSaldoActual(cliente.getSaldoActual().add(version.getMontoTotal()));
                    if (cliente.getFechaDeudaMasAntigua() == null) {
                        cliente.setFechaDeudaMasAntigua(LocalDate.now());
                    }
                    clienteFiadoRepository.save(cliente);
                });
            }
        }

        venta.setEstadoGeneral(Boolean.TRUE.equals(version.getStockVerificado()) ? "ENTREGABLE" : "EN_PROCESO");
        ventaRepository.save(venta);

        registrarAuditoria("EXCEPCION_FIADO_AUTORIZADA", ventaId, duena.getUsuarioId(), "EXITO",
                "Dueña " + duena.getNombreCompleto() + " autorizó fiado de S/ " + version.getMontoTotal() + " en " + venta.getCodigoVenta());

        return obtenerDetallePorId(ventaId);
    }

    @Transactional
    public VentaDetalleResponse actualizarEstadoVenta(Integer ventaId, AccionVentaRequest req) {
        Venta venta = ventaRepository.findById(ventaId)
                .orElseThrow(() -> new IllegalArgumentException("Venta no encontrada."));
        VentaVersion version = versionRepository.findFirstByVentaIdAndEstadoVigencia(ventaId, "VIGENTE")
                .orElseThrow(() -> new IllegalStateException("Versión vigente no encontrada."));

        if (Boolean.TRUE.equals(req.getStockVerificado())) {
            version.setStockVerificado(true);
            versionRepository.save(version);
        }

        String estadoAnterior = venta.getEstadoGeneral();
        String nuevoEstado = limpiarTexto(req.getNuevoEstado());
        boolean stockDescontado = false;

        if (nuevoEstado != null) {
            if ("NO_CONCRETADA".equals(nuevoEstado)) {
                String motivo = limpiarTexto(req.getMotivoSinVenta());
                if (motivo == null) {
                    throw new IllegalArgumentException("Debe seleccionar un motivo para marcar la venta como NO_CONCRETADA.");
                }
                venta.setMotivoSinVenta(motivo);
                pagoYFiadoRepository.findFirstByVersionIdAndEstadoVigencia(version.getVersionId(), "VIGENTE")
                        .ifPresent(pago -> {
                            if ("FIADO".equals(pago.getTipo()) && "AUTORIZADO".equals(pago.getEstado()) && venta.getClienteId() != null) {
                                clienteFiadoRepository.findById(venta.getClienteId()).ifPresent(cliente -> {
                                    cliente.setSaldoActual(cliente.getSaldoActual().subtract(version.getMontoTotal()).max(BigDecimal.ZERO));
                                    clienteFiadoRepository.save(cliente);
                                });
                            }
                            pago.setEstado("RECHAZADO");
                            pagoYFiadoRepository.save(pago);
                        });
            } else if ("ENTREGADA".equals(nuevoEstado) && !"ENTREGADA".equals(estadoAnterior)) {
                // Descuento automático de stock al concretar la entrega
                for (VentaItem item : itemRepository.findByVersionId(version.getVersionId())) {
                    ProductoCatalogo prod = productoRepository.findById(item.getProductoId())
                            .orElseThrow(() -> new IllegalStateException("Producto no encontrado ID: " + item.getProductoId()));
                    if (prod.getStockReferencial() < item.getCantidad()) {
                        throw new IllegalStateException("Stock insuficiente para entregar " + prod.getNombre()
                                + " (disponible: " + prod.getStockReferencial() + ", pedido: " + item.getCantidad() + ").");
                    }
                    prod.setStockReferencial(prod.getStockReferencial() - item.getCantidad());
                    productoRepository.save(prod);
                }
                stockDescontado = true;
            }
            venta.setEstadoGeneral(nuevoEstado);
        } else if (Boolean.TRUE.equals(version.getStockVerificado()) && "EN_PROCESO".equals(venta.getEstadoGeneral())) {
            venta.setEstadoGeneral("ENTREGABLE");
        }

        ventaRepository.save(venta);

        String extraDetalle = stockDescontado
                ? " (Stock descontado automáticamente)"
                : (Boolean.TRUE.equals(version.getStockVerificado()) ? " (Stock físico verificado)" : "");

        registrarAuditoria("CAMBIO_ESTADO_VENTA", ventaId,
                req.getUsuarioId() != null ? req.getUsuarioId() : 1, "EXITO",
                venta.getCodigoVenta() + " actualizada a estado " + venta.getEstadoGeneral() + extraDetalle);

        return obtenerDetallePorId(ventaId);
    }

    // --- Métodos internos de apoyo ---

    private void procesarVersionYPago(Venta venta, int numeroVersion, CrearVentaRequest req, String motivoCambio) {
        BigDecimal total = BigDecimal.ZERO;
        List<VentaItem> itemsParaGuardar = new ArrayList<>();

        for (ItemPedidoRequest itemReq : req.getItems()) {
            ProductoCatalogo prod = productoRepository.findById(itemReq.getProductoId())
                    .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado ID: " + itemReq.getProductoId()));
            if (itemReq.getCantidad() == null || itemReq.getCantidad() <= 0) {
                throw new IllegalArgumentException("La cantidad debe ser mayor a cero.");
            }
            BigDecimal subtotal = prod.getPrecioUnitario().multiply(BigDecimal.valueOf(itemReq.getCantidad()));
            total = total.add(subtotal);

            VentaItem vi = new VentaItem();
            vi.setProductoId(prod.getProductoId());
            vi.setCantidad(itemReq.getCantidad());
            vi.setPrecioAplicado(prod.getPrecioUnitario());
            vi.setSubtotal(subtotal);
            itemsParaGuardar.add(vi);
        }

        boolean stockOk = Boolean.TRUE.equals(req.getStockVerificado());
        String medio = req.getMedioPago().toUpperCase();

        VentaVersion version = new VentaVersion();
        version.setVentaId(venta.getVentaId());
        version.setNumeroVersion(numeroVersion);
        version.setMontoTotal(total);
        version.setMedioPago(medio);
        version.setStockVerificado(stockOk);
        version.setEstadoVigencia("VIGENTE");
        version.setMotivoCambio(motivoCambio);
        version.setCreadoPorId(req.getUsuarioId());
        version.setFechaHora(LocalDateTime.now());
        version = versionRepository.save(version);

        for (VentaItem vi : itemsParaGuardar) {
            vi.setVersionId(version.getVersionId());
            itemRepository.save(vi);
        }

        if ("EFECTIVO".equals(medio)) {
            venta.setEstadoGeneral(stockOk ? "ENTREGABLE" : "EN_PROCESO");
        } else if ("YAPE_PLIN".equals(medio)) {
            String billetera = limpiarTexto(req.getBilletera());
            String codOp = limpiarTexto(req.getCodigoOperacion());
            String hora = limpiarTexto(req.getHoraAbono());
            boolean tieneEvidenciaCompleta = (billetera != null && codOp != null);

            PagoYFiado pago = new PagoYFiado();
            pago.setVersionId(version.getVersionId());
            pago.setTipo("YAPE_PLIN");
            pago.setEstado(tieneEvidenciaCompleta ? "VERIFICADO" : "PENDIENTE");
            pago.setBilletera(billetera != null ? billetera.toUpperCase() : null);
            pago.setCodigoOperacion(codOp);
            pago.setHoraAbono(hora);
            pago.setSuperoLimite(false);
            pago.setSuperoPlazo(false);
            pago.setEstadoVigencia("VIGENTE");
            if (tieneEvidenciaCompleta) {
                pago.setAutorizadoPorId(req.getUsuarioId());
                pago.setFechaAutorizacion(LocalDateTime.now());
            }
            pagoYFiadoRepository.save(pago);

            if (!tieneEvidenciaCompleta) {
                venta.setEstadoGeneral("INCOMPLETO");
            } else {
                venta.setEstadoGeneral(stockOk ? "ENTREGABLE" : "EN_PROCESO");
            }
        } else if ("FIADO".equals(medio)) {
            if (venta.getClienteId() == null) {
                throw new IllegalArgumentException("Para venta al FIADO debe seleccionar un cliente registrado.");
            }
            ClienteFiado cliente = clienteFiadoRepository.findById(venta.getClienteId())
                    .orElseThrow(() -> new IllegalArgumentException("Cliente de fiado no encontrado."));

            BigDecimal saldoProyectado = cliente.getSaldoActual().add(total);
            boolean superoLimite = saldoProyectado.compareTo(cliente.getLimiteCredito()) > 0;
            boolean superoPlazo = cliente.getFechaDeudaMasAntigua() != null
                    && ChronoUnit.DAYS.between(cliente.getFechaDeudaMasAntigua(), LocalDate.now()) > cliente.getPlazoDias();

            boolean requiereAutorizacion = superoLimite || superoPlazo;
            Optional<Usuario> duenaAutoriza = Optional.empty();
            if (requiereAutorizacion && limpiarTexto(req.getPinAutorizacion()) != null) {
                duenaAutoriza = usuarioRepository.findFirstByRolAndPinAutorizacionAndActivoTrue("DUENA", limpiarTexto(req.getPinAutorizacion()));
            }

            boolean aprobado = !requiereAutorizacion || duenaAutoriza.isPresent();

            PagoYFiado fiado = new PagoYFiado();
            fiado.setVersionId(version.getVersionId());
            fiado.setTipo("FIADO");
            fiado.setEstado(aprobado ? "AUTORIZADO" : "PENDIENTE");
            fiado.setFechaVencimiento(LocalDate.now().plusDays(cliente.getPlazoDias()));
            fiado.setSuperoLimite(superoLimite);
            fiado.setSuperoPlazo(superoPlazo);
            fiado.setEstadoVigencia("VIGENTE");
            if (duenaAutoriza.isPresent()) {
                fiado.setAutorizadoPorId(duenaAutoriza.get().getUsuarioId());
                fiado.setFechaAutorizacion(LocalDateTime.now());
            }
            pagoYFiadoRepository.save(fiado);

            if (aprobado) {
                cliente.setSaldoActual(saldoProyectado);
                if (cliente.getFechaDeudaMasAntigua() == null) {
                    cliente.setFechaDeudaMasAntigua(LocalDate.now());
                }
                clienteFiadoRepository.save(cliente);
                venta.setEstadoGeneral(stockOk ? "ENTREGABLE" : "EN_PROCESO");
            } else {
                // Regla RSoI-C-01: El sistema advierte y bloquea entrega hasta aprobación de la Dueña
                venta.setEstadoGeneral("INCOMPLETO");
            }
        } else {
            throw new IllegalArgumentException("Medio de pago no soportado: " + medio);
        }

        ventaRepository.save(venta);
    }

    private VentaDetalleResponse obtenerDetallePorId(Integer ventaId) {
        return listarVentasConDetalle().stream()
                .filter(v -> v.getVenta().getVentaId().equals(ventaId))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No se pudo reconstruir el detalle de la venta."));
    }

    private void validarItemsYUsuario(CrearVentaRequest req) {
        if (req.getUsuarioId() == null) {
            throw new IllegalArgumentException("Debe indicar el usuario activo en el turno.");
        }
        if (req.getItems() == null || req.getItems().isEmpty()) {
            throw new IllegalArgumentException("El pedido debe contener al menos un producto.");
        }
        if (limpiarTexto(req.getMedioPago()) == null) {
            throw new IllegalArgumentException("Debe seleccionar un medio de pago.");
        }
    }

    private void registrarAuditoria(String tipoEvento, Integer ventaId, Integer usuarioId, String resultado, String detalle) {
        AuditoriaEvento ev = new AuditoriaEvento();
        ev.setTipoEvento(tipoEvento);
        ev.setVentaId(ventaId);
        ev.setUsuarioId(usuarioId);
        ev.setResultado(resultado);
        ev.setDetalle(detalle.length() > 345 ? detalle.substring(0, 345) : detalle);
        ev.setFechaHora(LocalDateTime.now());
        auditoriaRepository.save(ev);
    }

    private String limpiarTexto(String valor) {
        return (valor == null || valor.trim().isEmpty()) ? null : valor.trim();
    }
}