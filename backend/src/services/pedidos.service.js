const crypto = require('crypto');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

function validarCheckout({ direccion, ciudad, titularCuenta, referenciaCuenta, productos } = {}) {
    const valores = { direccion, ciudad, titularCuenta, referenciaCuenta };
    for (const [campo, valor] of Object.entries(valores)) {
        if (typeof valor !== 'string' || !valor.trim()) {
            throw new AppError(`El campo ${campo} es obligatorio`, 400);
        }
    }
    if (direccion.trim().length > 250 || ciudad.trim().length > 100 ||
        titularCuenta.trim().length > 100 || referenciaCuenta.trim().length > 40) {
        throw new AppError('Uno de los datos excede la longitud permitida', 400);
    }
    if (!Array.isArray(productos) || !productos.length) throw new AppError('Selecciona al menos un producto para comprar', 400);
    const productosNormalizados = productos.map(({ id_producto, cantidad } = {}) => ({
        id_producto: Number(id_producto),
        cantidad: Number(cantidad)
    }));
    if (productosNormalizados.some((item) => !Number.isSafeInteger(item.id_producto) || item.id_producto < 1 ||
        !Number.isSafeInteger(item.cantidad) || item.cantidad < 1)) {
        throw new AppError('Uno o más productos o cantidades no son válidos', 400);
    }
    const ids = productosNormalizados.map((item) => item.id_producto);
    if (new Set(ids).size !== ids.length) throw new AppError('La selección contiene productos repetidos', 400);
    return productosNormalizados;
}

async function finalizarCompra(idUsuario, datos) {
    const productosSolicitados = validarCheckout(datos);
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const placeholders = productosSolicitados.map(() => '?').join(', ');
        const [items] = await connection.execute(
            `SELECT id_producto, nombre, precio, stock, activo
             FROM productos
             WHERE id_producto IN (${placeholders})
             FOR UPDATE`,
            productosSolicitados.map((item) => item.id_producto)
        );
        if (!items.length) throw new AppError('No se recibieron productos válidos para la compra', 400);
        if (items.length !== productosSolicitados.length) {
            throw new AppError('Uno o más productos ya no están disponibles en el catálogo', 409);
        }

        const cantidadPorId = new Map(productosSolicitados.map((item) => [item.id_producto, item.cantidad]));
        let totalCentavos = 0;
        const lineas = items.map((producto) => {
            const item = { ...producto, cantidad: cantidadPorId.get(producto.id_producto) };
            if (!item.activo) throw new AppError(`El producto ${item.nombre} ya no está disponible`, 409);
            if (item.cantidad > item.stock) throw new AppError(`No hay existencias suficientes de ${item.nombre}`, 409);
            const precioCentavos = Math.round(Number(item.precio) * 100);
            const subtotalCentavos = precioCentavos * item.cantidad;
            totalCentavos += subtotalCentavos;
            return { ...item, precioCentavos, subtotalCentavos };
        });

        const numeroPedido = `BS-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const total = (totalCentavos / 100).toFixed(2);
        const [venta] = await connection.execute(
            `INSERT INTO ventas (numero_venta, id_usuario, estado, total, direccion_envio, ciudad)
             VALUES (?, ?, 'confirmada', ?, ?, ?)`,
            [numeroPedido, idUsuario, total, datos.direccion.trim(), datos.ciudad.trim()]
        );
        await connection.execute(
            `INSERT INTO pagos (id_venta, monto, medio_pago, estado_pago, fecha_pago)
             VALUES (?, ?, 'PAGO_SIMULADO', 'aprobado', CURRENT_TIMESTAMP)`,
            [venta.insertId, total]
        );

        for (const item of lineas) {
            await connection.execute(
                `INSERT INTO detalles_venta
                    (id_venta, id_producto, nombre_producto, precio_unitario, cantidad)
                 VALUES (?, ?, ?, ?, ?)`,
                [venta.insertId, item.id_producto, item.nombre, (item.precioCentavos / 100).toFixed(2), item.cantidad]
            );
            const [result] = await connection.execute(
                'UPDATE productos SET stock = stock - ? WHERE id_producto = ? AND activo = 1 AND stock >= ?',
                [item.cantidad, item.id_producto, item.cantidad]
            );
            if (!result.affectedRows) throw new AppError(`No hay existencias suficientes de ${item.nombre}`, 409);
        }

        await connection.commit();
        return {
            id_venta: venta.insertId,
            numeroPedido: numeroPedido,
            estado: 'confirmada',
            total,
            mensaje: 'Pago simulado procesado correctamente',
            productos: lineas.map((item) => ({
                id_producto: item.id_producto,
                nombre: item.nombre,
                precio: (item.precioCentavos / 100).toFixed(2),
                cantidad: item.cantidad,
                subtotal: (item.subtotalCentavos / 100).toFixed(2)
            }))
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function getMisPedidos(idUsuario) {
    const [rows] = await pool.execute(
        `SELECT ve.id_venta AS id_pedido, ve.numero_venta AS numero_pedido, ve.estado, ve.total,
                ve.direccion_envio, ve.ciudad, ve.created_at,
                dv.id_detalle, dv.id_producto, dv.nombre_producto,
                dv.precio_unitario, dv.cantidad,
                (dv.precio_unitario * dv.cantidad) AS subtotal
         FROM ventas ve
         LEFT JOIN detalles_venta dv ON dv.id_venta = ve.id_venta
         WHERE ve.id_usuario = ?
         ORDER BY ve.created_at DESC, dv.id_detalle ASC`,
        [idUsuario]
    );

    const pedidos = new Map();
    for (const row of rows) {
        let pedido = pedidos.get(row.id_pedido);
        if (!pedido) {
            pedido = {
                id_pedido: row.id_pedido,
                numero_pedido: row.numero_pedido,
                estado: row.estado,
                total: Number(row.total).toFixed(2),
                direccion_envio: row.direccion_envio,
                ciudad: row.ciudad,
                created_at: row.created_at,
                productos: [],
                pagos: []
            };
            pedidos.set(row.id_pedido, pedido);
        }
        if (row.id_detalle !== null) {
            pedido.productos.push({
                id_producto: row.id_producto,
                nombre: row.nombre_producto,
                precio_unitario: Number(row.precio_unitario).toFixed(2),
                cantidad: Number(row.cantidad),
                subtotal: Number(row.subtotal).toFixed(2)
            });
        }
    }
    const idsPedidos = [...pedidos.keys()];
    if (idsPedidos.length) {
        const placeholders = idsPedidos.map(() => '?').join(', ');
        const [payments] = await pool.execute(
            `SELECT id_pago, id_venta, monto, medio_pago, estado_pago, fecha_pago, referencia_transaccion, created_at
             FROM pagos WHERE id_venta IN (${placeholders}) ORDER BY created_at, id_pago`, idsPedidos
        );
        for (const payment of payments) {
            pedidos.get(payment.id_venta)?.pagos.push({
                id_pago: payment.id_pago,
                monto: Number(payment.monto).toFixed(2),
                medio_pago: payment.medio_pago,
                estado_pago: payment.estado_pago,
                fecha_pago: payment.fecha_pago,
                referencia_transaccion: payment.referencia_transaccion,
                created_at: payment.created_at
            });
        }
    }
    return [...pedidos.values()];
}

module.exports = { finalizarCompra, getMisPedidos };
