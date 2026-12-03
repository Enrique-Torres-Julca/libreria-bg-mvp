/* ============================================================================
   BASE DE DATOS MVP: LIBRERÍA B&G (PROC-02: ATENDER PEDIDO Y COBRAR)
   Motor: Microsoft SQL Server / Azure SQL Database
   ============================================================================ */

-- Si usas Azure SQL (nube), comenta las siguientes 6 líneas y ejecuta directo sobre tu BD
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'LibreriaBG_MVP')
BEGIN
    CREATE DATABASE LibreriaBG_MVP;
END
GO

USE LibreriaBG_MVP;
GO

-- Limpieza preventiva si necesitas volver a ejecutar el script
IF OBJECT_ID('dbo.AuditoriaEventos', 'U') IS NOT NULL DROP TABLE dbo.AuditoriaEventos;
IF OBJECT_ID('dbo.PagosYFiados', 'U') IS NOT NULL DROP TABLE dbo.PagosYFiados;
IF OBJECT_ID('dbo.VentaItems', 'U') IS NOT NULL DROP TABLE dbo.VentaItems;
IF OBJECT_ID('dbo.VentaVersiones', 'U') IS NOT NULL DROP TABLE dbo.VentaVersiones;
IF OBJECT_ID('dbo.Ventas', 'U') IS NOT NULL DROP TABLE dbo.Ventas;
IF OBJECT_ID('dbo.ClientesFiado', 'U') IS NOT NULL DROP TABLE dbo.ClientesFiado;
IF OBJECT_ID('dbo.ProductosCatalogo', 'U') IS NOT NULL DROP TABLE dbo.ProductosCatalogo;
IF OBJECT_ID('dbo.Usuarios', 'U') IS NOT NULL DROP TABLE dbo.Usuarios;
GO

/* ----------------------------------------------------------------------------
   1. MAESTROS Y ROLES (RSoI-Q-01)
   ---------------------------------------------------------------------------- */
CREATE TABLE dbo.Usuarios (
    UsuarioId        INT IDENTITY(1,1) PRIMARY KEY,
    NombreCompleto   NVARCHAR(120) NOT NULL,
    Rol              VARCHAR(20)   NOT NULL CONSTRAINT CK_Usuarios_Rol CHECK (Rol IN ('DUENA', 'AYUDANTE')),
    PinAutorizacion  VARCHAR(10)   NULL, -- Solo la DUENA tiene PIN de autorización rápida
    Activo           BIT           NOT NULL CONSTRAINT DF_Usuarios_Activo DEFAULT (1),
    FechaCreacion    DATETIME2(0)  NOT NULL CONSTRAINT DF_Usuarios_Fecha DEFAULT (SYSDATETIME())
);

CREATE TABLE dbo.ProductosCatalogo (
    ProductoId        INT IDENTITY(1,1) PRIMARY KEY,
    Sku               VARCHAR(30)   NOT NULL UNIQUE,
    Nombre            NVARCHAR(150) NOT NULL,
    Categoria         NVARCHAR(60)  NOT NULL,
    PrecioUnitario    DECIMAL(10,2) NOT NULL CONSTRAINT CK_Prod_Precio CHECK (PrecioUnitario >= 0),
    StockReferencial  INT           NOT NULL CONSTRAINT DF_Prod_Stock DEFAULT (0),
    Activo            BIT           NOT NULL CONSTRAINT DF_Prod_Activo DEFAULT (1)
);

-- Clientes de Fiado (DP-04: límite S/ 50.00 | DP-05: plazo 15 días)
CREATE TABLE dbo.ClientesFiado (
    ClienteId             INT IDENTITY(1,1) PRIMARY KEY,
    NombreCompleto        NVARCHAR(140) NOT NULL,
    TelefonoWhatsapp      VARCHAR(20)   NOT NULL,
    LimiteCredito         DECIMAL(10,2) NOT NULL CONSTRAINT DF_Cli_Limite DEFAULT (50.00),
    PlazoDias             INT           NOT NULL CONSTRAINT DF_Cli_Plazo DEFAULT (15),
    SaldoActual           DECIMAL(10,2) NOT NULL CONSTRAINT DF_Cli_Saldo DEFAULT (0.00),
    FechaDeudaMasAntigua  DATE          NULL,
    Activo                BIT           NOT NULL CONSTRAINT DF_Cli_Activo DEFAULT (1)
);

/* ----------------------------------------------------------------------------
   2. VENTAS Y VERSIONADO CONTROLADO (RSoI-F-01, RSoI-F-04, RSoI-F-05)
   ---------------------------------------------------------------------------- */
CREATE TABLE dbo.Ventas (
    VentaId             INT IDENTITY(1,1) PRIMARY KEY,
    CodigoVenta         VARCHAR(20)   NOT NULL UNIQUE,
    Canal               VARCHAR(20)   NOT NULL CONSTRAINT CK_Ventas_Canal CHECK (Canal IN ('MOSTRADOR', 'WHATSAPP')),
    EstadoGeneral       VARCHAR(25)   NOT NULL CONSTRAINT CK_Ventas_Estado CHECK (
                            EstadoGeneral IN ('EN_PROCESO', 'INCOMPLETO', 'ENTREGABLE', 'ENTREGADA', 'NO_CONCRETADA')
                        ),
    MotivoSinVenta      VARCHAR(30)   NULL CONSTRAINT CK_Ventas_Motivo CHECK (
                            MotivoSinVenta IN ('FALTANTE', 'ABONO_NO_CONFIRMADO', 'FIADO_NO_AUTORIZADO') OR MotivoSinVenta IS NULL
                        ),
    VersionVigenteNum   INT           NOT NULL CONSTRAINT DF_Ventas_Ver DEFAULT (1),
    ClienteId           INT           NULL CONSTRAINT FK_Ventas_Cliente FOREIGN KEY REFERENCES dbo.ClientesFiado(ClienteId),
    NotaCliente         NVARCHAR(160) NULL,
    CreadoPorId         INT           NOT NULL CONSTRAINT FK_Ventas_Usuario FOREIGN KEY REFERENCES dbo.Usuarios(UsuarioId),
    FechaCreacion       DATETIME2(0)  NOT NULL CONSTRAINT DF_Ventas_Fecha DEFAULT (SYSDATETIME())
);

CREATE TABLE dbo.VentaVersiones (
    VersionId        INT IDENTITY(1,1) PRIMARY KEY,
    VentaId          INT           NOT NULL CONSTRAINT FK_Ver_Venta FOREIGN KEY REFERENCES dbo.Ventas(VentaId),
    NumeroVersion    INT           NOT NULL,
    MontoTotal       DECIMAL(10,2) NOT NULL CONSTRAINT CK_Ver_Monto CHECK (MontoTotal >= 0),
    MedioPago        VARCHAR(20)   NOT NULL CONSTRAINT CK_Ver_Pago CHECK (MedioPago IN ('EFECTIVO', 'YAPE_PLIN', 'FIADO')),
    StockVerificado  BIT           NOT NULL CONSTRAINT DF_Ver_Stock DEFAULT (0),
    EstadoVigencia   VARCHAR(20)   NOT NULL CONSTRAINT CK_Ver_Vigencia CHECK (EstadoVigencia IN ('VIGENTE', 'SIN_VIGENCIA')),
    MotivoCambio     NVARCHAR(200) NULL,
    CreadoPorId      INT           NOT NULL CONSTRAINT FK_Ver_Usuario FOREIGN KEY REFERENCES dbo.Usuarios(UsuarioId),
    FechaHora        DATETIME2(0)  NOT NULL CONSTRAINT DF_Ver_Fecha DEFAULT (SYSDATETIME()),
    CONSTRAINT UQ_Venta_NumVersion UNIQUE (VentaId, NumeroVersion)
);

CREATE TABLE dbo.VentaItems (
    ItemId          INT IDENTITY(1,1) PRIMARY KEY,
    VersionId       INT           NOT NULL CONSTRAINT FK_Item_Version FOREIGN KEY REFERENCES dbo.VentaVersiones(VersionId),
    ProductoId      INT           NOT NULL CONSTRAINT FK_Item_Producto FOREIGN KEY REFERENCES dbo.ProductosCatalogo(ProductoId),
    Cantidad        INT           NOT NULL CONSTRAINT CK_Item_Cant CHECK (Cantidad > 0),
    PrecioAplicado  DECIMAL(10,2) NOT NULL,
    Subtotal        DECIMAL(10,2) NOT NULL
);

/* ----------------------------------------------------------------------------
   3. PAGOS DIGITALES, FIADOS Y AUDITORÍA INMUTABLE (RSoI-F-02, F-03, D-01)
   ---------------------------------------------------------------------------- */
CREATE TABLE dbo.PagosYFiados (
    OperacionId       INT IDENTITY(1,1) PRIMARY KEY,
    VersionId         INT           NOT NULL CONSTRAINT FK_Op_Version FOREIGN KEY REFERENCES dbo.VentaVersiones(VersionId),
    Tipo              VARCHAR(20)   NOT NULL CONSTRAINT CK_Op_Tipo CHECK (Tipo IN ('YAPE_PLIN', 'FIADO')),
    Estado            VARCHAR(20)   NOT NULL CONSTRAINT CK_Op_Estado CHECK (
                          Estado IN ('PENDIENTE', 'VERIFICADO', 'AUTORIZADO', 'RECHAZADO')
                      ),
    Billetera         VARCHAR(15)   NULL CONSTRAINT CK_Op_Billetera CHECK (Billetera IN ('YAPE', 'PLIN') OR Billetera IS NULL),
    CodigoOperacion   VARCHAR(40)   NULL,
    HoraAbono         VARCHAR(10)   NULL,
    FechaVencimiento  DATE          NULL,
    SuperoLimite      BIT           NOT NULL CONSTRAINT DF_Op_SupLim DEFAULT (0),
    SuperoPlazo       BIT           NOT NULL CONSTRAINT DF_Op_SupPlazo DEFAULT (0),
    AutorizadoPorId   INT           NULL CONSTRAINT FK_Op_Autorizador FOREIGN KEY REFERENCES dbo.Usuarios(UsuarioId),
    FechaAutorizacion DATETIME2(0)  NULL,
    EstadoVigencia    VARCHAR(20)   NOT NULL CONSTRAINT CK_Op_Vigencia CHECK (EstadoVigencia IN ('VIGENTE', 'SIN_VIGENCIA'))
);

CREATE TABLE dbo.AuditoriaEventos (
    EventoId    INT IDENTITY(1,1) PRIMARY KEY,
    TipoEvento  VARCHAR(40)   NOT NULL,
    VentaId     INT           NULL CONSTRAINT FK_Aud_Venta FOREIGN KEY REFERENCES dbo.Ventas(VentaId),
    UsuarioId   INT           NOT NULL CONSTRAINT FK_Aud_Usuario FOREIGN KEY REFERENCES dbo.Usuarios(UsuarioId),
    Resultado   VARCHAR(15)   NOT NULL CONSTRAINT CK_Aud_Res CHECK (Resultado IN ('EXITO', 'RECHAZADO')),
    Detalle     NVARCHAR(350) NOT NULL,
    FechaHora   DATETIME2(0)  NOT NULL CONSTRAINT DF_Aud_Fecha DEFAULT (SYSDATETIME())
);
GO

-- Trigger que bloquea cualquier UPDATE o DELETE sobre AuditoriaEventos (RSoI-D-01)
CREATE TRIGGER dbo.TR_Auditoria_Inmutable
ON dbo.AuditoriaEventos
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    RAISERROR('SEGURIDAD RSoI-D-01: Los registros de AuditoriaEventos son inmutables.', 16, 1);
END;
GO

-- Índices para consultas rápidas en hora punta (<= 20s)
CREATE INDEX IX_Ventas_Estado ON dbo.Ventas(EstadoGeneral, FechaCreacion DESC);
CREATE INDEX IX_VentaVersiones_Venta ON dbo.VentaVersiones(VentaId, EstadoVigencia);
CREATE INDEX IX_PagosYFiados_Version ON dbo.PagosYFiados(VersionId, EstadoVigencia);
GO

/* ----------------------------------------------------------------------------
   4. DATOS INICIALES DE PRUEBA (LIBRERÍA B&G)
   ---------------------------------------------------------------------------- */
INSERT INTO dbo.Usuarios (NombreCompleto, Rol, PinAutorizacion, Activo) VALUES
(N'Sra. Beatriz (Dueña)', 'DUENA', '2026', 1),
(N'Mateo (Ayudante Mostrador)', 'AYUDANTE', NULL, 1);

INSERT INTO dbo.ProductosCatalogo (Sku, Nombre, Categoria, PrecioUnitario, StockReferencial) VALUES
('LIB-001', N'Cuaderno A4 Cuadriculado 100h', N'Cuadernos', 6.50, 45),
('LIB-002', N'Lapicero Faber-Castell Azul 032', N'Escritura', 1.50, 120),
('LIB-003', N'Folder Manila A4 + Faster', N'Archivo', 2.00, 80),
('LIB-004', N'Ciento Papel Bond A4 75g', N'Papelería', 8.50, 30),
('LIB-005', N'Resaltador Pastel Stabilo', N'Escritura', 4.50, 25),
('LIB-006', N'Juego de Escuadras 30cm', N'Geometría', 5.00, 18),
('LIB-007', N'Corrector Líquido Tipo Lapicero', N'Escritura', 3.00, 40),
('LIB-008', N'Pliego Cartulina Escolar Blanca', N'Manualidades', 1.20, 60);

INSERT INTO dbo.ClientesFiado (NombreCompleto, TelefonoWhatsapp, LimiteCredito, PlazoDias, SaldoActual, FechaDeudaMasAntigua) VALUES
(N'Camila Rojas (FIIS - 4to ciclo)', '987654321', 50.00, 15, 12.00, DATEADD(DAY, -4, CAST(GETDATE() AS DATE))),
(N'Luis Mendoza (Mecánica - 6to ciclo)', '912345678', 50.00, 15, 44.00, DATEADD(DAY, -7, CAST(GETDATE() AS DATE))),
(N'Valeria Quispe (Civil - 3er ciclo)', '955443322', 50.00, 15, 25.00, DATEADD(DAY, -19, CAST(GETDATE() AS DATE)));
GO