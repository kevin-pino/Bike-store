-- Esquema relacional normalizado de BikeStore (1FN, 2FN y 3FN).
-- Este mismo archivo crea una base nueva o migra una instalación anterior.
CREATE DATABASE IF NOT EXISTS bikestore
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
USE bikestore;

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'cliente') NOT NULL DEFAULT 'cliente',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuarios_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_categorias_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

SET @bikestore_category_description = (
    SELECT IF(COUNT(*) = 0, 'ALTER TABLE categorias ADD COLUMN descripcion VARCHAR(255) NULL AFTER nombre', 'SELECT 1')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'categorias' AND COLUMN_NAME = 'descripcion'
);
PREPARE bikestore_stmt FROM @bikestore_category_description;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;

CREATE TABLE IF NOT EXISTS banners (
    id_banner INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('inicio', 'categoria') NOT NULL DEFAULT 'inicio',
    id_categoria INT NULL,
    titulo VARCHAR(150) NOT NULL,
    subtitulo VARCHAR(255) NULL,
    archivo VARCHAR(255) NULL,
    orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_banners_tipo_activo_orden (tipo, activo, orden),
    UNIQUE KEY uq_banner_categoria (tipo, id_categoria),
    CONSTRAINT fk_banners_categoria FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO categorias (nombre, descripcion) VALUES
('Montaña', 'Bicicletas para senderos y terrenos exigentes'),
('Ruta', 'Bicicletas para velocidad y largas distancias'),
('Gravel', 'Versatilidad entre carretera y caminos destapados'),
('BMX', 'Bicicletas para trucos, pista y estilo urbano'),
('Urbanas', 'Movilidad cómoda para el día a día'),
('Eléctricas', 'Asistencia eléctrica para llegar más lejos'),
('Accesorios', 'Equipamiento, repuestos y seguridad');

-- Diapositivas iniciales administrables desde el panel de contenido.
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'inicio', NULL, 'Pedalea más allá', 'Descubre nuevas rutas y encuentra tu próxima bicicleta.', 'inicio-pedalea-mas-alla.png', 1
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE tipo = 'inicio' AND titulo = 'Pedalea más allá');
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'inicio', NULL, 'Explora nuevos caminos', 'Encuentra el equipo para tu siguiente aventura.', 'inicio-explora-caminos.png', 2
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE tipo = 'inicio' AND titulo = 'Explora nuevos caminos');
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'inicio', NULL, 'Cada ruta empieza contigo', 'Prepárate para llegar más lejos.', 'inicio-cada-ruta.png', 3
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE tipo = 'inicio' AND titulo = 'Cada ruta empieza contigo');

-- Banners predeterminados de categoría, visibles y editables desde el panel.
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de montaña.', 'categoria-montana.jpg', 0
FROM categorias c WHERE c.nombre = 'Montaña' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de ruta.', 'categoria-ruta.jpg', 0
FROM categorias c WHERE c.nombre = 'Ruta' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de gravel.', 'categoria-gravel.jpg', 0
FROM categorias c WHERE c.nombre = 'Gravel' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de bmx.', 'categoria-bmx.jpg', 0
FROM categorias c WHERE c.nombre = 'BMX' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de urbanas.', 'categoria-urbanas.jpg', 0
FROM categorias c WHERE c.nombre = 'Urbanas' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Rendimiento en cada kilómetro', 'Descubre nuestra selección de eléctricas.', 'categoria-electricas.jpg', 0
FROM categorias c WHERE c.nombre = 'Eléctricas' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);
INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden)
SELECT 'categoria', c.id_categoria, 'Equípate para rodar', 'Descubre nuestra selección de accesorios.', 'categoria-accesorios.jpg', 0
FROM categorias c WHERE c.nombre = 'Accesorios' AND NOT EXISTS (SELECT 1 FROM banners b WHERE b.tipo = 'categoria' AND b.id_categoria = c.id_categoria);

CREATE TABLE IF NOT EXISTS marcas (
    id_marca INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_marcas_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS productos (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NULL,
    id_categoria INT NOT NULL,
    id_marca INT NULL,
    modelo VARCHAR(100) NULL,
    tipo_accesorio VARCHAR(100) NULL,
    precio DECIMAL(12, 2) NOT NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_productos_categoria_activo (id_categoria, activo),
    INDEX idx_productos_marca (id_marca),
    INDEX idx_productos_activo_precio (activo, precio),
    CONSTRAINT chk_productos_precio CHECK (precio >= 0),
    CONSTRAINT chk_productos_activo CHECK (activo IN (0, 1)),
    CONSTRAINT fk_productos_categoria FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_productos_marca FOREIGN KEY (id_marca)
        REFERENCES marcas(id_marca) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

SET @bikestore_tipo_accesorio = (
    SELECT IF(COUNT(*) = 0, 'ALTER TABLE productos ADD COLUMN tipo_accesorio VARCHAR(100) NULL AFTER modelo', 'SELECT 1')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'tipo_accesorio'
);
PREPARE bikestore_stmt FROM @bikestore_tipo_accesorio;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;

-- Todas las imágenes, incluida la principal, se almacenan en una sola relación.
CREATE TABLE IF NOT EXISTS producto_imagenes (
    id_imagen INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    archivo VARCHAR(255) NOT NULL,
    es_principal TINYINT(1) NOT NULL DEFAULT 0,
    orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_producto_imagen_archivo (id_producto, archivo),
    INDEX idx_producto_imagenes_galeria (id_producto, es_principal, orden),
    CONSTRAINT chk_producto_imagen_principal CHECK (es_principal IN (0, 1)),
    CONSTRAINT fk_producto_imagenes_producto FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favoritos (
    id_usuario INT NOT NULL,
    id_producto INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_usuario, id_producto),
    CONSTRAINT fk_favoritos_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    CONSTRAINT fk_favoritos_producto FOREIGN KEY (id_producto) REFERENCES productos(id_producto) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ventas (
    id_venta INT AUTO_INCREMENT PRIMARY KEY,
    numero_venta VARCHAR(40) NOT NULL UNIQUE,
    id_usuario INT NOT NULL,
    estado ENUM('pagado_simulado', 'cancelado') NOT NULL DEFAULT 'pagado_simulado',
    -- Total cobrado conservado como dato financiero de la transacción.
    total DECIMAL(12, 2) NOT NULL,
    direccion_envio VARCHAR(250) NOT NULL,
    ciudad VARCHAR(100) NOT NULL,
    metodo_pago VARCHAR(40) NOT NULL DEFAULT 'PAGO_SIMULADO',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ventas_usuario_fecha (id_usuario, created_at),
    INDEX idx_ventas_estado_fecha (estado, created_at),
    CONSTRAINT chk_ventas_total CHECK (total >= 0),
    CONSTRAINT fk_ventas_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalles_venta (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    -- Instantánea histórica: conserva el nombre y precio vigentes al vender.
    nombre_producto VARCHAR(150) NOT NULL,
    precio_unitario DECIMAL(12, 2) NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    INDEX idx_detalles_venta_producto (id_producto, id_venta),
    CONSTRAINT chk_detalles_precio CHECK (precio_unitario >= 0),
    CONSTRAINT chk_detalles_cantidad CHECK (cantidad > 0),
    CONSTRAINT fk_detalles_venta_venta FOREIGN KEY (id_venta)
        REFERENCES ventas(id_venta) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detalles_venta_producto FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Normaliza instalaciones anteriores que guardaban categoria, marca e imagen
-- directamente en productos. En instalaciones nuevas, estos pasos son no-op.
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD COLUMN id_categoria INT NULL AFTER descripcion',
    'SELECT 1') FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'id_categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD COLUMN id_marca INT NULL AFTER id_categoria',
    'SELECT 1') FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'id_marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;

SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1',
    'INSERT IGNORE INTO categorias (nombre) SELECT DISTINCT COALESCE(NULLIF(TRIM(categoria), ''''), ''Sin categoría'') FROM productos')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1',
    'INSERT IGNORE INTO marcas (nombre) SELECT DISTINCT TRIM(marca) FROM productos WHERE marca IS NOT NULL AND TRIM(marca) <> ''''')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1',
    'UPDATE productos p JOIN categorias c ON c.nombre = COALESCE(NULLIF(TRIM(p.categoria), ''''), ''Sin categoría'') SET p.id_categoria = c.id_categoria')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1',
    'UPDATE productos p JOIN marcas m ON m.nombre = TRIM(p.marca) SET p.id_marca = m.id_marca WHERE p.marca IS NOT NULL AND TRIM(p.marca) <> ''''')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;

SET @productos_sin_categoria = (SELECT COUNT(*) FROM productos WHERE id_categoria IS NULL);
SET @q = (SELECT IF(IS_NULLABLE = 'YES' AND @productos_sin_categoria = 0,
    'ALTER TABLE productos MODIFY id_categoria INT NOT NULL',
    'SELECT 1') FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'id_categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD INDEX idx_productos_categoria_activo (id_categoria, activo)',
    'SELECT 1') FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND INDEX_NAME = 'idx_productos_categoria_activo');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD INDEX idx_productos_marca (id_marca)',
    'SELECT 1') FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND INDEX_NAME = 'idx_productos_marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD CONSTRAINT fk_productos_categoria FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria) ON DELETE RESTRICT ON UPDATE CASCADE',
    'SELECT 1') FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND CONSTRAINT_NAME = 'fk_productos_categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE productos ADD CONSTRAINT fk_productos_marca FOREIGN KEY (id_marca) REFERENCES marcas(id_marca) ON DELETE RESTRICT ON UPDATE CASCADE',
    'SELECT 1') FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND CONSTRAINT_NAME = 'fk_productos_marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;

-- Integra la imagen principal en la misma tabla que el resto de la galería.
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE producto_imagenes ADD COLUMN es_principal TINYINT(1) NOT NULL DEFAULT 0 AFTER archivo',
    'SELECT 1') FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'producto_imagenes' AND COLUMN_NAME = 'es_principal');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE producto_imagenes ADD COLUMN orden SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER es_principal',
    'SELECT 1') FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'producto_imagenes' AND COLUMN_NAME = 'orden');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
UPDATE producto_imagenes SET orden = id_imagen WHERE orden = 0;
DELETE i1 FROM producto_imagenes i1
JOIN producto_imagenes i2 ON i1.id_producto = i2.id_producto AND i1.archivo = i2.archivo AND i1.id_imagen > i2.id_imagen;
SET @q = (SELECT IF(COUNT(*) = 0,
    'ALTER TABLE producto_imagenes ADD UNIQUE KEY uq_producto_imagen_archivo (id_producto, archivo)',
    'SELECT 1') FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'producto_imagenes' AND INDEX_NAME = 'uq_producto_imagen_archivo');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1',
    'INSERT INTO producto_imagenes (id_producto, archivo, es_principal, orden) SELECT id_producto, imagen, 1, 0 FROM productos WHERE imagen IS NOT NULL AND TRIM(imagen) <> '''' ON DUPLICATE KEY UPDATE es_principal = 1, orden = 0')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'imagen');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;

-- Retira las columnas antiguas solo después de copiar sus valores a las tablas nuevas.
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1', 'ALTER TABLE productos DROP INDEX idx_productos_categoria')
    FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND INDEX_NAME = 'idx_productos_categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1', 'ALTER TABLE productos DROP COLUMN categoria')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'categoria');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1', 'ALTER TABLE productos DROP COLUMN marca')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'marca');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1', 'ALTER TABLE productos DROP COLUMN imagen')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'imagen');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
SET @q = (SELECT IF(COUNT(*) = 0, 'SELECT 1', 'ALTER TABLE detalles_venta DROP COLUMN subtotal')
    FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'detalles_venta' AND COLUMN_NAME = 'subtotal');
PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;

-- Traslada los pedidos históricos al esquema de ventas sin copiar subtotal:
-- el valor de cada línea se calcula como precio_unitario * cantidad.
SET @bikestore_migrate_legacy_sales = (
    SELECT IF(COUNT(*) = 0,
        'SELECT 1',
        'INSERT IGNORE INTO ventas (id_venta, numero_venta, id_usuario, estado, total, direccion_envio, ciudad, metodo_pago, created_at) SELECT id_pedido, numero_pedido, id_usuario, estado, total, direccion_envio, ciudad, metodo_pago, created_at FROM pedidos')
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pedidos'
);
PREPARE bikestore_stmt FROM @bikestore_migrate_legacy_sales;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;

SET @bikestore_migrate_legacy_sale_details = (
    SELECT IF(COUNT(*) = 0,
        'SELECT 1',
        'INSERT IGNORE INTO detalles_venta (id_detalle, id_venta, id_producto, nombre_producto, precio_unitario, cantidad) SELECT dp.id_detalle, dp.id_pedido, dp.id_producto, dp.nombre_producto, dp.precio_unitario, dp.cantidad FROM detalles_pedido dp JOIN ventas ve ON ve.id_venta = dp.id_pedido')
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'detalles_pedido'
);
PREPARE bikestore_stmt FROM @bikestore_migrate_legacy_sale_details;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;

DROP TABLE IF EXISTS detalles_pedido;
DROP TABLE IF EXISTS pedidos;
-- El carrito es temporal y permanece en sessionStorage, no en tablas relacionales.
DROP TABLE IF EXISTS carrito_detalles;
DROP TABLE IF EXISTS carritos;

-- Compatibilidad con instalaciones anteriores que tenían la columna activo reciente.
SET @bikestore_add_activo = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE usuarios ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1 AFTER rol',
        'SELECT 1')
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'activo'
);
PREPARE bikestore_stmt FROM @bikestore_add_activo;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;

-- Activa cuentas que quedaron pendientes del flujo de verificación anterior, una sola vez.
SET @bikestore_activate_pending = (
    SELECT IF(COUNT(*) = 0,
        'SELECT 1',
        'UPDATE usuarios u JOIN tokens_verificacion_correo tv ON tv.id_usuario = u.id_usuario SET u.activo = 1, tv.usado_en = NOW() WHERE u.rol = ''cliente'' AND u.activo = 0 AND tv.usado_en IS NULL')
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tokens_verificacion_correo'
);
PREPARE bikestore_stmt FROM @bikestore_activate_pending;
EXECUTE bikestore_stmt;
DEALLOCATE PREPARE bikestore_stmt;
