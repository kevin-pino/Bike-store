const fs = require('fs/promises');
const path = require('path');
const AppError = require('../utils/AppError');

const dataDir = path.join(__dirname, '..', '..', 'data');
const dataFile = path.join(dataDir, 'banners.json');
let mutationQueue = Promise.resolve();

async function readAll() {
    try {
        const value = JSON.parse(await fs.readFile(dataFile, 'utf8'));
        if (!Array.isArray(value)) throw new Error('El archivo de banners debe contener una lista JSON');
        return value;
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

async function writeAll(banners) {
    await fs.mkdir(dataDir, { recursive: true });
    const temporaryFile = `${dataFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(temporaryFile, `${JSON.stringify(banners, null, 2)}\n`, 'utf8');
    await fs.rename(temporaryFile, dataFile);
}

function mutate(callback) {
    const operation = mutationQueue.then(async () => {
        const banners = await readAll();
        const result = await callback(banners);
        await writeAll(banners);
        return result;
    });
    mutationQueue = operation.catch(() => {});
    return operation;
}

async function crear(banner) {
    return mutate((banners) => {
        if (banner.tipo === 'categoria' && banners.some((item) => item.tipo === 'categoria' && Number(item.id_categoria) === Number(banner.id_categoria))) {
            throw new AppError('Esta categoría ya tiene un banner', 409);
        }
        const id = banners.reduce((maximum, item) => Math.max(maximum, Number(item.id_banner) || 0), 0) + 1;
        const nuevo = { ...banner, id_banner: id, created_at: new Date().toISOString() };
        banners.push(nuevo);
        return nuevo;
    });
}

async function actualizar(id, callback) {
    return mutate((banners) => {
        const index = banners.findIndex((item) => Number(item.id_banner) === Number(id));
        if (index < 0) throw new AppError('Banner no encontrado', 404);
        const anterior = banners[index];
        const cambios = callback(anterior);
        if (cambios.tipo === 'categoria' && banners.some((item, itemIndex) => itemIndex !== index && item.tipo === 'categoria' && Number(item.id_categoria) === Number(cambios.id_categoria))) {
            throw new AppError('Esta categoría ya tiene un banner', 409);
        }
        banners[index] = { ...anterior, ...cambios };
        return { anterior, actualizado: banners[index] };
    });
}

async function eliminar(id) {
    return mutate((banners) => {
        const index = banners.findIndex((item) => Number(item.id_banner) === Number(id));
        if (index < 0) throw new AppError('Banner no encontrado', 404);
        return banners.splice(index, 1)[0];
    });
}

async function eliminarPorCategoria(idCategoria) {
    return mutate((banners) => {
        const eliminados = banners.filter((item) => item.tipo === 'categoria' && Number(item.id_categoria) === Number(idCategoria));
        const restantes = banners.filter((item) => !eliminados.includes(item));
        banners.splice(0, banners.length, ...restantes);
        return eliminados;
    });
}

async function restaurar(items) {
    if (!items.length) return;
    await mutate((banners) => {
        const ids = new Set(banners.map((item) => Number(item.id_banner)));
        banners.push(...items.filter((item) => !ids.has(Number(item.id_banner))));
    });
}

module.exports = { readAll, crear, actualizar, eliminar, eliminarPorCategoria, restaurar };
