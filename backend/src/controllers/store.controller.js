const fs = require('fs/promises');
const path = require('path');
const store = require('../services/store.service');

const wrap = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (error) { next(error); } };
const bannerDir = path.join(__dirname, '..', '..', 'uploads', 'banners');

const getCategorias = wrap(async (req, res) => res.json({ ok: true, data: await store.getCategorias() }));
const crearCategoria = wrap(async (req, res) => { await store.guardarCategoria(req.body); res.status(201).json({ ok: true }); });
const editarCategoria = wrap(async (req, res) => { await store.guardarCategoria(req.body, req.params.id); res.json({ ok: true }); });
const borrarCategoria = wrap(async (req, res) => {
    const archivos = await store.eliminarCategoria(req.params.id);
    await Promise.all(archivos.filter((archivo) => path.basename(archivo) === archivo).map((archivo) => fs.unlink(path.join(bannerDir, archivo)).catch(() => {})));
    res.json({ ok: true });
});
const getBanners = wrap(async (req, res) => res.json({ ok: true, data: await store.listarBanners(req.query.tipo, req.query.id_categoria) }));
const getBannersAdmin = wrap(async (req, res) => res.json({ ok: true, data: await store.listarBannersAdmin() }));
const guardarBanner = wrap(async (req, res) => {
    const viejo = await store.guardarBanner(req.body, req.file?.filename, req.params.id || null);
    if (viejo && viejo !== req.file?.filename && (req.file || req.body.eliminar_imagen === 'true') && path.basename(viejo) === viejo) await fs.unlink(path.join(bannerDir, viejo)).catch(() => {});
    res.json({ ok: true });
});
const borrarBanner = wrap(async (req, res) => { await store.eliminarBanner(req.params.id); res.json({ ok: true }); });
const getFavoritos = wrap(async (req, res) => res.json({ ok: true, data: await store.getFavoritos(req.user.id_usuario) }));
const toggleFavorito = wrap(async (req, res) => { await store.guardarFavorito(req.user.id_usuario, Number(req.params.id), req.method === 'PUT'); res.json({ ok: true }); });

module.exports = { getCategorias, crearCategoria, editarCategoria, borrarCategoria, getBanners, getBannersAdmin, guardarBanner, borrarBanner, getFavoritos, toggleFavorito };
