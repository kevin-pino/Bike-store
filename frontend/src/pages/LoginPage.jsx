import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRoundPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
    const { login, isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) return <Navigate to={user?.rol === 'cliente' ? '/' : '/catalogo'} replace />;

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            const loggedUser = await login(form);
            navigate(loggedUser?.rol === 'cliente' ? '/' : '/catalogo');
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="login-screen">
            <section className="login-card">
                <div className="login-content">
                    <Link to="/" className="login-brand" aria-label="BikeStore, inicio">Bike<span>Store</span></Link>
                    <div className="login-brand-rule" />
                    <h1>Bienvenido</h1>
                    <p className="login-subtitle">Inicia sesión para continuar</p>
                    <form className="login-form" onSubmit={submit}>
                        {error && <p className="login-error"><AlertCircle size={17} />{error}</p>}
                        <label className="login-field"><Mail size={21} /><input name="email" type="email" placeholder="Correo electrónico" value={form.email} onChange={change} autoComplete="username" required aria-label="Correo electrónico" /></label>
                        <label className="login-field"><LockKeyhole size={21} /><input name="password" type={showPassword ? 'text' : 'password'} placeholder="Contraseña" value={form.password} onChange={change} autoComplete="current-password" required aria-label="Contraseña" /><button type="button" className="login-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff size={21} /> : <Eye size={21} />}</button></label>
                        <button type="submit" className="login-submit" disabled={submitting}>{submitting ? 'Ingresando...' : 'Ingresar'}<ArrowRight size={23} /></button>
                    </form>
                    <div className="login-divider"><span />o continúa con<span /></div>
                    <button type="button" className="google-login" onClick={() => setError('El acceso con Google aún no está configurado. Ingresa con tu correo y contraseña.')}><span className="google-mark">G</span>Iniciar sesión con Google</button>
                    <div className="login-links"><Link to="/recuperar-contrasena"><LockKeyhole size={17} />¿Olvidaste tu contraseña?</Link><i /><span><UserRoundPlus size={19} />¿No tienes cuenta? <Link to="/registro">Regístrate</Link></span></div>
                    <p className="login-footnote"><span />Tienda didáctica de bicicletas y accesorios de ciclismo<span /></p>
                </div>
                <div className="login-visual" aria-hidden="true"><img src="/images/login-bike.png" alt="" /></div>
            </section>
        </main>
    );
}
