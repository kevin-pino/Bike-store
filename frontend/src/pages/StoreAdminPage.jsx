import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import { crearCategoria, editarCategoria, eliminarBanner, eliminarCategoria, getBannersAdmin, getCategorias, guardarBanner } from '../services/store.service';
import { API_URL } from '../config/env';

const blankBanner = { tipo: 'inicio', id_categoria: '', titulo: '', subtitulo: '', orden: 0, imagen: null, eliminar_imagen: false };
const imagenesCategoriaPredeterminadas = {
    montana: '/uploads/categorias/1795887521366-614760651.jpg', ruta: '/uploads/categorias/1795888572153-383959843.png',
    gravel: '/uploads/categorias/1795888580628-879164471.png', bmx: '/uploads/categorias/1795888600998-936886265.jpg',
    urbanas: '/uploads/categorias/1795888617108-115621970.png', electricas: '/uploads/categorias/1795888624443-66205011.jpg',
    accesorios: '/uploads/categorias/1795889593661-629183492.jpg'
};
const slug = (value = '') => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
const urlCategoria = (category) => {
    const url = category.url_imagen || imagenesCategoriaPredeterminadas[slug(category.nombre)];
    return url ? (/^https?:\/\//i.test(url) ? url : `${API_URL.replace('/api', '')}${url}`) : '';
};
export default function StoreAdminPage() {
    const [categories, setCategories] = useState([]); const [banners, setBanners] = useState([]);
    const [banner, setBanner] = useState(blankBanner); const [editingBanner, setEditingBanner] = useState(null); const [categoryName, setCategoryName] = useState(''); const [categoryDescription, setCategoryDescription] = useState(''); const [categoryImage, setCategoryImage] = useState(null); const [categoryImagePreview, setCategoryImagePreview] = useState(''); const [removeCategoryImage, setRemoveCategoryImage] = useState(false); const [editingCategory, setEditingCategory] = useState(null);
    const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
    const [activeSection, setActiveSection] = useState('inicio');
    const [imagePreview, setImagePreview] = useState('');
    const bannerFormRef = useRef(null); const categoryFormRef = useRef(null); const categoryImageInputRef = useRef(null);
    async function load() { const [c, b] = await Promise.all([getCategorias(), getBannersAdmin()]); setCategories(c.data || []); setBanners(b.data || []); }
    useEffect(() => { load().catch((e) => setError(e.message)); }, []);
    useEffect(() => {
        if (!banner.imagen) { setImagePreview(''); return undefined; }
        const url = URL.createObjectURL(banner.imagen); setImagePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [banner.imagen]);
    useEffect(() => {
        if (!categoryImage) { setCategoryImagePreview(''); return undefined; }
        const url = URL.createObjectURL(categoryImage); setCategoryImagePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [categoryImage]);
    async function saveCategory(event) { event.preventDefault(); setSaving(true); setError(''); setMessage(''); const id = editingCategory; try { const data = { nombre: categoryName, descripcion: categoryDescription, imagen: categoryImage, eliminar_imagen: removeCategoryImage }; if (id) await editarCategoria(id, data); else await crearCategoria(data); setCategoryName(''); setCategoryDescription(''); setCategoryImage(null); setRemoveCategoryImage(false); setEditingCategory(null); if (categoryImageInputRef.current) categoryImageInputRef.current.value = ''; await load(); setMessage(id ? 'Categoría actualizada.' : 'Categoría creada.'); } catch (e) { setError(e.message); } finally { setSaving(false); } }
    async function saveBanner(event) { event.preventDefault(); setSaving(true); setError(''); setMessage(''); try { await guardarBanner(banner, editingBanner); setBanner({ ...blankBanner, tipo: activeSection }); setEditingBanner(null); await load(); setMessage('Banner guardado.'); } catch (e) { setError(e.message); } finally { setSaving(false); } }
    function editBanner(item) { setActiveSection(item.tipo); setEditingBanner(item.id_banner); setBanner({ tipo: item.tipo, id_categoria: item.id_categoria || '', titulo: item.titulo || '', subtitulo: item.subtitulo || '', orden: item.orden ?? 0, imagen: null, url_imagen_actual: item.url_imagen || '', eliminar_imagen: false }); setTimeout(() => bannerFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0); }
    function switchSection(section) { setActiveSection(section); setEditingBanner(null); setBanner({ ...blankBanner, tipo: section }); setMessage(''); setError(''); }
    async function removeBanner(item) { if (!window.confirm(`¿Eliminar el banner “${item.titulo}”?`)) return; try { await eliminarBanner(item.id_banner); await load(); setMessage('Banner eliminado.'); } catch (e) { setError(e.message); } }
    async function removeCategory(item) {
        if (!window.confirm(`¿Eliminar la categoría “${item.nombre}”, su imagen y su banner? Solo se puede eliminar si no tiene productos asociados.`)) return;
        try {
            setError(''); setMessage('');
            await eliminarCategoria(item.id_categoria);
            if (editingCategory === item.id_categoria) { setEditingCategory(null); setCategoryName(''); setCategoryDescription(''); setCategoryImage(null); setRemoveCategoryImage(false); }
            await load(); setMessage('Categoría eliminada.');
        } catch (e) { setError(e.message); }
    }
    const visibleBanners = banners.filter((item) => item.tipo === activeSection);
    return <><Navbar /><main className="admin-store-page page-shell">
        <header className="page-header"><p className="eyebrow eyebrow-dark">PANEL DE ADMINISTRACIÓN</p><h1>Contenido de la tienda</h1><p>Administra el carrusel, las imágenes de categorías y sus banners.</p></header>
        <nav className="admin-content-tabs" role="tablist" aria-label="Secciones de contenido">
            <button type="button" role="tab" aria-selected={activeSection === 'inicio'} className={activeSection === 'inicio' ? 'active' : ''} onClick={() => switchSection('inicio')}>Carrusel</button>
            <button type="button" role="tab" aria-selected={activeSection === 'categoria'} className={activeSection === 'categoria' ? 'active' : ''} onClick={() => switchSection('categoria')}>Categorías</button>
        </nav>
        {message && <p className="success">{message}</p>}{error && <p className="error">{error}</p>}
        <div className="admin-store-grid">
            <form ref={bannerFormRef} className="card admin-store-form" onSubmit={saveBanner}>
                <h2><ImagePlus />{editingBanner ? 'Editar banner' : activeSection === 'inicio' ? 'Crear banner para el carrusel' : 'Crear banner de categoría'}</h2>
                {activeSection === 'inicio' ? <p className="admin-section-note">Este banner aparecerá como una diapositiva del carrusel de la página principal.</p> : <label>Categoría<select required value={banner.id_categoria} onChange={(e) => setBanner({ ...banner, id_categoria: e.target.value })}><option value="">Seleccionar categoría</option>{categories.map((c) => <option value={c.id_categoria} key={c.id_categoria}>{c.nombre}</option>)}</select></label>}
                <label>Título<input required maxLength={150} value={banner.titulo} onChange={(e) => setBanner({ ...banner, titulo: e.target.value })} /></label>
                <label>Descripción corta<input maxLength={255} value={banner.subtitulo} onChange={(e) => setBanner({ ...banner, subtitulo: e.target.value })} /></label>
                {activeSection === 'inicio' && <label>Orden<input type="number" min="0" value={banner.orden} onChange={(e) => setBanner({ ...banner, orden: e.target.value })} /></label>}
                {(imagePreview || (banner.url_imagen_actual && !banner.eliminar_imagen)) && <div className="admin-banner-preview"><img src={imagePreview || (/^https?:\/\//i.test(banner.url_imagen_actual) ? banner.url_imagen_actual : `${API_URL.replace('/api', '')}${banner.url_imagen_actual}`)} alt="Vista previa del banner" /><div><strong>{imagePreview ? 'Nueva imagen seleccionada' : 'Imagen actual'}</strong><small>{imagePreview ? 'Esta imagen se usará al guardar.' : 'Puedes conservarla o reemplazarla.'}</small><button type="button" className="secondary" onClick={() => { if (imagePreview) setBanner({ ...banner, imagen: null }); else setBanner({ ...banner, eliminar_imagen: true }); }}>{imagePreview ? 'Cancelar imagen nueva' : 'Quitar imagen actual'}</button></div></div>}
                <label>{editingBanner ? 'Reemplazar imagen (opcional)' : 'Imagen (JPG, PNG, WebP)'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setBanner({ ...banner, imagen: e.target.files?.[0] || null, eliminar_imagen: false })} /></label>
                {editingBanner && banner.eliminar_imagen && <p className="admin-image-removed">La imagen actual se quitará al guardar. <button type="button" onClick={() => setBanner({ ...banner, eliminar_imagen: false })}>Deshacer</button></p>}
                <div className="actions"><button disabled={saving}><Save size={17} />{saving ? 'Guardando…' : editingBanner ? 'Actualizar banner' : 'Guardar banner'}</button>{editingBanner && <button className="secondary" type="button" onClick={() => { setEditingBanner(null); setBanner({ ...blankBanner, tipo: activeSection }); }}>Cancelar</button>}</div>
            </form>
            <section className="admin-banner-list"><h2>{activeSection === 'inicio' ? 'Banners del carrusel' : 'Banners por categoría'}</h2>{visibleBanners.length ? visibleBanners.map((item) => <article className="admin-banner-row" key={item.id_banner}><div className="admin-banner-thumb" style={item.url_imagen ? { backgroundImage: `url(${/^https?:\/\//i.test(item.url_imagen) ? item.url_imagen : `${API_URL.replace('/api', '')}${item.url_imagen}`})` } : undefined} /><div><strong>{item.titulo}</strong><p>{item.tipo === 'inicio' ? 'Carrusel principal' : `Categoría: ${item.categoria || ''}`}{activeSection === 'inicio' ? ` · orden ${item.orden}` : ''}</p>{item.subtitulo && <small>{item.subtitulo}</small>}</div><button className="secondary" onClick={() => editBanner(item)} aria-label={`Editar banner ${item.titulo}`}><Pencil size={17} /></button><button className="secondary" onClick={() => removeBanner(item)} aria-label={`Eliminar banner ${item.titulo}`}><Trash2 size={17} /></button></article>) : <p className="empty-admin-banner">{activeSection === 'inicio' ? 'Aún no hay banners en el carrusel.' : 'Aún no hay banners para las categorías.'}</p>}
                {activeSection === 'categoria' && <>
                    <form ref={categoryFormRef} className="card admin-category-form" onSubmit={saveCategory}>
                        <h2><Plus />{editingCategory ? 'Editar categoría' : 'Nueva categoría'}</h2>
                        <label>Nombre<input required maxLength={100} value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Ejemplo: Infantil" /></label>
                        <label>Descripción<input maxLength={255} value={categoryDescription} onChange={(e) => setCategoryDescription(e.target.value)} placeholder="Una frase para presentar la categoría" /></label>
                        {(categoryImagePreview || (editingCategory && !removeCategoryImage && categories.find((item) => item.id_categoria === editingCategory)?.url_imagen)) && <div className="admin-category-image-preview"><img src={categoryImagePreview || `${API_URL.replace('/api', '')}${categories.find((item) => item.id_categoria === editingCategory)?.url_imagen}`} alt="Vista previa de la imagen de categoría" /><span>{categoryImagePreview ? 'Nueva imagen; se aplicará al guardar.' : 'Imagen actual'}</span>{!categoryImagePreview && <button type="button" className="secondary" onClick={() => { setRemoveCategoryImage(true); setCategoryImage(null); if (categoryImageInputRef.current) categoryImageInputRef.current.value = ''; }}>Quitar imagen</button>}</div>}
                        {removeCategoryImage && <p className="admin-image-removed">Se usará la imagen predeterminada de la categoría. <button type="button" onClick={() => setRemoveCategoryImage(false)}>Deshacer</button></p>}
                        <label>Imagen de categoría (JPG, PNG o WebP; máximo 5 MB)<input ref={categoryImageInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setCategoryImage(e.target.files?.[0] || null); setRemoveCategoryImage(false); }} /></label>
                        <p className="admin-section-note">La imagen se guarda como archivo y en la base de datos solo se conserva su URL.</p>
                        <div className="actions"><button disabled={saving}><Plus size={16} />{saving ? 'Guardando…' : editingCategory ? 'Guardar categoría' : 'Agregar categoría'}</button>{editingCategory && <button type="button" className="secondary" onClick={() => { setEditingCategory(null); setCategoryName(''); setCategoryDescription(''); setCategoryImage(null); setRemoveCategoryImage(false); if (categoryImageInputRef.current) categoryImageInputRef.current.value = ''; }}><X size={16} />Cancelar</button>}</div>
                    </form>
                    <div className="admin-categories-list"><h3>Categorías activas</h3>{categories.map((item) => <div className="admin-category-row" key={item.id_categoria}>
                        {urlCategoria(item) && <img className="admin-category-thumb" src={urlCategoria(item)} alt={`Imagen de ${item.nombre}`} />}
                        <span><strong>{item.nombre}</strong><small>{item.descripcion || 'Sin descripción registrada.'}</small></span>
                        <div className="admin-category-actions"><button type="button" className="secondary" onClick={() => { setEditingCategory(item.id_categoria); setCategoryName(item.nombre); setCategoryDescription(item.descripcion || ''); setCategoryImage(null); setRemoveCategoryImage(false); if (categoryImageInputRef.current) categoryImageInputRef.current.value = ''; setTimeout(() => categoryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0); }}><Pencil size={15} />Editar</button><button type="button" className="secondary" onClick={() => removeCategory(item)} aria-label={`Eliminar categoría ${item.nombre}`} title="Eliminar categoría"><Trash2 size={15} />Eliminar</button></div>
                    </div>)}</div>
                </>}
            </section>
        </div>
    </main></>;
}
