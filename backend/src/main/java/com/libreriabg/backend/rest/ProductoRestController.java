package com.libreriabg.backend.rest;

import com.libreriabg.backend.dto.AjustarStockRequest;
import com.libreriabg.backend.dto.CrearProductoRequest;
import com.libreriabg.backend.model.ProductoCatalogo;
import com.libreriabg.backend.service.ProductoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/productos")
@RequiredArgsConstructor
public class ProductoRestController {

    private final ProductoService productoService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoCatalogo crearProducto(@RequestBody CrearProductoRequest request) {
        return productoService.crearProducto(request);
    }

    @PatchMapping("/{id}/stock")
    public ProductoCatalogo ajustarStock(@PathVariable Integer id, @RequestBody AjustarStockRequest request) {
        return productoService.ajustarStock(id, request);
    }
}