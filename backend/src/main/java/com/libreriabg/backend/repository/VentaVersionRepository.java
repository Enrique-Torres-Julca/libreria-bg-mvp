// VentaVersionRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.VentaVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface VentaVersionRepository extends JpaRepository<VentaVersion, Integer> {
    Optional<VentaVersion> findFirstByVentaIdAndEstadoVigencia(Integer ventaId, String estadoVigencia);
}