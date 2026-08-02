import axiosClient from './axiosClient.js';

export const authApi = {
  login: (data) => {
    return axiosClient.post('/auth/login', data);
  },
  register: (data) => {
    return axiosClient.post('/auth/register', data);
  },
  refresh: () => {
    return axiosClient.post('/auth/refresh');
  },
  getMe: () => {
    return axiosClient.get('/auth/me');
  },
  logout: () => {
    return axiosClient.post('/auth/logout');
  },
};
