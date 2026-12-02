import { rpcAuth } from '../lib/api';

export const createAdmin = (fullName, password) =>
    rpcAuth('admin_create_admin', { p_name: fullName, p_password: password });

export const getAdmins = () => rpcAuth('admin_list_admins');

export const createWorker = (fullName, password) =>
    rpcAuth('admin_create_worker', { p_name: fullName, p_password: password });

export const getAllWorkers = () => rpcAuth('admin_list_workers');

export const createMachine = (name) => rpcAuth('admin_create_machine', { p_name: name });

export const getAllMachines = () => rpcAuth('admin_list_machines');

export const createPart = (name, drawingNumber) =>
    rpcAuth('admin_create_part', { p_name: name, p_drawing_number: drawingNumber });

export const getAllParts = () => rpcAuth('admin_list_parts');

export const getActiveOperations = () => rpcAuth('admin_active_operations');

export const getPartRoute = (partId) => rpcAuth('admin_part_route', { p_part_id: partId });

export const getCompletedOperations = () => rpcAuth('admin_completed_operations');

export const getForms = (formType) => rpcAuth('admin_get_forms', { p_type: formType });

export const updateWorker = (workerId, fullName) =>
    rpcAuth('admin_update_worker', { p_worker_id: workerId, p_name: fullName });

export const deleteWorker = (workerId) =>
    rpcAuth('admin_delete_worker', { p_worker_id: workerId });

export const updateMachine = (machineId, name) =>
    rpcAuth('admin_update_machine', { p_machine_id: machineId, p_name: name });

export const deleteMachine = (machineId) =>
    rpcAuth('admin_delete_machine', { p_machine_id: machineId });

export const updatePart = (partId, name, drawingNumber) =>
    rpcAuth('admin_update_part', { p_part_id: partId, p_name: name, p_drawing_number: drawingNumber });

export const deletePart = (partId) =>
    rpcAuth('admin_delete_part', { p_part_id: partId });
