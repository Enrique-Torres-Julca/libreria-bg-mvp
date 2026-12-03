package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "ClientesFiado", schema = "dbo")
public class ClienteFiado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ClienteId")
    private Integer clienteId;

    @Column(name = "NombreCompleto", nullable = false, length = 140)
    private String nombreCompleto;

    @Column(name = "TelefonoWhatsapp", nullable = false, length = 20)
    private String telefonoWhatsapp;

    @Column(name = "LimiteCredito", nullable = false, precision = 10, scale = 2)
    private BigDecimal limiteCredito = new BigDecimal("50.00");

    @Column(name = "PlazoDias", nullable = false)
    private Integer plazoDias = 15;

    @Column(name = "SaldoActual", nullable = false, precision = 10, scale = 2)
    private BigDecimal saldoActual = BigDecimal.ZERO;

    @Column(name = "FechaDeudaMasAntigua")
    private LocalDate fechaDeudaMasAntigua;

    @Column(name = "Activo", nullable = false)
    private Boolean activo = true;
}