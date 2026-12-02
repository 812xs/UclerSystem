import { rpcAuth } from '../lib/api';

export const getAllWorkers = () => rpcAuth('admin_list_workers');
export const getAllMachines = () => rpcAuth('admin_list_machines');
export const getAllParts = () => rpcAuth('admin_list_parts');
export const getActiveOperations = () => rpcAuth('admin_active_operations');
export const getCompletedOperations = () => rpcAuth('admin_completed_operations');
export const getForms = (formType) => rpcAuth('admin_get_forms', { p_type: formType });
export const getAdmins = () => rpcAuth('admin_list_admins');
export const getStatistics = () => rpcAuth('admin_statistics');