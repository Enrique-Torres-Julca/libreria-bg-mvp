package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.ProductoCatalogo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductoRepository extends JpaRepository<ProductoCatalogo, Integer> {
    List<ProductoCatalogo> findByActivoTrueOrderByNombreAsc();
    boolean existsBySkuIgnoreCase(String sku);
}