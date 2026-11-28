import { SERVER_URL } from '../config/env';

export function urlImagen(url) {
    if (!url) return null;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith('/uploads/')) return `${SERVER_URL}${url}`;
    return `${SERVER_URL}/uploads/productos/${url}`;
}

export function formatoPrecio(valor) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(Number(valor) || 0);
}
