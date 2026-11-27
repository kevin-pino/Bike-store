import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, Mail } from 'lucide-react';
import { requestPasswordReset, resetPassword } from '../services/auth.service';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [accountFound, setAccountFound] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function checkEmail(event) {
        event.preventDefault(); setError(''); setSubmitting(true);
        try {
            const result = await requestPasswordReset(email);
            if (!result.existe) { setError('No encontramos una cuenta activa con ese correo.'); return; }
            setAccountFound(true);
        } catch (err) { setError(err.message); }
        finally { setSubmitting(false); }
    }

    async function savePassword(event) {
        event.preventDefault(); setError('');
        if (password !== confirmation) { setError('Las contraseñas no coinciden.'); return; }
        setSubmitting(true);
        try {
            await resetPassword({ email, password });
            setCompleted(true);
        } catch (err) { setError(err.message); }
        finally { setSubmitting(false); }
    }

    const title = completed ? 'Contraseña actualizada' : accountFound ? 'Nueva contraseña' : 'Recuperar contraseña';
    const subtitle = completed ? 'Tu cuenta ya está lista para ingresar' : accountFound ? 'Crea una contraseña nueva para tu cuenta' : 'Consulta tu cuenta para continuar';

    return <main className="login-screen">
        <section className="login-card login-card-form">
            <div className="login-content">
                <Link to="/" className="login-brand" aria-label="BikeStore, inicio">Bike<span>Store</span></Link>
                <div className="login-brand-rule" />
                <h1>{title}</h1>
                <p className="login-subtitle">{subtitle}</p>
                {error && <p className="login-error"><AlertCircle size={17} />{error}</p>}
                {completed ? <div className="login-success-panel"><CheckCircle2 size={30} /><p>La contraseña se actualizó correctamente. Ya puedes ingresar con tu nueva contraseña.</p><Link className="login-submit login-success-link" to="/login">Ir a iniciar sesión <ArrowRight size={20} /></Link></div> : accountFound ? <>
                    <p className="login-account-note">Cuenta encontrada para <strong>{email}</strong></p>
                    <form className="login-form" onSubmit={savePassword}>
                        <label className="login-field"><LockKeyhole size={21} /><input type="password" placeholder="Nueva contraseña (mínimo 8 caracteres)" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" required aria-label="Nueva contraseña" /></label>
                        <label className="login-field"><LockKeyhole size={21} /><input type="password" placeholder="Confirma la contraseña" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" required aria-label="Confirma la contraseña" /></label>
                        <button type="submit" className="login-submit" disabled={submitting}>{submitting ? 'Guardando...' : 'Actualizar contraseña'} <ArrowRight size={23} /></button>
                    </form>
                </> : <form className="login-form" onSubmit={checkEmail}>
                    <p className="login-instructions">Ingresa el correo registrado. Al encontrar tu cuenta podrás establecer una nueva contraseña.</p>
                    <label className="login-field"><Mail size={21} /><input type="email" placeholder="Correo electrónico" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required aria-label="Correo electrónico" /></label>
                    <button type="submit" className="login-submit" disabled={submitting}>{submitting ? 'Consultando...' : 'Consultar correo'} <ArrowRight size={23} /></button>
                </form>}
                {!completed && <div className="login-links login-single-link"><Link to="/login"><ArrowLeft size={17} />Volver a iniciar sesión</Link></div>}
                <p className="login-footnote"><span />Tienda didáctica de bicicletas y accesorios de ciclismo<span /></p>
            </div>
            <div className="login-visual" aria-hidden="true"><img src="/images/login-bike.png" alt="" /></div>
        </section>
    </main>;
}
