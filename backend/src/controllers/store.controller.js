const fs = require('fs/promises');
const path = require('path');
const store = require('../services/store.service');

const wrap = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (error) { next(error); } };
const bannerDir = path.join(__dirname, '..', '..', 'uploads', 'banners');
const categoryDir = path.join(__dirname, '..', '..', 'uploads', 'categorias');
async function borrarBannerLocal(url) {
    const prefix = '/uploads/banners/';
    if (typeof url !== 'string' || !url.startsWith(prefix)) return;
    const filename = url.slice(prefix.length);
    if (!filename || path.basename(filename) !== filename) return;
    await fs.unlink(path.join(bannerDir, filename)).catch(() => {});
}
async function borrarCategoriaLocal(url) {
    const prefix = '/uploads/categorias/';
    if (typeof url !== 'string' || !url.startsWith(prefix)) return;
    const filename = url.slice(prefix.length);
    if (!filename || path.basename(filename) !== filename) return;
    await fs.unlink(path.join(categoryDir, filename)).catch(() => {});
}

const getCategorias = wrap(async (req, res) => res.json({ ok: true, data: await store.getCategorias() }));
const guardarCategoria = (status, id = null) => wrap(async (req, res) => {
    let anterior;
    try {
        anterior = await store.guardarCategoria(req.body, req.file?.filename, id);
    } catch (error) {
        if (req.file) await fs.unlink(path.join(categoryDir, req.file.filename)).catch(() => {});
        throw error;
    }
    if (anterior && (req.file || req.body.eliminar_imagen === 'true')) await borrarCategoriaLocal(anterior);
    res.status(status).json({ ok: true });
});
const crearCategoria = guardarCategoria(201);
const editarCategoria = (req, res, next) => guardarCategoria(200, req.params.id)(req, res, next);
const borrarCategoria = wrap(async (req, res) => {
    const archivos = await store.eliminarCategoria(req.params.id);
    await Promise.all([
        ...archivos.banners.map(borrarBannerLocal),
        borrarCategoriaLocal(archivos.url_imagen)
    ]);
    res.json({ ok: true });
});
const getBanners = wrap(async (req, res) => res.json({ ok: true, data: await store.listarBanners(req.query.tipo, req.query.id_categoria) }));
const getBannersAdmin = wrap(async (req, res) => res.json({ ok: true, data: await store.listarBannersAdmin() }));
const guardarBanner = wrap(async (req, res) => {
    let viejo;
    try {
        viejo = await store.guardarBanner(req.body, req.file?.filename, req.params.id || null);
    } catch (error) {
        if (req.file) await fs.unlink(path.join(bannerDir, req.file.filename)).catch(() => {});
        throw error;
    }
    if (viejo && viejo !== (req.file ? `/uploads/banners/${req.file.filename}` : null) && (req.file || req.body.eliminar_imagen === 'true')) await borrarBannerLocal(viejo);
    res.json({ ok: true });
});
const borrarBanner = wrap(async (req, res) => { const url = await store.eliminarBanner(req.params.id); await borrarBannerLocal(url); res.json({ ok: true }); });
const getFavoritos = wrap(async (req, res) => res.json({ ok: true, data: await store.getFavoritos(req.user.id_usuario) }));
const toggleFavorito = wrap(async (req, res) => { await store.guardarFavorito(req.user.id_usuario, Number(req.params.id), req.method === 'PUT'); res.json({ ok: true }); });

module.exports = { getCategorias, crearCategoria, editarCategoria, borrarCategoria, getBanners, getBannersAdmin, guardarBanner, borrarBanner, getFavoritos, toggleFavorito };
