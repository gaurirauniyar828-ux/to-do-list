import axios from "axios";

const defaultApiBaseUrl = `${window.location.protocol}//${window.location.hostname}:4000/api`;

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl,
    withCredentials: true,
    timeout: 10000,
});

export default apiClient;