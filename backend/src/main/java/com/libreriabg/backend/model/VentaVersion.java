package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "VentaVersiones", schema = "dbo")
public class VentaVersion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "VersionId")
    private Integer versionId;

    @Column(name = "VentaId", nullable = false)
    private Integer ventaId;

    @Column(name = "NumeroVersion", nullable = false)
    private Integer numeroVersion;

    @Column(name = "MontoTotal", nullable = false, precision = 10, scale = 2)
    private BigDecimal montoTotal;

    @Column(name = "MedioPago", nullable = false, length = 20)
    private String medioPago; // EFECTIVO | YAPE_PLIN | FIADO

    @Column(name = "StockVerificado", nullable = false)
    private Boolean stockVerificado = false;

    @Column(name = "EstadoVigencia", nullable = false, length = 20)
    private String estadoVigencia; // VIGENTE | SIN_VIGENCIA

    @Column(name = "MotivoCambio", length = 200)
    private String motivoCambio;

    @Column(name = "CreadoPorId", nullable = false)
    private Integer creadoPorId;

    @Column(name = "FechaHora", nullable = false)
    private LocalDateTime fechaHora = LocalDateTime.now();
}