const fs = require('fs');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');

const backendRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(backendRoot, '..');

function localUploadPath(url) {
    return path.join(backendRoot, url.replace(/^\/uploads\//, 'uploads/'));
}

test('las imágenes iniciales de categorías existen en el backend', () => {
    const sql = fs.readFileSync(path.join(projectRoot, 'SQL', 'bikestore.sql'), 'utf8');
    const urls = [...sql.matchAll(/'((?:\/uploads\/categorias)\/[^']+)'/g)].map((match) => match[1]);
    assert.ok(urls.length >= 5, 'El SQL debe contener las imágenes de las categorías que tienen una imagen personalizada');

    for (const url of new Set(urls)) {
        assert.ok(fs.existsSync(localUploadPath(url)), `No existe el archivo para ${url}`);
    }
});

test('todos los banners locales referencian una imagen existente', () => {
    const banners = JSON.parse(fs.readFileSync(path.join(backendRoot, 'data', 'banners.json'), 'utf8'));
    for (const banner of banners) {
        if (banner.url_imagen?.startsWith('/uploads/')) {
            assert.ok(fs.existsSync(localUploadPath(banner.url_imagen)), `No existe el archivo para el banner ${banner.id_banner}`);
        }
    }
});
