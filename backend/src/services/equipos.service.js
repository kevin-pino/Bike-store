const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { UPLOAD_DIR } = require('../middlewares/upload.middleware');

async function agregarImagenes(rows, executor = pool) {
    if (!rows.length) return rows;
    const ids = rows.map((row) => row.id_producto);
    const placeholders = ids.map(() => '?').join(', ');
    const [images] = await executor.execute(
        `SELECT id_imagen, id_producto, url_imagen, es_principal, orden FROM producto_imagenes
         WHERE id_producto IN (${placeholders}) ORDER BY es_principal DESC, orden, id_imagen`,
        ids
    );
    const byProduct = new Map(ids.map((id) => [id, []]));
    for (const image of images) {
        if (!image.es_principal) byProduct.get(image.id_producto)?.push(image);
    }
    return rows.map((row) => ({ ...row, imagenes: byProduct.get(row.id_producto) || [] }));
}

async function getOrCreateLookupId(connection, table, idColumn, nombre) {
    if (!nombre) return null;
    const [result] = await connection.execute(
        `INSERT INTO ${table} (nombre) VALUES (?)
         ON DUPLICATE KEY UPDATE ${idColumn} = LAST_INSERT_ID(${idColumn})`,
        [nombre]
    );
    return result.insertId;
}

async function getCategoriaId(connection, nombre) {
    const [rows] = await connection.execute(
        'SELECT id_categoria FROM categorias WHERE nombre = ? AND activo = 1',
        [String(nombre || '').trim()]
    );
    if (!rows.length) throw new AppError('Selecciona una categoría existente y activa', 400);
    return rows[0].id_categoria;
}

async function getProductoRows(executor, where = '', values = []) {
    return executor.execute(
        `SELECT p.*, c.nombre AS categoria, m.nombre AS marca, pi.url_imagen AS imagen
         FROM productos p
         JOIN categorias c ON c.id_categoria = p.id_categoria
         LEFT JOIN marcas m ON m.id_marca = p.id_marca
         LEFT JOIN producto_imagenes pi ON pi.id_producto = p.id_producto AND pi.es_principal = 1
         ${where}`,
        values
    );
}

async function borrarImagenSiExiste(imagen) {
    if (!imagen) return;
    const prefix = '/uploads/productos/';
    const filename = imagen.startsWith(prefix) ? imagen.slice(prefix.length) : imagen;
    if (!filename || path.basename(filename) !== filename || filename.includes('://')) return;
    try {
        await fs.unlink(path.join(UPLOAD_DIR, filename));
    } catch {
        // La imagen puede haber sido retirada previamente del disco.
    }
}

function validarProducto({ nombre, categoria, tipo_accesorio, precio, stock }) {
    if (!String(nombre || '').trim()) {
        throw new AppError('El nombre del producto es obligatorio', 400);
    }
    if (!String(categoria || '').trim()) {
        throw new AppError('La categoría del producto es obligatoria', 400);
    }
    if (String(categoria).trim() === 'Accesorios' && !String(tipo_accesorio || '').trim()) {
        throw new AppError('Selecciona el tipo de accesorio', 400);
    }
    const precioNumero = Number(precio);
    if (!Number.isFinite(precioNumero) || precioNumero < 0) {
        throw new AppError('El precio debe ser un número igual o mayor que cero', 400);
    }
    const stockNumero = Number(stock);
    if (!Number.isInteger(stockNumero) || stockNumero < 0) {
        throw new AppError('Las existencias deben ser un número entero igual o mayor que cero', 400);
    }
    return { precioNumero, stockNumero };
}

async function listProductos() {
    const [rows] = await getProductoRows(pool, 'WHERE p.activo = 1 ORDER BY p.id_producto DESC');
    return agregarImagenes(rows);
}

async function listTodosProductos() {
    const [rows] = await getProductoRows(pool, 'ORDER BY p.id_producto DESC');
    return agregarImagenes(rows);
}

async function getProductoById(id) {
    const [rows] = await getProductoRows(pool,
        'WHERE p.id_producto = ? AND p.activo = 1',
        [id]
    );
    if (!rows.length) throw new AppError('Producto no encontrado', 404);
    return (await agregarImagenes(rows))[0];
}

async function createProducto(data, imagen, imagenes = []) {
    const { precioNumero, stockNumero } = validarProducto(data);
    if (!imagen) throw new AppError('La imagen principal del producto es obligatoria', 400);
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const idCategoria = await getCategoriaId(connection, data.categoria);
        const idMarca = await getOrCreateLookupId(connection, 'marcas', 'id_marca', String(data.marca || '').trim());
        const [result] = await connection.execute(
            `INSERT INTO productos
                (nombre, descripcion, id_categoria, id_marca, modelo, tipo_accesorio, precio, stock)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                String(data.nombre).trim(),
                String(data.descripcion || '').trim() || null,
                idCategoria,
                idMarca,
                String(data.modelo || '').trim() || null,
                String(data.tipo_accesorio || '').trim() || null,
                precioNumero,
                stockNumero
            ]
        );
        if (imagen) {
            await connection.execute(
                'INSERT INTO producto_imagenes (id_producto, url_imagen, es_principal, orden) VALUES (?, ?, 1, 0)',
                [result.insertId, `/uploads/productos/${imagen}`]
            );
        }
        if (imagenes.length) {
            await connection.query(
                'INSERT INTO producto_imagenes (id_producto, url_imagen, es_principal, orden) VALUES ?',
                [imagenes.map((archivo, index) => [result.insertId, `/uploads/productos/${archivo.filename}`, 0, index + 1])]
            );
        }
        const [rows] = await getProductoRows(connection, 'WHERE p.id_producto = ?', [result.insertId]);
        const [product] = await agregarImagenes(rows, connection);
        await connection.commit();
        return product;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function updateProducto(id, data, imagen, imagenes = [], eliminarImagenPrincipal = false, imagenesEliminar = []) {
    const { precioNumero, stockNumero } = validarProducto(data);
    const connection = await pool.getConnection();
    let imagenAnterior;
    let imagenesAdicionalesEliminadas = [];
    try {
        await connection.beginTransaction();
        const [productExists] = await connection.execute('SELECT id_producto FROM productos WHERE id_producto = ? FOR UPDATE', [id]);
        if (!productExists.length) throw new AppError('Producto no encontrado', 404);
        const [actualRows] = await connection.execute(
            `SELECT pi.id_imagen, pi.url_imagen FROM producto_imagenes pi
             WHERE pi.id_producto = ? AND pi.es_principal = 1 FOR UPDATE`, [id]
        );

        imagenAnterior = actualRows[0]?.url_imagen || null;
        const idCategoria = await getCategoriaId(connection, data.categoria);
        const idMarca = await getOrCreateLookupId(connection, 'marcas', 'id_marca', String(data.marca || '').trim());
        await connection.execute(
            `UPDATE productos
             SET nombre = ?, descripcion = ?, id_categoria = ?, id_marca = ?, modelo = ?,
                 tipo_accesorio = ?, precio = ?, stock = ?
             WHERE id_producto = ?`,
            [
                String(data.nombre).trim(),
                String(data.descripcion || '').trim() || null,
                idCategoria,
                idMarca,
                String(data.modelo || '').trim() || null,
                String(data.tipo_accesorio || '').trim() || null,
                precioNumero,
                stockNumero,
                id
            ]
        );
        if (imagen || eliminarImagenPrincipal) {
            if (actualRows.length) {
                await connection.execute('DELETE FROM producto_imagenes WHERE id_imagen = ?', [actualRows[0].id_imagen]);
            }
            if (imagen) {
                await connection.execute(
                    'INSERT INTO producto_imagenes (id_producto, url_imagen, es_principal, orden) VALUES (?, ?, 1, 0)',
                    [id, `/uploads/productos/${imagen}`]
                );
            }
        }
        if (imagenes.length) {
            await connection.query(
                'INSERT INTO producto_imagenes (id_producto, url_imagen, es_principal, orden) VALUES ?',
                [imagenes.map((archivo, index) => [id, `/uploads/productos/${archivo.filename}`, 0, index + 1])]
            );
        }
        const idsEliminar = [...new Set(imagenesEliminar.map(Number).filter((idImagen) => Number.isSafeInteger(idImagen) && idImagen > 0))];
        if (idsEliminar.length) {
            const placeholders = idsEliminar.map(() => '?').join(', ');
            const [actuales] = await connection.execute(
                `SELECT id_imagen, url_imagen FROM producto_imagenes
                 WHERE id_producto = ? AND id_imagen IN (${placeholders}) FOR UPDATE`,
                [id, ...idsEliminar]
            );
            imagenesAdicionalesEliminadas = actuales.map((image) => image.url_imagen);
            await connection.execute(
                `DELETE FROM producto_imagenes
                 WHERE id_producto = ? AND id_imagen IN (${placeholders})`,
                [id, ...idsEliminar]
            );
        }
        const [primaryRows] = await connection.execute(
            'SELECT id_imagen FROM producto_imagenes WHERE id_producto = ? AND es_principal = 1 FOR UPDATE', [id]
        );
        if (!primaryRows.length) {
            const [galleryRows] = await connection.execute(
                'SELECT id_imagen FROM producto_imagenes WHERE id_producto = ? ORDER BY orden, id_imagen LIMIT 1 FOR UPDATE', [id]
            );
            if (!galleryRows.length) throw new AppError('El producto debe conservar una imagen principal', 400);
            await connection.execute('UPDATE producto_imagenes SET es_principal = 1 WHERE id_imagen = ?', [galleryRows[0].id_imagen]);
        }
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    if ((imagen || eliminarImagenPrincipal) && imagenAnterior && imagenAnterior !== imagen) {
        await borrarImagenSiExiste(imagenAnterior);
    }
    await Promise.all(imagenesAdicionalesEliminadas.map(borrarImagenSiExiste));
}

async function setProductoActivo(id, activo) {
    if (typeof activo !== 'boolean') {
        throw new AppError('El estado activo debe ser verdadero o falso', 400);
    }
    const [result] = await pool.execute(
        'UPDATE productos SET activo = ? WHERE id_producto = ?',
        [activo ? 1 : 0, id]
    );
    if (!result.affectedRows) throw new AppError('Producto no encontrado', 404);
}

module.exports = {
    listProductos,
    listTodosProductos,
    getProductoById,
    createProducto,
    updateProducto,
    setProductoActivo,
    borrarImagenSiExiste
};
