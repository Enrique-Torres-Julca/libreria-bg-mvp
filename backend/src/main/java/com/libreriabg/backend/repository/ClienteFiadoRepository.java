// ClienteFiadoRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.ClienteFiado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClienteFiadoRepository extends JpaRepository<ClienteFiado, Integer> {
    List<ClienteFiado> findByActivoTrueOrderBySaldoActualDesc();
}