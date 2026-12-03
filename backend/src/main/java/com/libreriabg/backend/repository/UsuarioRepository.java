// UsuarioRepository.java
package com.libreriabg.backend.repository;

import com.libreriabg.backend.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {
    List<Usuario> findByActivoTrue();
    Optional<Usuario> findFirstByRolAndPinAutorizacionAndActivoTrue(String rol, String pinAutorizacion);
}