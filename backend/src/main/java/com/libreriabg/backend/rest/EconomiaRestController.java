package com.libreriabg.backend.rest;

import com.libreriabg.backend.dto.EconomiaResumenResponse;
import com.libreriabg.backend.service.EconomiaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/economia")
@RequiredArgsConstructor
public class EconomiaRestController {

    private final EconomiaService economiaService;

    @GetMapping("/resumen")
    public EconomiaResumenResponse obtenerResumen() {
        return economiaService.obtenerResumenEconomico();
    }
}