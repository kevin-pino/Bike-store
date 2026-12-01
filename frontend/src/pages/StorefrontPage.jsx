import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import Navbar from '../components/Navbar';
import ProductGrid from '../components/TeamTable';
import { useAuth } from '../hooks/useAuth';
import { agregarAlCarrito } from '../services/carrito.service';
import { getProductos } from '../services/equipos.service';
import { getBanners, getCategorias, getFavoritos, guardarFavorito } from '../services/store.service';
import { SERVER_URL } from '../config/env';

const bannersLocales = {
    inicio: '/images/banners/home.jpg', montana: '/images/banners/montana.jpg', ruta: '/images/banners/ruta.jpg', gravel: '/images/banners/ruta.jpg',
    bmx: '/images/banners/bmx.jpg', urbanas: '/images/banners/urbanas.jpg', electricas: '/images/banners/electricas.jpg', accesorios: '/images/banners/accesorios.jpg'
};
const imagenesCategoriaPredeterminadas = {
    montana: '/uploads/categorias/1795887521366-614760651.jpg', ruta: '/uploads/categorias/1795888572153-383959843.png',
    gravel: '/uploads/categorias/1795888580628-879164471.png', bmx: '/uploads/categorias/1795888600998-936886265.jpg',
    urbanas: '/uploads/categorias/1795888617108-115621970.png', electricas: '/uploads/categorias/1795888624443-66205011.jpg',
    accesorios: '/uploads/categorias/1795889593661-629183492.jpg'
};
const bannersInicialesInicio = [
    { titulo: 'Pedalea más allá', subtitulo: 'Descubre nuevas rutas y encuentra tu próxima bicicleta.', categoria: 'Montaña', imagenLocal: '/images/banners/carrusel-home-1.png' },
    { titulo: 'Explora nuevos caminos', subtitulo: 'Encuentra el equipo para tu siguiente aventura.', categoria: 'Montaña', imagenLocal: '/images/banners/carrusel-home-2.png' },
    { titulo: 'Cada ruta empieza contigo', subtitulo: 'Prepárate para llegar más lejos.', categoria: 'Montaña', imagenLocal: '/images/banners/carrusel-home-3.png' }
];
const slug = (value = '') => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
const bannerUrl = (banner, category) => banner?.url_imagen
    ? (/^https?:\/\//i.test(banner.url_imagen) ? banner.url_imagen : `${SERVER_URL}${banner.url_imagen}`)
    : banner?.imagenLocal || (imagenesCategoriaPredeterminadas[slug(category)] ? `${SERVER_URL}${imagenesCategoriaPredeterminadas[slug(category)]}` : bannersLocales[slug(category)] || bannersLocales.accesorios);

export default function StorefrontPage({ favoritesOnly = false }) {
    const { slug: categorySlug } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [banners, setBanners] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [search, setSearch] = useState('');
    const [brand, setBrand] = useState('');
    const [accessoryType, setAccessoryType] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [available, setAvailable] = useState(false);
    const [sort, setSort] = useState('');
    const [slide, setSlide] = useState(0);
    const [visualTransition, setVisualTransition] = useState({ from: 0, to: 0, active: false });
    const visualSlide = useRef(0);
    const [error, setError] = useState('');

    const category = categories.find((item) => slug(item.nombre) === categorySlug);
    const selectedCategory = category?.nombre || '';
    const isHome = !categorySlug && !favoritesOnly;
    const isAccessories = slug(selectedCategory) === 'accesorios';

    const load = useCallback(async () => {
        try {
            const [p, c] = await Promise.all([getProductos(), getCategorias()]);
            setProducts(p.data || []); setCategories(c.data || []); setError('');
        } catch (err) { setError(err.message); }
    }, []);
    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        if (!user || user.rol !== 'cliente') { setFavorites([]); return; }
        getFavoritos().then((result) => setFavorites(result.data || [])).catch(() => {});
    }, [user?.id_usuario, location.key]);
    useEffect(() => {
        let cancelled = false;
        const tipo = selectedCategory ? 'categoria' : 'inicio';
        getBanners(tipo, selectedCategory ? category?.id_categoria : undefined).then((result) => { if (!cancelled) setBanners(result.data || []); }).catch(() => { if (!cancelled) setBanners([]); });
        return () => { cancelled = true; };
    }, [selectedCategory, category?.id_categoria]);
    useEffect(() => { setSlide(0); setBrand(''); setAccessoryType(''); setMinPrice(''); setMaxPrice(''); setAvailable(false); setSort(''); }, [categorySlug, favoritesOnly]);

    const heroSlides = useMemo(() => {
        if (!isHome && banners.length) return [banners[0]];
        if (banners.length) return isHome ? banners : [banners[0]];
        if (!isHome) return [{ titulo: selectedCategory === 'Accesorios' ? 'Equípate para rodar' : 'Rendimiento en cada kilómetro', subtitulo: `Descubre nuestra selección de ${selectedCategory.toLowerCase()}.`, categoria: selectedCategory }];
        return bannersInicialesInicio;
    }, [banners, isHome, selectedCategory]);
    useEffect(() => {
        const from = visualSlide.current;
        if (from === slide) return undefined;
        visualSlide.current = slide;
        setVisualTransition({ from, to: slide, active: false });
        const frame = window.requestAnimationFrame(() => setVisualTransition({ from, to: slide, active: true }));
        const timeout = window.setTimeout(() => setVisualTransition({ from: slide, to: slide, active: false }), 1050);
        return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timeout); };
    }, [slide]);
    useEffect(() => {
        if (heroSlides.length < 2) return undefined;
        const timer = window.setInterval(() => setSlide((current) => (current + 1) % heroSlides.length), 5600);
        return () => window.clearInterval(timer);
    }, [heroSlides.length]);

    const brands = [...new Set(products.filter((p) => !selectedCategory || p.categoria === selectedCategory).map((p) => p.marca).filter(Boolean))].sort();
    const accessoryTypes = [...new Set(products.filter((p) => p.categoria === 'Accesorios').map((p) => p.tipo_accesorio).filter(Boolean))].sort();
    const filtered = products.filter((product) => {
        if (favoritesOnly && !favorites.includes(Number(product.id_producto))) return false;
        if (selectedCategory && product.categoria !== selectedCategory) return false;
        const term = search.trim().toLowerCase();
        const matchesText = !term || `${product.nombre} ${product.marca || ''} ${product.modelo || ''} ${product.categoria || ''}`.toLowerCase().includes(term);
        return matchesText && (!brand || product.marca === brand) && (!accessoryType || product.tipo_accesorio === accessoryType) && (!minPrice || Number(product.precio) >= Number(minPrice)) && (!maxPrice || Number(product.precio) <= Number(maxPrice)) && (!available || Number(product.stock) > 0);
    }).sort((a, b) => sort === 'asc' ? Number(a.precio) - Number(b.precio) : sort === 'desc' ? Number(b.precio) - Number(a.precio) : 0);

    async function toggleFavorite(product) {
        if (!user) { navigate('/login'); return; }
        const saving = !favorites.includes(Number(product.id_producto));
        try { await guardarFavorito(product.id_producto, saving); setFavorites((old) => saving ? [...old, Number(product.id_producto)] : old.filter((id) => id !== Number(product.id_producto))); }
        catch (err) { setError(err.message); }
    }
    async function addToCart(product) {
        if (!user || user.rol !== 'cliente') { navigate('/login'); return false; }
        try { agregarAlCarrito(user.id_usuario, product, 1); return true; } catch (err) { setError(err.message); return false; }
    }
    const currentSlide = heroSlides[slide] || heroSlides[0];
    const categoryTarget = isHome ? currentSlide?.categoria : selectedCategory;
    const cards = isHome ? categories : [];

    return <div className="storefront">
        <Navbar search={search} onSearch={setSearch} />
        {!favoritesOnly && <section className={`hero-banner ${isHome ? 'hero-home' : 'hero-category'}`}>
            <div className="hero-background" aria-hidden="true">
                {visualTransition.from === visualTransition.to ? <div className="hero-background-layer hero-background-layer--single" style={{ backgroundImage: `url("${bannerUrl(heroSlides[visualTransition.to] || currentSlide, categoryTarget)}")` }} /> : <>
                    <div className={`hero-background-layer hero-background-layer--outgoing ${visualTransition.active ? 'is-active' : ''}`} style={{ backgroundImage: `url("${bannerUrl(heroSlides[visualTransition.from] || currentSlide, categoryTarget)}")` }} />
                    <div className={`hero-background-layer hero-background-layer--incoming ${visualTransition.active ? 'is-active' : ''}`} style={{ backgroundImage: `url("${bannerUrl(heroSlides[visualTransition.to] || currentSlide, categoryTarget)}")` }} />
                </>}
            </div>
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-content" key={slide}><p className="eyebrow"><span />{isHome ? 'NUEVA COLECCIÓN' : selectedCategory.toUpperCase()}</p><h1>{currentSlide?.titulo || selectedCategory}</h1><p className="hero-copy">{currentSlide?.subtitulo || 'Encuentra tu próxima aventura con BikeStore.'}</p><Link className="hero-cta" to={isHome && categoryTarget && categoryTarget !== 'inicio' ? `/categoria/${slug(categoryTarget)}` : isHome ? '/categoria/montana' : '#productos'}>{isHome ? 'Explorar colección' : 'Ver productos'} <ArrowRight size={18} /></Link></div>
            {heroSlides.length > 1 && <><button className="hero-arrow hero-prev" onClick={() => setSlide((slide - 1 + heroSlides.length) % heroSlides.length)} aria-label="Banner anterior"><ArrowLeft /></button><button className="hero-arrow hero-next" onClick={() => setSlide((slide + 1) % heroSlides.length)} aria-label="Siguiente banner"><ArrowRight /></button><div className="hero-dots">{heroSlides.map((item, index) => <button aria-label={`Ir al banner ${index + 1}`} className={index === slide ? 'active' : ''} onClick={() => setSlide(index)} key={item.id_banner || index} />)}</div></>}
        </section>}

        {isHome && <>
            <section className="home-categories page-shell"><div className="section-heading"><div><p className="eyebrow eyebrow-dark">ENCUENTRA TU CAMINO</p><h2>Nuestras categorías</h2></div><Link to="/categoria/montana">Ver bicicletas <ArrowRight size={17} /></Link></div><div className="category-cards">{cards.map((item) => <Link to={`/categoria/${slug(item.nombre)}`} className="category-card" key={item.id_categoria}><div className="category-card-image"><img src={bannerUrl(item, item.nombre)} alt="" loading="lazy" /></div><span>{item.nombre}</span><small>Explorar <ArrowRight size={15} /></small></Link>)}</div></section>
            <section className="service-benefits"><div><Truck /><span>Envíos nacionales</span></div><div><ShieldCheck /><span>Compra segura</span></div><div><RotateCcw /><span>Pagos fáciles</span></div><div><Headphones /><span>Asesoría especializada</span></div></section>
        </>}

        {!isHome && <main className="catalog-layout page-shell" id="productos">
            <aside className="filter-panel"><h2><span>☷</span> Filtros</h2>{isAccessories && <label>Tipo de accesorio<select value={accessoryType} onChange={(e) => setAccessoryType(e.target.value)}><option value="">Todos los tipos</option>{accessoryTypes.map((value) => <option key={value}>{value}</option>)}{!accessoryTypes.length && ['Cascos', 'Guantes', 'Pedales', 'Herramientas', 'Porta caramañola', 'Infladores', 'Otros'].map((value) => <option key={value}>{value}</option>)}</select></label>}<label>Marca<select value={brand} onChange={(e) => setBrand(e.target.value)}><option value="">Todas las marcas</option>{brands.map((value) => <option key={value}>{value}</option>)}</select></label><label>Precio mínimo<input inputMode="numeric" placeholder="$ 0" value={minPrice} onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))} /></label><label>Precio máximo<input inputMode="numeric" placeholder="$ Sin límite" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))} /></label><label className="filter-check"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />Solo disponibles</label><button className="filter-reset" onClick={() => { setBrand(''); setAccessoryType(''); setMinPrice(''); setMaxPrice(''); setAvailable(false); setSearch(''); }}>Limpiar filtros</button></aside>
            <section className="product-results"><div className="results-heading"><div><p className="eyebrow eyebrow-dark">BIKESTORE / {selectedCategory.toUpperCase()}</p><h2>{favoritesOnly ? 'Mis favoritos' : selectedCategory}</h2><p>{filtered.length} productos disponibles</p></div><label>Ordenar por<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="">Más relevantes</option><option value="asc">Menor precio</option><option value="desc">Mayor precio</option></select></label></div>
                {error && <p className="error">{error}</p>}
                <div className="store-product-grid"><ProductGrid productos={filtered} canManage={false} isCustomer={user?.rol === 'cliente'} canShop onAddToCart={addToCart} favoritos={favorites} onToggleFavorite={toggleFavorite} /></div>
            </section>
        </main>}
        {isHome && <section className="featured-products page-shell"><div className="section-heading"><div><p className="eyebrow eyebrow-dark">SELECCIÓN BIKESTORE</p><h2>Productos destacados</h2></div><Link to="/categoria/montana">Ver catálogo <ArrowRight size={17} /></Link></div>{error && <p className="error">{error}</p>}<div className="store-product-grid"><ProductGrid productos={products.slice(0, 4)} canManage={false} isCustomer={user?.rol === 'cliente'} canShop onAddToCart={addToCart} favoritos={favorites} onToggleFavorite={toggleFavorite} /></div></section>}
        <footer className="store-footer"><div className="footer-main"><div className="footer-brand"><Link to="/" className="store-logo">Bike<span>Store</span></Link><p>Pasión por el ciclismo.</p><div className="footer-social">Instagram&nbsp;&nbsp; Facebook&nbsp;&nbsp; YouTube</div></div><div><h3>Tienda</h3>{categories.slice(0, 6).map((item) => <Link key={item.id_categoria} to={`/categoria/${slug(item.nombre)}`}>{item.nombre}</Link>)}</div><div><h3>Información</h3><a href="#productos">Términos y condiciones</a><a href="#productos">Política de privacidad</a><a href="#productos">Preguntas frecuentes</a></div><div><h3>Suscríbete</h3><p>Recibe novedades y promociones.</p><form className="subscribe-form" onSubmit={(e) => e.preventDefault()}><input type="email" placeholder="Tu correo electrónico" aria-label="Correo electrónico" /><button aria-label="Suscribirme"><ArrowRight /></button></form></div></div><div className="footer-bottom">© 2026 BikeStore. Todos los derechos reservados.</div></footer>
    </div>;
}
