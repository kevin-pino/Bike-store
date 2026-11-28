import { api } from './api';

export function getCategorias() { return api('/store/categorias'); }
function categoryForm(data) {
    const body = new FormData();
    body.append('nombre', data.nombre || '');
    body.append('descripcion', data.descripcion || '');
    body.append('eliminar_imagen', data.eliminar_imagen ? 'true' : 'false');
    if (data.imagen) body.append('imagen', data.imagen);
    return body;
}
export function crearCategoria(data) { return api('/store/categorias', { method: 'POST', body: categoryForm(data) }); }
export function editarCategoria(id, data) { return api(`/store/categorias/${id}`, { method: 'PUT', body: categoryForm(data) }); }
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
