import axiosClient from './axiosClient.js';

export const tableApi = {
  getTables: () => {
    return axiosClient.get('/tables');
  },
  createTable: (data) => {
    return axiosClient.post('/tables', data);
  },
  updateTable: (id, data) => {
    return axiosClient.put(`/tables/${id}`, data);
  },
  updateTableStatus: (id, status) => {
    return axiosClient.patch(`/tables/${id}/status`, { status });
  },
  deleteTable: (id) => {
    return axiosClient.delete(`/tables/${id}`);
  },
};
