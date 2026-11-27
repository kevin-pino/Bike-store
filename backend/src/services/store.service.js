const pool = require('../config/db');
const AppError = require('../utils/AppError');

async function getCategorias() {
    const [rows] = await pool.execute('SELECT id_categoria, nombre, descripcion, activo FROM categorias WHERE activo = 1 ORDER BY id_categoria');
    return rows;
}

async function guardarCategoria(data, id = null) {
    const nombre = String(data.nombre || '').trim();
    if (!nombre) throw new AppError('El nombre de la categoría es obligatorio', 400);
    if (id) {
        const [result] = await pool.execute('UPDATE categorias SET nombre = ?, descripcion = ? WHERE id_categoria = ?', [nombre, String(data.descripcion || '').trim() || null, id]);
        if (!result.affectedRows) throw new AppError('Categoría no encontrada', 404);
        return;
    }
    await pool.execute('INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)', [nombre, String(data.descripcion || '').trim() || null]);
}

async function eliminarCategoria(id) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [categorias] = await connection.execute('SELECT id_categoria FROM categorias WHERE id_categoria = ? FOR UPDATE', [id]);
        if (!categorias.length) throw new AppError('Categoría no encontrada', 404);
        const [productos] = await connection.execute('SELECT COUNT(*) AS total FROM productos WHERE id_categoria = ?', [id]);
        if (Number(productos[0].total) > 0) throw new AppError('No se puede eliminar esta categoría porque tiene productos asociados. Cambia esos productos a otra categoría primero.', 409);
        const [banners] = await connection.execute("SELECT archivo FROM banners WHERE tipo = 'categoria' AND id_categoria = ? AND archivo IS NOT NULL", [id]);
        await connection.execute('DELETE FROM categorias WHERE id_categoria = ?', [id]);
        await connection.commit();
        return banners.map((banner) => banner.archivo);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function listarBanners(tipo, idCategoria) {
    const conditions = ['b.activo = 1'];
    const values = [];
    if (tipo) { conditions.push('b.tipo = ?'); values.push(tipo); }
    if (idCategoria) { conditions.push('b.id_categoria = ?'); values.push(idCategoria); }
    const [rows] = await pool.execute(`SELECT b.*, c.nombre AS categoria FROM banners b LEFT JOIN categorias c ON c.id_categoria = b.id_categoria WHERE ${conditions.join(' AND ')} ORDER BY b.orden, b.id_banner`, values);
    return rows;
}

async function listarBannersAdmin() {
    const [rows] = await pool.execute('SELECT b.*, c.nombre AS categoria FROM banners b LEFT JOIN categorias c ON c.id_categoria = b.id_categoria ORDER BY b.tipo, b.orden, b.id_banner');
    return rows;
}

async function guardarBanner(data, archivo, id = null) {
    const tipo = data.tipo === 'categoria' ? 'categoria' : 'inicio';
    const idCategoria = tipo === 'categoria' ? Number(data.id_categoria) : null;
    if (!String(data.titulo || '').trim()) throw new AppError('El título del banner es obligatorio', 400);
    if (tipo === 'categoria' && !Number.isSafeInteger(idCategoria)) throw new AppError('Selecciona una categoría', 400);
    if (id) {
        const [current] = await pool.execute('SELECT archivo FROM banners WHERE id_banner = ?', [id]);
        if (!current.length) throw new AppError('Banner no encontrado', 404);
        const archivoActualizado = data.eliminar_imagen === 'true' ? null : (archivo || current[0].archivo);
        await pool.execute('UPDATE banners SET tipo = ?, id_categoria = ?, titulo = ?, subtitulo = ?, archivo = ?, orden = ?, activo = ? WHERE id_banner = ?', [tipo, idCategoria, String(data.titulo).trim(), String(data.subtitulo || '').trim() || null, archivoActualizado, Number(data.orden) || 0, data.activo === 'false' ? 0 : 1, id]);
        return current[0].archivo;
    }
    await pool.execute('INSERT INTO banners (tipo, id_categoria, titulo, subtitulo, archivo, orden) VALUES (?, ?, ?, ?, ?, ?)', [tipo, idCategoria, String(data.titulo).trim(), String(data.subtitulo || '').trim() || null, archivo || null, Number(data.orden) || 0]);
}

async function eliminarBanner(id) {
    const [result] = await pool.execute('DELETE FROM banners WHERE id_banner = ?', [id]);
    if (!result.affectedRows) throw new AppError('Banner no encontrado', 404);
}

async function getFavoritos(idUsuario) {
    const [rows] = await pool.execute('SELECT p.id_producto FROM favoritos f JOIN productos p ON p.id_producto = f.id_producto WHERE f.id_usuario = ? AND p.activo = 1', [idUsuario]);
    return rows.map((row) => Number(row.id_producto));
}

async function guardarFavorito(idUsuario, idProducto, guardar) {
    if (guardar) {
        const [products] = await pool.execute('SELECT id_producto FROM productos WHERE id_producto = ? AND activo = 1', [idProducto]);
        if (!products.length) throw new AppError('Producto no disponible', 404);
        await pool.execute('INSERT IGNORE INTO favoritos (id_usuario, id_producto) VALUES (?, ?)', [idUsuario, idProducto]);
    } else {
        await pool.execute('DELETE FROM favoritos WHERE id_usuario = ? AND id_producto = ?', [idUsuario, idProducto]);
    }
}

module.exports = { getCategorias, guardarCategoria, eliminarCategoria, listarBanners, listarBannersAdmin, guardarBanner, eliminarBanner, getFavoritos, guardarFavorito };
