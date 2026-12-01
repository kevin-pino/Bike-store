import { api } from './api';

function cartKey(userId) {
    return `bikestore_cart_${userId}`;
}

function readItems(userId) {
    if (!userId) return [];
    try {
        const value = sessionStorage.getItem(cartKey(userId));
        const items = value ? JSON.parse(value) : [];
        return Array.isArray(items) ? items : [];
    } catch {
        return [];
    }
}

function saveItems(userId, items) {
    if (!userId) return;
    const key = cartKey(userId);
    if (items.length) sessionStorage.setItem(key, JSON.stringify(items));
    else sessionStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent('bikestore:cart-updated', { detail: { userId } }));
}

export function getCarrito(userId) {
    const items = readItems(userId).map((item) => ({
        ...item,
        precio: Number(item.precio).toFixed(2),
        cantidad: Number(item.cantidad),
        subtotal: (Number(item.precio) * Number(item.cantidad)).toFixed(2)
    }));
    const total = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
    return { items, total: total.toFixed(2) };
}

export function agregarAlCarrito(userId, producto, cantidad = 1) {
    const items = readItems(userId);
    const existente = items.find((item) => item.id_producto === producto.id_producto);
    const cantidadTotal = Number(existente?.cantidad || 0) + Number(cantidad);
    if (!producto.activo || cantidadTotal > Number(producto.stock)) {
        throw new Error(`No hay existencias suficientes de ${producto.nombre}.`);
    }
    const snapshot = {
        id_producto: Number(producto.id_producto),
        nombre: producto.nombre,
        categoria: producto.categoria,
        precio: Number(producto.precio),
        imagen: producto.imagen || null,
        stock: Number(producto.stock),
        activo: Boolean(producto.activo),
        cantidad: cantidadTotal
    };
    saveItems(userId, existente
        ? items.map((item) => item.id_producto === snapshot.id_producto ? snapshot : item)
        : [...items, snapshot]);
}

export function actualizarCantidadCarrito(userId, idProducto, cantidad) {
    const items = readItems(userId);
    const actual = items.find((item) => item.id_producto === Number(idProducto));
    if (!actual) throw new Error('El producto ya no está en el carrito.');
    const nuevaCantidad = Number(cantidad);
    if (!Number.isInteger(nuevaCantidad) || nuevaCantidad < 1 || nuevaCantidad > Number(actual.stock)) {
        throw new Error(`La cantidad no es válida. Hay ${actual.stock} unidades disponibles.`);
    }
    saveItems(userId, items.map((item) => item.id_producto === actual.id_producto ? { ...item, cantidad: nuevaCantidad } : item));
}

export function quitarDelCarrito(userId, idProducto) {
    saveItems(userId, readItems(userId).filter((item) => item.id_producto !== Number(idProducto)));
}

export function quitarProductosComprados(userId, ids) {
    const idsComprados = new Set(ids.map(Number));
    saveItems(userId, readItems(userId).filter((item) => !idsComprados.has(item.id_producto)));
}

export function finalizarCompra(datos) {
    return api('/pedidos/checkout', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}
