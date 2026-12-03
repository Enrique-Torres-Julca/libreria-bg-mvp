package com.libreriabg.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "Usuarios", schema = "dbo")
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "UsuarioId")
    private Integer usuarioId;

    @Column(name = "NombreCompleto", nullable = false, length = 120)
    private String nombreCompleto;

    @Column(name = "Rol", nullable = false, length = 20)
    private String rol; // DUENA | AYUDANTE

    @JsonIgnore
    @Column(name = "PinAutorizacion", length = 10)
    private String pinAutorizacion;

    @Column(name = "Activo", nullable = false)
    private Boolean activo = true;

    @Column(name = "FechaCreacion", nullable = false)
    private LocalDateTime fechaCreacion = LocalDateTime.now();
}