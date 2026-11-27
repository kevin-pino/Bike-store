import { api } from './api';

export function getCategorias() { return api('/store/categorias'); }
export function crearCategoria(data) { return api('/store/categorias', { method: 'POST', body: JSON.stringify(data) }); }
export function editarCategoria(id, data) { return api(`/store/categorias/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
export function eliminarCategoria(id) { return api(`/store/categorias/${id}`, { method: 'DELETE' }); }
export function getBanners(tipo, idCategoria) {
    const query = new URLSearchParams();
    if (tipo) query.set('tipo', tipo);
    if (idCategoria) query.set('id_categoria', idCategoria);
    const search = query.toString();
    return api(`/store/banners${search ? `?${search}` : ''}`);
}
export function getBannersAdmin() { return api('/store/banners/admin'); }
export function guardarBanner(data, id) {
    const body = new FormData();
    for (const key of ['tipo', 'id_categoria', 'titulo', 'subtitulo', 'orden', 'activo', 'eliminar_imagen']) body.append(key, data[key] ?? '');
    if (data.imagen) body.append('imagen', data.imagen);
    return api(`/store/banners${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body });
}
export function eliminarBanner(id) { return api(`/store/banners/${id}`, { method: 'DELETE' }); }
export function getFavoritos() { return api('/store/favoritos'); }
export function guardarFavorito(id, guardar) { return api(`/store/favoritos/${id}`, { method: guardar ? 'PUT' : 'DELETE' }); }
