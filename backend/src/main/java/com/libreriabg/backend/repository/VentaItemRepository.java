// VentaItemRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.VentaItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface VentaItemRepository extends JpaRepository<VentaItem, Integer> {
    List<VentaItem> findByVersionId(Integer versionId);
}