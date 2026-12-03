package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "AuditoriaEventos", schema = "dbo")
public class AuditoriaEvento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "EventoId")
    private Integer eventoId;

    @Column(name = "TipoEvento", nullable = false, length = 40)
    private String tipoEvento;

    @Column(name = "VentaId")
    private Integer ventaId;

    @Column(name = "UsuarioId", nullable = false)
    private Integer usuarioId;

    @Column(name = "Resultado", nullable = false, length = 15)
    private String resultado; // EXITO | RECHAZADO

    @Column(name = "Detalle", nullable = false, length = 350)
    private String detalle;

    @Column(name = "FechaHora", nullable = false)
    private LocalDateTime fechaHora = LocalDateTime.now();
}