package com.libreriabg.backend.service;

import com.libreriabg.backend.dto.CrearClienteFiadoRequest;
import com.libreriabg.backend.dto.MovimientoFiadoRequest;
import com.libreriabg.backend.model.AuditoriaEvento;
import com.libreriabg.backend.model.ClienteFiado;
import com.libreriabg.backend.repository.AuditoriaRepository;
import com.libreriabg.backend.repository.ClienteFiadoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class FiadoService {

    private final ClienteFiadoRepository clienteFiadoRepository;
    private final AuditoriaRepository auditoriaRepository;

    @Transactional
    public ClienteFiado crearCliente(CrearClienteFiadoRequest req) {
        if (req.getNombreCompleto() == null || req.getNombreCompleto().trim().isEmpty()) {
            throw new IllegalArgumentException("El nombre del cliente es obligatorio.");
        }
        if (req.getTelefonoWhatsapp() == null || req.getTelefonoWhatsapp().trim().isEmpty()) {
            throw new IllegalArgumentException("El teléfono o WhatsApp del cliente es obligatorio.");
        }

        BigDecimal limite = (req.getLimiteCredito() != null && req.getLimiteCredito().compareTo(BigDecimal.ZERO) > 0)
                ? req.getLimiteCredito()
                : new BigDecimal("50.00");

        int plazo = (req.getPlazoDias() != null && req.getPlazoDias() > 0)
                ? req.getPlazoDias()
                : 15;

        BigDecimal saldoInicial = (req.getSaldoInicial() != null && req.getSaldoInicial().compareTo(BigDecimal.ZERO) > 0)
                ? req.getSaldoInicial()
                : BigDecimal.ZERO;

        ClienteFiado cliente = new ClienteFiado();
        cliente.setNombreCompleto(req.getNombreCompleto().trim());
        cliente.setTelefonoWhatsapp(req.getTelefonoWhatsapp().trim());
        cliente.setLimiteCredito(limite);
        cliente.setPlazoDias(plazo);
        cliente.setSaldoActual(saldoInicial);
        cliente.setFechaDeudaMasAntigua(saldoInicial.compareTo(BigDecimal.ZERO) > 0 ? LocalDate.now() : null);
        cliente.setActivo(true);
        cliente = clienteFiadoRepository.save(cliente);

        registrarAuditoria("NUEVO_CLIENTE_FIADO", req.getUsuarioId(),
                "Cliente fiado registrado: " + cliente.getNombreCompleto() + " (Límite S/ " + limite + ")");

        return cliente;
    }

    @Transactional
    public ClienteFiado registrarMovimientoSaldo(Integer clienteId, MovimientoFiadoRequest req) {
        if (req.getMonto() == null || req.getMonto().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("El monto debe ser mayor a S/ 0.00.");
        }
        String tipo = req.getTipoMovimiento() != null ? req.getTipoMovimiento().trim().toUpperCase() : "";
        if (!"ABONO".equals(tipo) && !"AUMENTO".equals(tipo)) {
            throw new IllegalArgumentException("Tipo de movimiento inválido. Use ABONO o AUMENTO.");
        }

        ClienteFiado cliente = clienteFiadoRepository.findById(clienteId)
                .orElseThrow(() -> new IllegalArgumentException("Cliente no encontrado."));

        BigDecimal saldoAnterior = cliente.getSaldoActual();
        BigDecimal saldoNuevo;

        if ("ABONO".equals(tipo)) {
            if (req.getMonto().compareTo(saldoAnterior) > 0) {
                throw new IllegalArgumentException("El abono (S/ " + req.getMonto()
                        + ") supera la deuda actual (S/ " + saldoAnterior + ").");
            }
            saldoNuevo = saldoAnterior.subtract(req.getMonto());
            if (saldoNuevo.compareTo(BigDecimal.ZERO) == 0) {
                cliente.setFechaDeudaMasAntigua(null);
            }
        } else {
            saldoNuevo = saldoAnterior.add(req.getMonto());
            if (cliente.getFechaDeudaMasAntigua() == null) {
                cliente.setFechaDeudaMasAntigua(LocalDate.now());
            }
        }

        cliente.setSaldoActual(saldoNuevo);
        cliente = clienteFiadoRepository.save(cliente);

        String etiqueta = "ABONO".equals(tipo) ? "Abono recibido de " : "Aumento de deuda a ";
        String nota = (req.getNota() != null && !req.getNota().trim().isEmpty())
                ? " · Nota: " + req.getNota().trim() : "";

        registrarAuditoria("ABONO".equals(tipo) ? "ABONO_FIADO" : "AUMENTO_DEUDA_FIADO", req.getUsuarioId(),
                etiqueta + cliente.getNombreCompleto() + ": S/ " + req.getMonto()
                        + " (Saldo: S/ " + saldoAnterior + " -> S/ " + saldoNuevo + ")" + nota);

        return cliente;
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