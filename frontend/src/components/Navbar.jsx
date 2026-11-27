import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bike, Heart, LayoutDashboard, LogIn, LogOut, Search, ShoppingCart, UserRound, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getCategorias } from '../services/store.service';

export default function Navbar({ search = '', onSearch }) {
    const { user, logout } = useAuth();
    const [categorias, setCategorias] = useState([]);
    useEffect(() => { getCategorias().then((result) => setCategorias(result.data || [])).catch(() => {}); }, []);
    const slug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
    return <header className="store-header">
        <div className="announcement-bar"><span>Envíos nacionales a todo el país</span><i /><span>Compra segura · Atención cercana</span></div>
        <div className="header-main">
            <Link to="/" className="store-logo" aria-label="BikeStore, inicio">Bike<span>Store</span></Link>
            <label className="header-search"><Search size={19} /><input aria-label="Buscar productos" placeholder="Buscar bicicletas, accesorios, marcas..." value={search} onChange={(event) => onSearch?.(event.target.value)} /></label>
            <div className="header-actions">
                {user?.rol === 'cliente' ? <Link className="icon-link" to="/favoritos" aria-label="Mis favoritos"><Heart size={23} /></Link> : null}
                {user?.rol === 'admin' ? <Link className="icon-link" to="/admin/diseno" aria-label="Administrar tienda"><LayoutDashboard size={23} /></Link> : user?.rol === 'cliente' ? <Link className="icon-link" to="/mis-pedidos" aria-label="Mi cuenta"><UserRound size={23} /></Link> : null}
                {user?.rol === 'cliente' && <Link className="icon-link cart-icon" to="/carrito" aria-label="Mi carrito"><ShoppingCart size={24} /><span>Mi carrito</span></Link>}
                {user?.rol === 'admin' && <Link to="/catalogo" className="admin-catalog-link">Productos</Link>}
                {user ? <button className="header-logout" onClick={logout} aria-label="Cerrar sesión"><LogOut size={18} /><span>Salir</span></button> : <Link className="login-link" to="/login"><LogIn size={18} />Ingresar</Link>}
            </div>
        </div>
        <nav className="category-nav" aria-label="Categorías">
            {categorias.map((category) => <NavLink key={category.id_categoria} to={`/categoria/${slug(category.nombre)}`} className={({ isActive }) => `category-nav-link ${isActive ? 'active' : ''}`}>{category.nombre}</NavLink>)}
        </nav>
        {user && <div className="account-strip"><span><Bike size={15} />Hola, {user.nombre}</span>{user.rol === 'admin' && <><Link to="/admin/dashboard">Dashboard</Link><Link to="/admin/usuarios"><Users size={14} />Usuarios</Link></>}</div>}
    </header>;
}
