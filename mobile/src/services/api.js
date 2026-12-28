import { DEVICE_ID, rpc, rpcAuth } from '../lib/api';
import { parseDeviceQr, parseQr } from '../utils/qr';

function unpackLogin({ data, error }) {
    if (error) return { data: null, error };
    if (!data?.ok) return { data: null, error: data?.error || 'Giriş yapılamadı.' };
    return { data: { token: data.token, user: data.user }, error: null };
}

// ---- Giriş / hesap
export const loginWithPassword = (password) =>
    rpc('app_login_password', { p_password: password, p_device: DEVICE_ID, p_client: 'mobile' }).then(unpackLogin);

export async function loginWithQr(qrData) {
    const { token, error } = parseQr(qrData, 'U');
    if (error) return { data: null, error };
    return unpackLogin(await rpc('app_login_qr', { p_qr: token, p_device: DEVICE_ID }));
}

export const getMe = () => rpcAuth('app_me');
export const changePassword = (current, next) => rpcAuth('app_change_password', { p_current: current, p_new: next });

// ---- Ana sayfa
export const getDashboard = () => rpcAuth('me_dashboard');

// ---- Makinalarım
export const getMyMachines = () => rpcAuth('me_list_machines');
export async function addMachineByQr(qrData) {
    const { token, error } = parseQr(qrData, 'M');
    if (error) return { data: null, error };
    return rpcAuth('me_add_machine', { p_qr: token });
}
export const removeMachine = (machineId) => rpcAuth('me_remove_machine', { p_machine_id: machineId });

// ---- Parçalarım
export const getMyParts = (limit = 100) => rpcAuth('me_list_parts', { p_limit: limit });
export async function scanPart(qrData) {
    const { token, error } = parseQr(qrData, 'P');
    if (error) return { data: null, error };
    return rpcAuth('me_scan_part', { p_qr: token });
}
export const startPart = (partId, machineId) => rpcAuth('me_start_part', { p_part_id: partId, p_machine_id: machineId });
export const completeOperation = (operationId) => rpcAuth('me_complete_operation', { p_operation_id: operationId });

// ---- Formlar
export const submitOvertime = ({ department, workDate, startTime, endTime }) =>
    rpcAuth('me_submit_overtime', { p_department: department, p_work_date: workDate, p_start_time: startTime, p_end_time: endTime });
export const submitLeave = ({ department, leaveDate, reason }) =>
    rpcAuth('me_submit_leave', { p_department: department, p_leave_date: leaveDate, p_reason: reason });
export const submitStatus = ({ department, reason, description }) =>
    rpcAuth('me_submit_status', { p_department: department, p_reason: reason, p_description: description || '' });
export const submitPurchase = ({ productName, quantity, reason }) =>
    rpcAuth('me_submit_purchase', { p_product_name: productName, p_quantity: quantity, p_reason: reason });
export const getMyForms = (limit = 50) => rpcAuth('me_list_forms', { p_limit: limit });

// ---- Cihaz yetkilendirme (rütbe >= 50)
export async function authorizeDevice(qrData) {
    const { text, error } = parseDeviceQr(qrData);
    if (error) return { data: null, error };
    return rpcAuth('device_authorize', { p_qr: text });
}
export const listDevices = () => rpcAuth('device_list');
export const removeDevice = (id) => rpcAuth('device_remove', { p_device_id: id });

// ---------- Yönetim (rütbe >= 50) ----------
export const getAdminDashboard = () => rpcAuth('mgmt_dashboard');
export const getPendingCounts = () => rpcAuth('mgmt_pending_forms');
export const listForms = (type, status) => rpcAuth('mgmt_list_forms', { p_type: type, p_status: status || null, p_limit: 200 });
export const reviewForm = (type, id, decision, note) =>
    rpcAuth('mgmt_review_form', { p_type: type, p_id: id, p_decision: decision, p_note: note || null });
export const listUsers = (scope) => rpcAuth('mgmt_list_users', { p_scope: scope });
export const createUser = ({ fullName, password, role }) =>
    rpcAuth('mgmt_create_user', { p_full_name: fullName, p_password: password, p_role: role });
export const updateUser = ({ id, fullName, role, isActive, newPassword }) =>
    rpcAuth('mgmt_update_user', { p_user_id: id, p_full_name: fullName, p_role: role, p_is_active: isActive, p_new_password: newPassword || null });
export const deleteUser = (id) => rpcAuth('mgmt_delete_user', { p_user_id: id });
export const deleteMyAccount = () => rpcAuth('me_delete_account');
export const listAllMachines = () => rpcAuth('mgmt_list_machines');
export const createMachine = (name, area) => rpcAuth('mgmt_create_machine', { p_name: name, p_area: area });
export const updateMachine = (id, name, area, isActive) =>
    rpcAuth('mgmt_update_machine', { p_machine_id: id, p_name: name, p_area: area, p_is_active: isActive });
export const deleteMachine = (id) => rpcAuth('mgmt_delete_machine', { p_machine_id: id });
export const listAllParts = () => rpcAuth('mgmt_list_parts');
export const createPart = (name, drawingNumber) => rpcAuth('mgmt_create_part', { p_name: name, p_drawing_number: drawingNumber });
export const updatePart = (id, name, drawingNumber, isActive) =>
    rpcAuth('mgmt_update_part', { p_part_id: id, p_name: name, p_drawing_number: drawingNumber, p_is_active: isActive });
export const deletePart = (id) => rpcAuth('mgmt_delete_part', { p_part_id: id });
export const getActiveOperations = () => rpcAuth('mgmt_active_operations');
export const getCompletedOperations = () => rpcAuth('mgmt_completed_operations', { p_limit: 100 });
export const getPartRoute = (partId) => rpcAuth('mgmt_part_route', { p_part_id: partId });
export const getReport = (from, to) => rpcAuth('mgmt_report', { p_from: from, p_to: to });

// ---------- Parça resimleri ----------
export const listPartFiles = (partId) => rpcAuth('me_list_part_files', { p_part_id: partId });
export const getPartFile = (fileId) => rpcAuth('me_get_part_file', { p_file_id: fileId });
