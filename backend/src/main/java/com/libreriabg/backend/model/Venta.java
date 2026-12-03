package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "Ventas", schema = "dbo")
public class Venta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "VentaId")
    private Integer ventaId;

    @Column(name = "CodigoVenta", nullable = false, unique = true, length = 20)
    private String codigoVenta;

    @Column(name = "Canal", nullable = false, length = 20)
    private String canal; // MOSTRADOR | WHATSAPP

    @Column(name = "EstadoGeneral", nullable = false, length = 25)
    private String estadoGeneral; // EN_PROCESO | INCOMPLETO | ENTREGABLE | ENTREGADA | NO_CONCRETADA

    @Column(name = "MotivoSinVenta", length = 30)
    private String motivoSinVenta;

    @Column(name = "VersionVigenteNum", nullable = false)
    private Integer versionVigenteNum = 1;

    @Column(name = "ClienteId")
    private Integer clienteId;

    @Column(name = "NotaCliente", length = 160)
    private String notaCliente;

    @Column(name = "CreadoPorId", nullable = false)
    private Integer creadoPorId;

    @Column(name = "FechaCreacion", nullable = false)
    private LocalDateTime fechaCreacion = LocalDateTime.now();
}