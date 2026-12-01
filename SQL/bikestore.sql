-- Esquema relacional vigente de BikeStore.
-- Seguro para volver a ejecutar en la instalación actual: crea lo que falte,
-- conserva los registros existentes y no elimina tablas ni columnas.
CREATE DATABASE IF NOT EXISTS bikestore
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE bikestore;

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'cliente') NOT NULL DEFAULT 'cliente',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuarios_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL,
    url_imagen VARCHAR(500) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_categorias_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS marcas (
    id_marca INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_marcas_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS productos (
    id_producto INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS producto_imagenes (
    id_imagen INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    url_imagen VARCHAR(500) NOT NULL,
    es_principal TINYINT(1) NOT NULL DEFAULT 0,
    orden SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_producto_imagen_url (id_producto, url_imagen),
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
    INDEX idx_favoritos_producto (id_producto),
    CONSTRAINT fk_favoritos_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    CONSTRAINT fk_favoritos_producto FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ventas (
    id_venta INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    numero_venta VARCHAR(40) NOT NULL UNIQUE,
    id_usuario INT NOT NULL,
    estado ENUM('confirmada', 'cancelada') NOT NULL DEFAULT 'confirmada',
    total DECIMAL(12, 2) NOT NULL,
    direccion_envio VARCHAR(250) NOT NULL,
    ciudad VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ventas_usuario_fecha (id_usuario, created_at),
    INDEX idx_ventas_estado_fecha (estado, created_at),
    CONSTRAINT chk_ventas_total CHECK (total >= 0),
    CONSTRAINT fk_ventas_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pagos (
    id_pago INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    monto DECIMAL(12, 2) NOT NULL,
    medio_pago VARCHAR(40) NOT NULL,
    estado_pago ENUM('pendiente', 'aprobado', 'rechazado', 'cancelado', 'reembolsado') NOT NULL DEFAULT 'pendiente',
    fecha_pago DATETIME NULL,
    referencia_transaccion VARCHAR(150) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_pagos_referencia_transaccion (referencia_transaccion),
    INDEX idx_pagos_venta_fecha (id_venta, created_at),
    INDEX idx_pagos_estado_fecha (estado_pago, fecha_pago),
    CONSTRAINT chk_pagos_monto CHECK (monto >= 0),
    CONSTRAINT fk_pagos_venta FOREIGN KEY (id_venta)
        REFERENCES ventas(id_venta) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalles_venta (
    id_detalle INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    nombre_producto VARCHAR(150) NOT NULL,
    precio_unitario DECIMAL(12, 2) NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    INDEX idx_detalles_venta_producto (id_producto, id_venta),
    INDEX idx_detalles_venta_venta (id_venta),
    CONSTRAINT chk_detalles_precio CHECK (precio_unitario >= 0),
    CONSTRAINT chk_detalles_cantidad CHECK (cantidad > 0),
    CONSTRAINT fk_detalles_venta_venta FOREIGN KEY (id_venta)
        REFERENCES ventas(id_venta) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detalles_venta_producto FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Categorías iniciales. INSERT IGNORE conserva nombres y datos personalizados.
-- Las imágenes se sirven desde backend/uploads/categorias mediante /uploads.
INSERT IGNORE INTO categorias (nombre, descripcion, url_imagen) VALUES
    ('Montaña', 'Bicicletas para senderos y terrenos exigentes', '/uploads/categorias/1795887521366-614760651.jpg'),
    ('Ruta', 'Bicicletas para velocidad y largas distancias', '/uploads/categorias/1795888572153-383959843.png'),
    ('Gravel', 'Versatilidad entre carretera y caminos destapados', '/uploads/categorias/1795888580628-879164471.png'),
    ('BMX', 'Bicicletas para trucos, pista y estilo urbano', '/uploads/categorias/1795888600998-936886265.jpg'),
    ('Urbanas', 'Movilidad cómoda para el día a día', '/uploads/categorias/1795888617108-115621970.png'),
    ('Eléctricas', 'Asistencia eléctrica para llegar más lejos', '/uploads/categorias/1795888624443-66205011.jpg'),
    ('Accesorios', 'Equipamiento, repuestos y seguridad', '/uploads/categorias/1795889593661-629183492.jpg');

-- Corrige instalaciones creadas por versiones anteriores del script que no
-- guardaban la ruta. Solo se completa una ruta vacía; una imagen personalizada
-- cargada desde el panel de administración no se reemplaza.
UPDATE categorias
SET url_imagen = CASE nombre
    WHEN 'Montaña' THEN '/uploads/categorias/1795887521366-614760651.jpg'
    WHEN 'Ruta' THEN '/uploads/categorias/1795888572153-383959843.png'
    WHEN 'Gravel' THEN '/uploads/categorias/1795888580628-879164471.png'
    WHEN 'BMX' THEN '/uploads/categorias/1795888600998-936886265.jpg'
    WHEN 'Urbanas' THEN '/uploads/categorias/1795888617108-115621970.png'
    WHEN 'Eléctricas' THEN '/uploads/categorias/1795888624443-66205011.jpg'
    WHEN 'Accesorios' THEN '/uploads/categorias/1795889593661-629183492.jpg'
    ELSE url_imagen
END
WHERE url_imagen IS NULL OR TRIM(url_imagen) = '';

-- Los banners permanecen en backend/data/banners.json y no se guardan aquí.
