// AuditoriaRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.AuditoriaEvento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditoriaRepository extends JpaRepository<AuditoriaEvento, Integer> {
    List<AuditoriaEvento> findTop15ByOrderByEventoIdDesc();
}