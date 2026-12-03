package com.libreriabg.backend.rest;

import com.libreriabg.backend.repository.ClienteFiadoRepository;
import com.libreriabg.backend.repository.ProductoRepository;
import com.libreriabg.backend.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
public class HealthRestController {

    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final ClienteFiadoRepository clienteFiadoRepository;

    @GetMapping
    public Map<String, Object> verificarConexion() {
        return Map.of(
            "estado", "CONECTADO",
            "puerto", 8080,
            "baseDeDatos", "LibreriaBG_MVP (SQL Server)",
            "usuariosRegistrados", usuarioRepository.count(),
            "productosCatalogo", productoRepository.count(),
            "clientesFiado", clienteFiadoRepository.count()
        );
    }
}