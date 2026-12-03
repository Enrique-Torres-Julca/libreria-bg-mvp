package com.libreriabg.backend.service;

import com.libreriabg.backend.repository.AuditoriaRepository;
import com.libreriabg.backend.repository.ClienteFiadoRepository;
import com.libreriabg.backend.repository.ProductoRepository;
import com.libreriabg.backend.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class CatalogoService {

    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final ClienteFiadoRepository clienteFiadoRepository;
    private final AuditoriaRepository auditoriaRepository;

    public Map<String, Object> obtenerContextoInicial() {
        return Map.of(
                "usuarios", usuarioRepository.findByActivoTrue(),
                "productos", productoRepository.findByActivoTrueOrderByNombreAsc(),
                "clientesFiado", clienteFiadoRepository.findByActivoTrueOrderBySaldoActualDesc(),
                "auditoriaReciente", auditoriaRepository.findTop15ByOrderByEventoIdDesc()
        );
    }
}