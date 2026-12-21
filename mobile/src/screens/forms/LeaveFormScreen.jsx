import React, { useState } from 'react';
import { DateField } from '../../components/Pickers';
import { Field } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { submitLeave } from '../../services/api';
import { toIsoDate } from '../../utils/format';
import FormScaffold, { useDepartment } from './FormScaffold';

export default function LeaveFormScreen({ navigation }) {
    const [department, setDepartment] = useDepartment();
    const [leaveDate, setLeaveDate] = useState(toIsoDate(new Date()));
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        const e = {};
        if (!department.trim()) e.department = 'Bölüm boş olamaz.';
        if (!leaveDate) e.date = 'Tarih seçin.';
        if (!reason.trim()) e.reason = 'İzin nedenini yazın.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setLoading(true);
        setServerError('');
        const { error } = await submitLeave({ department: department.trim(), leaveDate, reason: reason.trim() });
        setLoading(false);
        if (error) return setServerError(error);
        showToast('İzin formunuz gönderildi.');
        navigation.goBack();
    };

    return (
        <FormScaffold icon="calendar" tone="purple" title="İzin Formu" subtitle="İzin talebinizi iletin"
            department={department} setDepartment={setDepartment} errors={errors} serverError={serverError} onSubmit={submit} loading={loading}>
            <DateField label="İzin Tarihi" value={leaveDate} onChange={setLeaveDate} error={errors.date} />
            <Field label="İzin Nedeni" value={reason} onChangeText={setReason} multiline placeholder="İzin nedeninizi açıklayın…" error={errors.reason} />
        </FormScaffold>
    );
}
