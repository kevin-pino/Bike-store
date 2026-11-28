const pool = require('../config/db');
const AppError = require('../utils/AppError');
const bannersFile = require('./banners-file.service');

async function getCategorias() {
    const [rows] = await pool.execute('SELECT id_categoria, nombre, descripcion, url_imagen, activo FROM categorias WHERE activo = 1 ORDER BY id_categoria');
    return rows;
}

async function guardarCategoria(data, archivo, id = null) {
    const nombre = String(data.nombre || '').trim();
    if (!nombre) throw new AppError('El nombre de la categoría es obligatorio', 400);
    if (id) {
        const [actual] = await pool.execute('SELECT url_imagen FROM categorias WHERE id_categoria = ?', [id]);
        if (!actual.length) throw new AppError('Categoría no encontrada', 404);
        const urlImagen = data.eliminar_imagen === 'true' ? null : archivo ? `/uploads/categorias/${archivo}` : actual[0].url_imagen;
        const [result] = await pool.execute('UPDATE categorias SET nombre = ?, descripcion = ?, url_imagen = ? WHERE id_categoria = ?', [nombre, String(data.descripcion || '').trim() || null, urlImagen, id]);
        if (!result.affectedRows) throw new AppError('Categoría no encontrada', 404);
        return archivo || data.eliminar_imagen === 'true' ? actual[0].url_imagen : null;
    }
    await pool.execute('INSERT INTO categorias (nombre, descripcion, url_imagen) VALUES (?, ?, ?)', [nombre, String(data.descripcion || '').trim() || null, archivo ? `/uploads/categorias/${archivo}` : null]);
    return null;
}

async function eliminarCategoria(id) {
    const connection = await pool.getConnection();
    let bannersEliminados = [];
    let urlImagen = null;
    try {
        await connection.beginTransaction();
        const [categorias] = await connection.execute('SELECT id_categoria, url_imagen FROM categorias WHERE id_categoria = ? FOR UPDATE', [id]);
        if (!categorias.length) throw new AppError('Categoría no encontrada', 404);
        urlImagen = categorias[0].url_imagen;
        const [productos] = await connection.execute('SELECT COUNT(*) AS total FROM productos WHERE id_categoria = ?', [id]);
        if (Number(productos[0].total) > 0) throw new AppError('No se puede eliminar esta categoría porque tiene productos asociados. Cambia esos productos a otra categoría primero.', 409);
        bannersEliminados = await bannersFile.eliminarPorCategoria(id);
        await connection.execute('DELETE FROM categorias WHERE id_categoria = ?', [id]);
        await connection.commit();
        return { banners: bannersEliminados.map((banner) => banner.url_imagen).filter(Boolean), url_imagen: urlImagen };
    } catch (error) {
        await connection.rollback();
        await bannersFile.restaurar(bannersEliminados);
        throw error;
    } finally {
        connection.release();
    }
}

async function listarBanners(tipo, idCategoria) {
    const banners = await bannersFile.readAll();
    const [categories] = await pool.execute('SELECT id_categoria, nombre FROM categorias');
    const categoryNames = new Map(categories.map((category) => [Number(category.id_categoria), category.nombre]));
    return banners
        .filter((banner) => Number(banner.activo) === 1)
        .filter((banner) => !tipo || banner.tipo === tipo)
        .filter((banner) => !idCategoria || Number(banner.id_categoria) === Number(idCategoria))
        .map((banner) => ({ ...banner, categoria: categoryNames.get(Number(banner.id_categoria)) || null }))
        .sort((a, b) => Number(a.orden) - Number(b.orden) || Number(a.id_banner) - Number(b.id_banner));
}

async function listarBannersAdmin() {
    const banners = await bannersFile.readAll();
    const [categories] = await pool.execute('SELECT id_categoria, nombre FROM categorias');
    const categoryNames = new Map(categories.map((category) => [Number(category.id_categoria), category.nombre]));
    return banners
        .map((banner) => ({ ...banner, categoria: categoryNames.get(Number(banner.id_categoria)) || null }))
        .sort((a, b) => a.tipo.localeCompare(b.tipo) || Number(a.orden) - Number(b.orden) || Number(a.id_banner) - Number(b.id_banner));
}

async function guardarBanner(data, archivo, id = null) {
    const tipo = data.tipo === 'categoria' ? 'categoria' : 'inicio';
    const idCategoria = tipo === 'categoria' ? Number(data.id_categoria) : null;
    if (!String(data.titulo || '').trim()) throw new AppError('El título del banner es obligatorio', 400);
    if (tipo === 'categoria') {
        if (!Number.isSafeInteger(idCategoria) || idCategoria < 1) throw new AppError('Selecciona una categoría', 400);
        const [categories] = await pool.execute('SELECT id_categoria FROM categorias WHERE id_categoria = ? AND activo = 1', [idCategoria]);
        if (!categories.length) throw new AppError('Selecciona una categoría existente y activa', 400);
    }
    const orden = Number(data.orden || 0);
    if (!Number.isInteger(orden) || orden < 0 || orden > 65535) throw new AppError('El orden debe ser un entero entre 0 y 65535', 400);
    const fields = {
        tipo,
        id_categoria: idCategoria,
        titulo: String(data.titulo).trim(),
        subtitulo: String(data.subtitulo || '').trim() || null,
        orden,
        activo: data.activo === 'false' ? 0 : 1
    };
    if (id) {
        const { anterior } = await bannersFile.actualizar(id, (current) => ({
            ...fields,
            url_imagen: data.eliminar_imagen === 'true' ? null : (archivo ? `/uploads/banners/${archivo}` : current.url_imagen)
        }));
        return anterior.url_imagen;
    }
    await bannersFile.crear({ ...fields, url_imagen: archivo ? `/uploads/banners/${archivo}` : null });
}

async function eliminarBanner(id) {
    const banner = await bannersFile.eliminar(id);
    return banner.url_imagen;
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
