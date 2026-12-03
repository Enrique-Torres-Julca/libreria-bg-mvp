// PagoYFiadoRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.PagoYFiado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PagoYFiadoRepository extends JpaRepository<PagoYFiado, Integer> {
    Optional<PagoYFiado> findFirstByVersionIdAndEstadoVigencia(Integer versionId, String estadoVigencia);
}