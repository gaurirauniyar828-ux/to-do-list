import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/apiclient';
import { AuthContext } from './AuthContext.js';

export const AuthProvider = ({ children }) => {
    const [status, setStatus] = useState('checking');
    const [sessionError, setSessionError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        let isCurrent = true;
        localStorage.removeItem('token');
        apiClient.get('/auth/me')
            .then(() => {
                if (isCurrent) setStatus('authenticated');
            })
            .catch((error) => {
                if (!isCurrent) return;
                if (error.response?.status !== 401) {
                    setSessionError('Could not verify your session. Check that the API server is running.');
                }
                setStatus('unauthenticated');
            });
        return () => {
            isCurrent = false;
        };
    }, []);

    useEffect(() => {
        const interceptorId = apiClient.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401 && error.config?.url?.startsWith('/tasks')) {
                    setSessionError('Your session expired. Please sign in again.');
                    setStatus('unauthenticated');
                    navigate('/login', { replace: true });
                }
                return Promise.reject(error);
            }
        );
        return () => apiClient.interceptors.response.eject(interceptorId);
    }, [navigate]);

    const login = () => {
        setSessionError('');
        setStatus('authenticated');
        navigate('/dashboard');
    };

    const logout = async () => {
        try {
            await apiClient.post('/auth/logout');
            setSessionError('');
        } catch {
            setSessionError('The server could not confirm sign out. Please try again.');
        } finally {
            setStatus('unauthenticated');
            navigate('/login');
        }
    };

    return (
        <AuthContext.Provider value={{ status, sessionError, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};