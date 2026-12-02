import { rpcAuth } from '../lib/api';
import { parseQr } from '../utils/qr';

export const getAuthorizedDevices = () => rpcAuth('worker_list_authorized_devices');

export const addAuthorizedDevice = (deviceToken) =>
    rpcAuth('worker_add_authorized_device', { p_device_token: deviceToken });

export const removeAuthorizedDevice = (deviceId) =>
    rpcAuth('worker_remove_authorized_device', { p_device_id: deviceId });

export const getWorkerMachines = () => rpcAuth('worker_list_machines');

export const getWorkerActiveOperations = () => rpcAuth('worker_active_operations');

export const getWorkerProfile = () => rpcAuth('worker_get_profile');

export const changePassword = (currentPassword, newPassword) =>
    rpcAuth('worker_change_password', {
        p_current_password: currentPassword,
        p_new_password: newPassword,
    });

export async function assignMachineToWorker(qrData) {
    const { token, error } = parseQr(qrData, 'M');
    if (error) return { data: null, error };
    return rpcAuth('worker_add_machine', { p_qr: token });
}

/** Parça QR'ını çözer; parça, aktif işlem ve işçinin makinalarını tek çağrıda getirir. */
export async function scanPart(qrData) {
    const { token, error } = parseQr(qrData, 'P');
    if (error) return { data: null, error };
    return rpcAuth('worker_scan_part', { p_qr: token });
}

export const startOrContinueOperation = (partId, machineId) =>
    rpcAuth('worker_start_part', { p_part_id: partId, p_machine_id: machineId });

export const completeOperation = (operationId) =>
    rpcAuth('worker_complete_operation', { p_operation_id: operationId });

export const submitOvertimeForm = ({ department, workDate, startTime, endTime }) =>
    rpcAuth('worker_submit_overtime', {
        p_department: department,
        p_work_date: workDate,
        p_start_time: startTime,
        p_end_time: endTime,
    });

export const submitLeaveForm = ({ department, leaveDate, reason }) =>
    rpcAuth('worker_submit_leave', {
        p_department: department,
        p_leave_date: leaveDate,
        p_reason: reason,
    });

export const submitStatusReport = ({ department, reason, description }) =>
    rpcAuth('worker_submit_status', {
        p_department: department,
        p_reason: reason,
        p_description: description ?? '',
    });
