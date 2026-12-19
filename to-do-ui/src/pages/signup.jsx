import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/apiclient.js';
import { AuthContext } from '../context/AuthContext.js';
import './auth.css';

export default function Signup() {
    const { login, sessionError } = useContext(AuthContext);
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await apiClient.post('/auth/signup', formData);
            await apiClient.post('/auth/login', {
                identifier: formData.email,
                password: formData.password
            });
            login();
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Could not create your account. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h2>Signup</h2>
            {(error || sessionError) && <p className="auth-notice" role="alert">{error || sessionError}</p>}
            <input
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Username"
                autoComplete="username"
                minLength={3}
                maxLength={30}
                pattern="[A-Za-z0-9_]+"
                title="Use 3–30 letters, numbers, or underscores."
                required
            />
            <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email"
                autoComplete="email"
                required
            />
            <input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Password (at least 8 characters)"
                autoComplete="new-password"
                minLength={8}
                required
            />
            <button type="submit" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Sign up'}
            </button>
            <p>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </form>
    );
}
