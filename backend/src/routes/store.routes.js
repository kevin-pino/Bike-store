const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');
const controller = require('../controllers/store.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();
const bannerDir = path.join(__dirname, '..', '..', 'uploads', 'banners');
const categoryDir = path.join(__dirname, '..', '..', 'uploads', 'categorias');
fs.mkdirSync(bannerDir, { recursive: true });
fs.mkdirSync(categoryDir, { recursive: true });
const createImageUpload = (dir) => multer({ storage: multer.diskStorage({ destination: dir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`) }), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? cb(null, true) : cb(new AppError('Usa una imagen JPG, PNG o WebP', 400)) });
const uploadBanner = createImageUpload(bannerDir);
const uploadCategory = createImageUpload(categoryDir);

router.get('/categorias', controller.getCategorias);
router.post('/categorias', authenticate, authorize('admin'), uploadCategory.single('imagen'), controller.crearCategoria);
router.put('/categorias/:id', authenticate, authorize('admin'), uploadCategory.single('imagen'), controller.editarCategoria);
router.delete('/categorias/:id', authenticate, authorize('admin'), controller.borrarCategoria);
router.get('/banners', controller.getBanners);
router.get('/banners/admin', authenticate, authorize('admin'), controller.getBannersAdmin);
router.post('/banners', authenticate, authorize('admin'), uploadBanner.single('imagen'), controller.guardarBanner);
router.put('/banners/:id', authenticate, authorize('admin'), uploadBanner.single('imagen'), controller.guardarBanner);
router.delete('/banners/:id', authenticate, authorize('admin'), controller.borrarBanner);
module.exports = router;
