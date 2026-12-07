package com.libreriabg.backend.service;

import com.libreriabg.backend.dto.AjustarStockRequest;
import com.libreriabg.backend.dto.CrearProductoRequest;
import com.libreriabg.backend.model.AuditoriaEvento;
import com.libreriabg.backend.model.ProductoCatalogo;
import com.libreriabg.backend.repository.AuditoriaRepository;
import com.libreriabg.backend.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final AuditoriaRepository auditoriaRepository;

    @Transactional
    public ProductoCatalogo crearProducto(CrearProductoRequest req) {
        if (req.getNombre() == null || req.getNombre().trim().isEmpty()) {
            throw new IllegalArgumentException("El nombre del producto es obligatorio.");
        }
        if (req.getPrecioUnitario() == null || req.getPrecioUnitario().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("El precio de venta debe ser mayor o igual a S/ 0.00.");
        }

        BigDecimal costo = req.getCostoUnitario() != null ? req.getCostoUnitario() : BigDecimal.ZERO;
        if (costo.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("El costo unitario no puede ser negativo.");
        }

        int stockInicial = req.getStockReferencial() != null ? req.getStockReferencial() : 0;
        if (stockInicial < 0) {
            throw new IllegalArgumentException("El stock inicial no puede ser negativo.");
        }

        String sku = (req.getSku() != null && !req.getSku().trim().isEmpty())
                ? req.getSku().trim().toUpperCase()
                : String.format("LIB-%03d", productoRepository.count() + 1);

        if (productoRepository.existsBySkuIgnoreCase(sku)) {
            throw new IllegalArgumentException("Ya existe un producto registrado con el código SKU " + sku + ".");
        }

        ProductoCatalogo prod = new ProductoCatalogo();
        prod.setSku(sku);
        prod.setNombre(req.getNombre().trim());
        prod.setCategoria((req.getCategoria() != null && !req.getCategoria().trim().isEmpty())
                ? req.getCategoria().trim() : "General");
        prod.setPrecioUnitario(req.getPrecioUnitario());
        prod.setCostoUnitario(costo);
        prod.setStockReferencial(stockInicial);
        prod.setActivo(true);
        prod = productoRepository.save(prod);

        registrarAuditoria("NUEVO_PRODUCTO", req.getUsuarioId(),
                "Producto agregado al catálogo: " + prod.getNombre() + " (" + prod.getSku() + ") · Stock inicial: " + stockInicial);

        return prod;
    }

    @Transactional
    public ProductoCatalogo ajustarStock(Integer productoId, AjustarStockRequest req) {
        if (req.getCantidadDelta() == null || req.getCantidadDelta() == 0) {
            throw new IllegalArgumentException("Debe indicar una cantidad distinta de cero para ajustar el stock.");
        }

        ProductoCatalogo prod = productoRepository.findById(productoId)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));

        int stockAnterior = prod.getStockReferencial();
        int stockNuevo = stockAnterior + req.getCantidadDelta();
        if (stockNuevo < 0) {
            throw new IllegalArgumentException("Stock insuficiente. Solo quedan " + stockAnterior + " unidades de " + prod.getNombre() + ".");
        }

        prod.setStockReferencial(stockNuevo);
        prod = productoRepository.save(prod);

        String signo = req.getCantidadDelta() > 0 ? "+" + req.getCantidadDelta() : String.valueOf(req.getCantidadDelta());
        String motivo = (req.getMotivo() != null && !req.getMotivo().trim().isEmpty())
                ? " (" + req.getMotivo().trim() + ")" : "";

        registrarAuditoria("AJUSTE_STOCK", req.getUsuarioId(),
                "Stock " + prod.getSku() + " (" + prod.getNombre() + "): " + signo + " und. (" + stockAnterior + " -> " + stockNuevo + ")" + motivo);

        return prod;
    }

    private void registrarAuditoria(String tipo, Integer usuarioId, String detalle) {
        AuditoriaEvento ev = new AuditoriaEvento();
        ev.setTipoEvento(tipo);
        ev.setVentaId(null);
        ev.setUsuarioId(usuarioId != null ? usuarioId : 1);
        ev.setResultado("EXITO");
        ev.setDetalle(detalle.length() > 345 ? detalle.substring(0, 345) : detalle);
        ev.setFechaHora(LocalDateTime.now());
        auditoriaRepository.save(ev);
    }
}