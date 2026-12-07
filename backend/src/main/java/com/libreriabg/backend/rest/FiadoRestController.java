package com.libreriabg.backend.rest;

import com.libreriabg.backend.dto.CrearClienteFiadoRequest;
import com.libreriabg.backend.dto.MovimientoFiadoRequest;
import com.libreriabg.backend.model.ClienteFiado;
import com.libreriabg.backend.service.FiadoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/fiados")
@RequiredArgsConstructor
public class FiadoRestController {

    private final FiadoService fiadoService;

    @PostMapping("/clientes")
    @ResponseStatus(HttpStatus.CREATED)
    public ClienteFiado crearCliente(@RequestBody CrearClienteFiadoRequest request) {
        return fiadoService.crearCliente(request);
    }

    @PatchMapping("/clientes/{id}/saldo")
    public ClienteFiado registrarMovimientoSaldo(
            @PathVariable Integer id,
            @RequestBody MovimientoFiadoRequest request) {
        return fiadoService.registrarMovimientoSaldo(id, request);
    }
}