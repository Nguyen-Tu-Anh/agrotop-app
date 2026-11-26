import axios from 'axios';

const axiosInstance = axios.create({
    baseURL: '/api',
    timeout: 15000,
});

axiosInstance.interceptors.request.use(
    (config) => {
        const token = typeof document === 'undefined' ? null : document.cookie
            .split('; ').find(cookie => cookie.startsWith('token='))?.slice(6);
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

axiosInstance.interceptors.response.use(
    (response) => {
        return response.data;
    },
    (error) => {
        if (error.response?.status === 401) {
            console.error('Token hết hạn hoặc không hợp lệ.');
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
