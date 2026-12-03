// VentaRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.Venta;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface VentaRepository extends JpaRepository<Venta, Integer> {
    List<Venta> findAllByOrderByVentaIdDesc();
}