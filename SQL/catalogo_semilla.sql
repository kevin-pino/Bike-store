-- Catálogo semilla de BikeStore.
-- Ejecuta este archivo DESPUÉS de SQL/bikestore.sql.
-- Es seguro volver a ejecutarlo: no duplica productos ni imágenes existentes.

START TRANSACTION;

CREATE TEMPORARY TABLE semilla_catalogo (
    nombre VARCHAR(150) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    marca VARCHAR(100) NOT NULL,
    modelo VARCHAR(100) NULL,
    tipo_accesorio VARCHAR(100) NULL,
    descripcion TEXT NULL,
    precio DECIMAL(12,2) NOT NULL,
    stock INT UNSIGNED NOT NULL,
    url_imagen VARCHAR(500) NOT NULL
);

INSERT INTO semilla_catalogo (nombre, categoria, marca, modelo, tipo_accesorio, descripcion, precio, stock, url_imagen) VALUES
('Trail Pro 29', 'Montaña', 'Orbea', 'Laufey H30', NULL, 'Bicicleta de montaña con ruedas de 29 pulgadas, lista para senderos exigentes.', 5899000, 6, '/uploads/productos/1796149937346-164413014.jpg'),
('Summit Trail 29', 'Montaña', 'Trek', 'Marlin 8', NULL, 'Montañera ágil con suspensión delantera y transmisión para ascensos exigentes.', 4799000, 5, '/uploads/productos/1796149818935-915732385.jpg'),
('Rock Explorer', 'Montaña', 'GW', 'Rockhopper', NULL, 'Bicicleta versátil para iniciarte en senderos y recorridos de montaña.', 3999000, 8, '/uploads/productos/1796149991359-539286648.jpg'),
('Aero Sprint 700', 'Ruta', 'Giant', 'Contend AR', NULL, 'Bicicleta de ruta ligera para velocidad, entrenamiento y largas distancias.', 6499000, 5, '/uploads/productos/1796155629450-917969068.jpg'),
('Endurance Carbon', 'Ruta', 'Scott', 'Addict', NULL, 'Ruta de carbono para recorridos largos con una posición cómoda y eficiente.', 8999000, 3, '/uploads/productos/1796151962770-760309146.jpg'),
('Velocity 700C', 'Ruta', 'Spiro', 'Scultura', NULL, 'Bicicleta de ruta equilibrada para entrenar y alcanzar mayor velocidad.', 5599000, 6, '/uploads/productos/1796155687223-748885279.png'),
('Explorer GRX', 'Gravel', 'Cannondale', 'Topstone', NULL, 'Versatilidad para carretera y caminos destapados con transmisión de amplio rango.', 7199000, 4, '/uploads/productos/1796152320777-142378333.jpg'),
('Terra Adventure', 'Gravel', 'Canyon', 'Grizl 6', NULL, 'Gravel preparada para escapadas largas y terrenos mixtos.', 6799000, 4, '/uploads/productos/1796152174174-30575142.jpg'),
('Allroad 700', 'Gravel', 'Spiro', 'Revolt', NULL, 'Bicicleta de gravel estable para explorar sin límites.', 6299000, 5, '/uploads/productos/1796153273500-673094298.png'),
('Street Rider 20', 'BMX', 'Mongoose', 'Legion L20', NULL, 'BMX resistente para trucos, pista y recorridos urbanos.', 1899000, 8, '/uploads/productos/1796152448194-74610013.jpg'),
('Freestyle Core', 'BMX', 'Haro', 'Downtown', NULL, 'BMX compacta y durable para park, street y trucos.', 1699000, 7, '/uploads/productos/1796152392938-69319748.jpg'),
('Park Session 20', 'BMX', 'GW', 'Slammer', NULL, 'Bicicleta BMX diseñada para saltos y sesiones en pista.', 2199000, 4, '/uploads/productos/1796149574877-571838126.jpg'),
('City Move', 'Urbanas', 'Trek', 'FX 2', NULL, 'Bicicleta urbana cómoda para tus trayectos diarios.', 3399000, 7, '/uploads/productos/1796152865507-222394030.jpg'),
('Metro Comfort', 'Urbanas', 'Cannondale', 'Quick 4', NULL, 'Bicicleta urbana ligera y cómoda para moverte por la ciudad.', 2999000, 8, '/uploads/productos/1796152921453-379949229.jpg'),
('Daily Ride', 'Urbanas', 'Specialized', 'Sirrus 2.0', NULL, 'Modelo urbano confiable para trayectos diarios y fines de semana.', 3599000, 5, '/uploads/productos/1796155517823-370620445.jpg'),
('E-Ride 500', 'Eléctricas', 'Specialized', 'Turbo Vado', NULL, 'Bicicleta eléctrica con asistencia al pedaleo para llegar más lejos.', 10999000, 3, '/uploads/productos/1796155452657-879710879.jpg'),
('Urban E-Motion', 'Eléctricas', 'Giant', 'Explore E+', NULL, 'Eléctrica urbana con asistencia suave y autonomía para todo el día.', 9499000, 4, '/uploads/productos/1796155471457-123928075.jpg'),
('Trail E-Power', 'Eléctricas', 'Trek', 'Powerfly', NULL, 'Bicicleta eléctrica para superar subidas y rutas de montaña.', 12499000, 2, '/uploads/productos/1796149542653-38183337.png'),
('Casco Urban Shield', 'Accesorios', 'Bell', 'Local', 'Cascos', 'Casco ligero con ajuste cómodo para ciclismo urbano y recreativo.', 249900, 15, '/uploads/productos/1796149508650-334400452.jpg'),
('Guantes Trail Grip', 'Accesorios', 'Fox', 'Ranger', 'Guantes', 'Guantes con agarre seguro y protección para tus rutas.', 119900, 20, '/uploads/productos/1796153224912-242842222.jpg'),
('Inflador Compacto Air', 'Accesorios', 'Topeak', 'Pocket Rocket', 'Infladores', 'Inflador portátil y ligero para llevar siempre en tus recorridos.', 89900, 18, '/uploads/productos/1796153213494-656185166.jpg');

INSERT INTO marcas (nombre)
SELECT DISTINCT marca FROM semilla_catalogo
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO productos (nombre, descripcion, id_categoria, id_marca, modelo, tipo_accesorio, precio, stock)
SELECT s.nombre, s.descripcion, c.id_categoria, m.id_marca, s.modelo, s.tipo_accesorio, s.precio, s.stock
FROM semilla_catalogo s
JOIN categorias c ON c.nombre = s.categoria
JOIN marcas m ON m.nombre = s.marca
LEFT JOIN productos p ON p.nombre = s.nombre AND p.id_categoria = c.id_categoria
WHERE p.id_producto IS NULL;

INSERT IGNORE INTO producto_imagenes (id_producto, url_imagen, es_principal, orden)
SELECT p.id_producto, s.url_imagen, 1, 0
FROM semilla_catalogo s
JOIN categorias c ON c.nombre = s.categoria
JOIN productos p ON p.nombre = s.nombre AND p.id_categoria = c.id_categoria;

DROP TEMPORARY TABLE semilla_catalogo;
COMMIT;
