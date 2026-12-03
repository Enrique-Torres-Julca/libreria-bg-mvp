package com.libreriabg.backend.rest;

import com.libreriabg.backend.service.CatalogoService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/catalogo")
@RequiredArgsConstructor
public class CatalogoRestController {

    private final CatalogoService catalogoService;

    @GetMapping("/inicial")
    public Map<String, Object> obtenerContextoInicial() {
        return catalogoService.obtenerContextoInicial();
    }
}