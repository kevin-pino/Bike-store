const path = require('path');
const pool = require('../src/config/db');

const catalog = [
    { nombre: 'Trail Pro 29', categoria: 'Montaña', marca: 'Orbea', modelo: 'Laufey H30', precio: 5899000, stock: 6, descripcion: 'Bicicleta de montaña con ruedas de 29 pulgadas, lista para senderos exigentes.', imagen: '1796149937346-164413014.jpg' },
    { nombre: 'Summit Trail 29', categoria: 'Montaña', marca: 'Trek', modelo: 'Marlin 8', precio: 4799000, stock: 5, descripcion: 'Montañera ágil con suspensión delantera y transmisión para ascensos exigentes.', imagen: '1796149818935-915732385.jpg' },
    { nombre: 'Rock Explorer', categoria: 'Montaña', marca: 'GW', modelo: 'Rockhopper', precio: 3999000, stock: 8, descripcion: 'Bicicleta versátil para iniciarte en senderos y recorridos de montaña.', imagen: '1796149991359-539286648.jpg' },
    { nombre: 'Aero Sprint 700', categoria: 'Ruta', marca: 'Giant', modelo: 'Contend AR', precio: 6499000, stock: 5, descripcion: 'Bicicleta de ruta ligera para velocidad, entrenamiento y largas distancias.', imagen: '1796155629450-917969068.jpg' },
    { nombre: 'Endurance Carbon', categoria: 'Ruta', marca: 'Scott', modelo: 'Addict', precio: 8999000, stock: 3, descripcion: 'Ruta de carbono para recorridos largos con una posición cómoda y eficiente.', imagen: '1796151962770-760309146.jpg' },
    { nombre: 'Velocity 700C', categoria: 'Ruta', marca: 'Spiro', modelo: 'Scultura', precio: 5599000, stock: 6, descripcion: 'Bicicleta de ruta equilibrada para entrenar y alcanzar mayor velocidad.', imagen: '1796155687223-748885279.png' },
    { nombre: 'Explorer GRX', categoria: 'Gravel', marca: 'Cannondale', modelo: 'Topstone', precio: 7199000, stock: 4, descripcion: 'Versatilidad para carretera y caminos destapados con transmisión de amplio rango.', imagen: '1796152320777-142378333.jpg' },
    { nombre: 'Terra Adventure', categoria: 'Gravel', marca: 'Canyon', modelo: 'Grizl 6', precio: 6799000, stock: 4, descripcion: 'Gravel preparada para escapadas largas y terrenos mixtos.', imagen: '1796152174174-30575142.jpg' },
    { nombre: 'Allroad 700', categoria: 'Gravel', marca: 'Spiro', modelo: 'Revolt', precio: 6299000, stock: 5, descripcion: 'Bicicleta de gravel estable para explorar sin límites.', imagen: '1796153273500-673094298.png' },
    { nombre: 'Street Rider 20', categoria: 'BMX', marca: 'Mongoose', modelo: 'Legion L20', precio: 1899000, stock: 8, descripcion: 'BMX resistente para trucos, pista y recorridos urbanos.', imagen: '1796152448194-74610013.jpg' },
    { nombre: 'Freestyle Core', categoria: 'BMX', marca: 'Haro', modelo: 'Downtown', precio: 1699000, stock: 7, descripcion: 'BMX compacta y durable para park, street y trucos.', imagen: '1796152392938-69319748.jpg' },
    { nombre: 'Park Session 20', categoria: 'BMX', marca: 'GW', modelo: 'Slammer', precio: 2199000, stock: 4, descripcion: 'Bicicleta BMX diseñada para saltos y sesiones en pista.', imagen: '1796149574877-571838126.jpg' },
    { nombre: 'City Move', categoria: 'Urbanas', marca: 'Trek', modelo: 'FX 2', precio: 3399000, stock: 7, descripcion: 'Bicicleta urbana cómoda para tus trayectos diarios.', imagen: '1796152865507-222394030.jpg' },
    { nombre: 'Metro Comfort', categoria: 'Urbanas', marca: 'Cannondale', modelo: 'Quick 4', precio: 2999000, stock: 8, descripcion: 'Bicicleta urbana ligera y cómoda para moverte por la ciudad.', imagen: '1796152921453-379949229.jpg' },
    { nombre: 'Daily Ride', categoria: 'Urbanas', marca: 'Specialized', modelo: 'Sirrus 2.0', precio: 3599000, stock: 5, descripcion: 'Modelo urbano confiable para trayectos diarios y fines de semana.', imagen: '1796155517823-370620445.jpg' },
    { nombre: 'E-Ride 500', categoria: 'Eléctricas', marca: 'Specialized', modelo: 'Turbo Vado', precio: 10999000, stock: 3, descripcion: 'Bicicleta eléctrica con asistencia al pedaleo para llegar más lejos.', imagen: '1796155452657-879710879.jpg' },
    { nombre: 'Urban E-Motion', categoria: 'Eléctricas', marca: 'Giant', modelo: 'Explore E+', precio: 9499000, stock: 4, descripcion: 'Eléctrica urbana con asistencia suave y autonomía para todo el día.', imagen: '1796155471457-123928075.jpg' },
    { nombre: 'Trail E-Power', categoria: 'Eléctricas', marca: 'Trek', modelo: 'Powerfly', precio: 12499000, stock: 2, descripcion: 'Bicicleta eléctrica para superar subidas y rutas de montaña.', imagen: '1796149542653-38183337.png' },
    { nombre: 'Casco Urban Shield', categoria: 'Accesorios', marca: 'Bell', modelo: 'Local', tipo_accesorio: 'Cascos', precio: 249900, stock: 15, descripcion: 'Casco ligero con ajuste cómodo para ciclismo urbano y recreativo.', imagen: '1796149508650-334400452.jpg' },
    { nombre: 'Guantes Trail Grip', categoria: 'Accesorios', marca: 'Fox', modelo: 'Ranger', tipo_accesorio: 'Guantes', precio: 119900, stock: 20, descripcion: 'Guantes con agarre seguro y protección para tus rutas.', imagen: '1796153224912-242842222.jpg' },
    { nombre: 'Inflador Compacto Air', categoria: 'Accesorios', marca: 'Topeak', modelo: 'Pocket Rocket', tipo_accesorio: 'Infladores', precio: 89900, stock: 18, descripcion: 'Inflador portátil y ligero para llevar siempre en tus recorridos.', imagen: '1796153213494-656185166.jpg' }
];

function getImageUrl(product) {
    const file = path.join(__dirname, '..', 'uploads', 'productos', product.imagen);
    if (!require('fs').existsSync(file)) throw new Error(`Falta la imagen del producto: ${product.imagen}`);
    return `/uploads/productos/${product.imagen}`;
}

async function getOrCreateBrand(connection, name) {
    const [result] = await connection.execute(
        `INSERT INTO marcas (nombre) VALUES (?)
         ON DUPLICATE KEY UPDATE id_marca = LAST_INSERT_ID(id_marca)`, [name]
    );
    return result.insertId;
}

async function seedProduct(connection, product) {
    const [existing] = await connection.execute(
        `SELECT p.id_producto FROM productos p JOIN categorias c ON c.id_categoria = p.id_categoria
         WHERE p.nombre = ? AND c.nombre = ? LIMIT 1`, [product.nombre, product.categoria]
    );
    if (existing.length) return false;
    const [[category]] = await connection.execute('SELECT id_categoria FROM categorias WHERE nombre = ? AND activo = 1', [product.categoria]);
    if (!category) throw new Error(`No existe una categoría activa llamada ${product.categoria}`);
    const brandId = await getOrCreateBrand(connection, product.marca);
    const [result] = await connection.execute(
        `INSERT INTO productos (nombre, descripcion, id_categoria, id_marca, modelo, tipo_accesorio, precio, stock)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [product.nombre, product.descripcion, category.id_categoria, brandId, product.modelo, product.tipo_accesorio || null, product.precio, product.stock]
    );
    await connection.execute('INSERT INTO producto_imagenes (id_producto, url_imagen, es_principal, orden) VALUES (?, ?, 1, 0)', [result.insertId, getImageUrl(product)]);
    return true;
}

async function main() {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        let created = 0;
        for (const product of catalog) if (await seedProduct(connection, product)) created += 1;
        await connection.commit();
        console.log(`Catálogo inicial listo: ${created} producto(s) creado(s), ${catalog.length - created} ya existían.`);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
        await pool.end();
    }
}

main().catch((error) => { console.error(`No se pudo crear el catálogo inicial: ${error.message}`); process.exitCode = 1; });
