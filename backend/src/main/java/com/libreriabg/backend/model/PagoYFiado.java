package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "PagosYFiados", schema = "dbo")
public class PagoYFiado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "OperacionId")
    private Integer operacionId;

    @Column(name = "VersionId", nullable = false)
    private Integer versionId;

    @Column(name = "Tipo", nullable = false, length = 20)
    private String tipo; // YAPE_PLIN | FIADO

    @Column(name = "Estado", nullable = false, length = 20)
    private String estado; // PENDIENTE | VERIFICADO | AUTORIZADO | RECHAZADO

    @Column(name = "Billetera", length = 15)
    private String billetera; // YAPE | PLIN

    @Column(name = "CodigoOperacion", length = 40)
    private String codigoOperacion;

    @Column(name = "HoraAbono", length = 10)
    private String horaAbono;

    @Column(name = "FechaVencimiento")
    private LocalDate fechaVencimiento;

    @Column(name = "SuperoLimite", nullable = false)
    private Boolean superoLimite = false;

    @Column(name = "SuperoPlazo", nullable = false)
    private Boolean superoPlazo = false;

    @Column(name = "AutorizadoPorId")
    private Integer autorizadoPorId;

    @Column(name = "FechaAutorizacion")
    private LocalDateTime fechaAutorizacion;

    @Column(name = "EstadoVigencia", nullable = false, length = 20)
    private String estadoVigencia; // VIGENTE | SIN_VIGENCIA
}