import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { register } from '../services/auth.service';

const formatoEmail = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;

function correoValido(email) {
    const parteLocal = email.split('@')[0];
    return email.length <= 150 && parteLocal.length <= 64 && formatoEmail.test(email);
}

export default function RegisterPage() {
    const [form, setForm] = useState({ nombre: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [created, setCreated] = useState(false);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        setError('');
        const email = form.email.trim().toLowerCase();
        if (!correoValido(email)) {
            setError('Escribe un correo completo y válido, por ejemplo nombre@dominio.com.');
            return;
        }
        try {
            await register({ ...form, email });
            setCreated(true);
        } catch (err) {
            setError(err.message);
        }
    }

    return <main className="login-screen">
        <section className="login-card login-card-form">
            <div className="login-content">
                <Link to="/" className="login-brand" aria-label="BikeStore, inicio">Bike<span>Store</span></Link>
                <div className="login-brand-rule" />
                <h1>{created ? '¡Cuenta creada!' : 'Crear cuenta'}</h1>
                <p className="login-subtitle">{created ? 'Ya puedes iniciar sesión' : 'Regístrate para comenzar'}</p>
                {error && <p className="login-error"><AlertCircle size={17} />{error}</p>}
                {created ? <div className="login-success-panel"><CheckCircle2 size={30} /><p>Tu cuenta está lista. Inicia sesión con el correo y la contraseña registrados.</p><Link className="login-submit login-success-link" to="/login">Ir a iniciar sesión <ArrowRight size={20} /></Link></div> : <form className="login-form" onSubmit={submit}>
                    <label className="login-field"><UserRound size={21} /><input name="nombre" placeholder="Nombre completo" value={form.nombre} onChange={change} autoComplete="name" required aria-label="Nombre completo" /></label>
                    <label className="login-field"><Mail size={21} /><input name="email" type="email" placeholder="Correo electrónico" value={form.email} onChange={change} autoComplete="email" maxLength={150} required aria-label="Correo electrónico" /></label>
                    <label className="login-field"><LockKeyhole size={21} /><input name="password" type={showPassword ? 'text' : 'password'} placeholder="Contraseña (mínimo 8 caracteres)" value={form.password} onChange={change} autoComplete="new-password" minLength={8} maxLength={72} required aria-label="Contraseña" /><button type="button" className="login-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff size={21} /> : <Eye size={21} />}</button></label>
                    <button type="submit" className="login-submit">Registrarme <ArrowRight size={23} /></button>
                </form>}
                {!created && <div className="login-links login-single-link"><span>¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link></span></div>}
                <p className="login-footnote"><span />Tienda didáctica de bicicletas y accesorios de ciclismo<span /></p>
            </div>
            <div className="login-visual" aria-hidden="true"><img src="/images/login-bike.png" alt="" /></div>
        </section>
    </main>;
}
