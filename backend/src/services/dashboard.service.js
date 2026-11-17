const pool = require('../config/db');
const AppError = require('../utils/AppError');

function validateDate(value, field) {
    if (!value) return '';
    if (typeof value !== 'string') throw new AppError(`La fecha ${field} debe ser un solo valor`, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError(`La fecha ${field} debe usar formato AAAA-MM-DD`, 400);
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        throw new AppError(`La fecha ${field} no es válida`, 400);
    }
    return value;
}

function buildFilters({ desde, hasta, categoria }) {
    const start = validateDate(desde, 'inicial');
    const end = validateDate(hasta, 'final');
    if (start && end && start > end) throw new AppError('La fecha inicial no puede ser posterior a la final', 400);
    const category = String(categoria || '').trim().slice(0, 100);
    const conditions = ["ve.estado = 'pagado_simulado'"];
    const values = [];
    if (start) { conditions.push('ve.created_at >= ?'); values.push(`${start} 00:00:00`); }
    if (end) { conditions.push('ve.created_at < DATE_ADD(?, INTERVAL 1 DAY)'); values.push(`${end} 00:00:00`); }
    if (category) { conditions.push('ca.nombre = ?'); values.push(category); }
    return { where: conditions.join(' AND '), values };
}

async function getDashboard(filters = {}) {
    const { where, values } = buildFilters(filters);
    const [metricRows] = await pool.execute(
        `SELECT COALESCE(SUM(dv.precio_unitario * dv.cantidad), 0) AS totalVentas,
                COUNT(DISTINCT ve.id_venta) AS cantidadVentas
         FROM ventas ve
         JOIN detalles_venta dv ON dv.id_venta = ve.id_venta
         JOIN productos pr ON pr.id_producto = dv.id_producto
         JOIN categorias ca ON ca.id_categoria = pr.id_categoria
         WHERE ${where}`,
        values
    );
    const [topProducts] = await pool.execute(
        `SELECT dv.id_producto, dv.nombre_producto,
                SUM(dv.cantidad) AS unidadesVendidas,
                SUM(dv.precio_unitario * dv.cantidad) AS ventas
         FROM detalles_venta dv
         JOIN ventas ve ON ve.id_venta = dv.id_venta
         JOIN productos pr ON pr.id_producto = dv.id_producto
         JOIN categorias ca ON ca.id_categoria = pr.id_categoria
         WHERE ${where}
         GROUP BY dv.id_producto, dv.nombre_producto
         ORDER BY unidadesVendidas DESC, ventas DESC
         LIMIT 5`,
        values
    );
    const [[{ clientesActivos }]] = await pool.execute(
        "SELECT COUNT(*) AS clientesActivos FROM usuarios WHERE rol = 'cliente' AND activo = 1"
    );
    return {
        totalVentas: Number(metricRows[0].totalVentas).toFixed(2),
        cantidadVentas: Number(metricRows[0].cantidadVentas),
        clientesActivos: Number(clientesActivos),
        productosMasVendidos: topProducts.map((item) => ({
            ...item,
            unidadesVendidas: Number(item.unidadesVendidas),
            ventas: Number(item.ventas).toFixed(2)
        }))
    };
}

module.exports = { getDashboard };
