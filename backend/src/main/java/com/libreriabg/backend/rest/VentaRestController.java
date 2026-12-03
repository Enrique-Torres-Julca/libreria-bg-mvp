package com.libreriabg.backend.rest;

import com.libreriabg.backend.dto.AccionVentaRequest;
import com.libreriabg.backend.dto.CrearVentaRequest;
import com.libreriabg.backend.dto.VentaDetalleResponse;
import com.libreriabg.backend.service.VentaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ventas")
@RequiredArgsConstructor
public class VentaRestController {

    private final VentaService ventaService;

    @GetMapping
    public List<VentaDetalleResponse> listarVentas() {
        return ventaService.listarVentasConDetalle();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VentaDetalleResponse crearVenta(@RequestBody CrearVentaRequest request) {
        return ventaService.registrarNuevaVenta(request);
    }

    @PostMapping("/{id}/versiones")
    @ResponseStatus(HttpStatus.CREATED)
    public VentaDetalleResponse crearNuevaVersion(@PathVariable Integer id, @RequestBody CrearVentaRequest request) {
        return ventaService.crearNuevaVersion(id, request);
    }

    @PatchMapping("/{id}/verificar-pago")
    public VentaDetalleResponse verificarPago(@PathVariable Integer id, @RequestBody AccionVentaRequest request) {
        return ventaService.verificarPagoYapePlin(id, request);
    }

    @PatchMapping("/{id}/autorizar-fiado")
    public VentaDetalleResponse autorizarFiado(@PathVariable Integer id, @RequestBody AccionVentaRequest request) {
        return ventaService.autorizarExcepcionFiado(id, request);
    }

    @PatchMapping("/{id}/estado")
    public VentaDetalleResponse actualizarEstado(@PathVariable Integer id, @RequestBody AccionVentaRequest request) {
        return ventaService.actualizarEstadoVenta(id, request);
    }
}