package com.libreriabg.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Entity
@Table(name = "ProductosCatalogo", schema = "dbo")
public class ProductoCatalogo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ProductoId")
    private Integer productoId;

    @Column(name = "Sku", nullable = false, unique = true, length = 30)
    private String sku;

    @Column(name = "Nombre", nullable = false, length = 150)
    private String nombre;

    @Column(name = "Categoria", nullable = false, length = 60)
    private String categoria;

    @Column(name = "PrecioUnitario", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioUnitario;

    @Column(name = "CostoUnitario", nullable = false, precision = 10, scale = 2)
    private BigDecimal costoUnitario = BigDecimal.ZERO;

    @Column(name = "StockReferencial", nullable = false)
    private Integer stockReferencial;

    @Column(name = "Activo", nullable = false)
    private Boolean activo = true;
}