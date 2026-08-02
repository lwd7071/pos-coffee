import axiosClient from './axiosClient.js';

export const userApi = {
  getUsers: (params) => {
    return axiosClient.get('/users', { params });
  },
  getUserById: (id) => {
    return axiosClient.get(`/users/${id}`);
  },
  createUser: (data) => {
    return axiosClient.post('/users', data);
  },
  updateUser: (id, data) => {
    return axiosClient.put(`/users/${id}`, data);
  },
  assignRoles: (id, roleIds) => {
    return axiosClient.post(`/users/${id}/roles`, { roleIds });
  },
  deleteUser: (id) => {
    return axiosClient.delete(`/users/${id}`);
  },
  getRoles: () => {
    return axiosClient.get('/roles');
  },
};
