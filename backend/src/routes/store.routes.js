const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');
const controller = require('../controllers/store.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();
const dir = path.join(__dirname, '..', '..', 'uploads', 'banners');
fs.mkdirSync(dir, { recursive: true });
const upload = multer({ storage: multer.diskStorage({ destination: dir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`) }), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? cb(null, true) : cb(new AppError('Usa una imagen JPG, PNG o WebP', 400)) });

router.get('/categorias', controller.getCategorias);
router.post('/categorias', authenticate, authorize('admin'), controller.crearCategoria);
router.put('/categorias/:id', authenticate, authorize('admin'), controller.editarCategoria);
router.delete('/categorias/:id', authenticate, authorize('admin'), controller.borrarCategoria);
router.get('/banners', controller.getBanners);
router.get('/banners/admin', authenticate, authorize('admin'), controller.getBannersAdmin);
router.post('/banners', authenticate, authorize('admin'), upload.single('imagen'), controller.guardarBanner);
router.put('/banners/:id', authenticate, authorize('admin'), upload.single('imagen'), controller.guardarBanner);
router.delete('/banners/:id', authenticate, authorize('admin'), controller.borrarBanner);
router.get('/favoritos', authenticate, controller.getFavoritos);
router.put('/favoritos/:id', authenticate, controller.toggleFavorito);
router.delete('/favoritos/:id', authenticate, controller.toggleFavorito);
module.exports = router;
