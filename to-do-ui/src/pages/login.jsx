import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/apiclient';
import { AuthContext } from '../context/AuthContext.js';
import './auth.css';

export default function Login() {
    const { login, sessionError } = useContext(AuthContext);
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await apiClient.post('/auth/login', { identifier, password });
            login();
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Login failed. Check your credentials and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h2>Login</h2>
            {(error || sessionError) && <p className="auth-notice" role="alert">{error || sessionError}</p>}
            <input
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Username or email"
            />
            <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
            />
            <button type="submit" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Login'}
            </button>
            <p>
                Don't have an account? <Link to="/signup">Sign up</Link>
            </p>
        </form>
    );
}
