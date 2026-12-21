import React, { useState } from 'react';
import { DateField, TimeField } from '../../components/Pickers';
import { showToast } from '../../components/Toast';
import { submitOvertime } from '../../services/api';
import { toIsoDate } from '../../utils/format';
import FormScaffold, { useDepartment } from './FormScaffold';

export default function OvertimeFormScreen({ navigation }) {
    const [department, setDepartment] = useDepartment();
    const [workDate, setWorkDate] = useState(toIsoDate(new Date()));
    const [start, setStart] = useState('');
    const [end, setEnd] = useState('');
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        const e = {};
        if (!department.trim()) e.department = 'Bölüm boş olamaz.';
        if (!workDate) e.date = 'Tarih seçin.';
        if (!start) e.start = 'Başlangıç saati seçin.';
        if (!end) e.end = 'Bitiş saati seçin.';
        if (start && end && start === end) e.end = 'Başlangıç ve bitiş saati aynı olamaz.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setLoading(true);
        setServerError('');
        const { error } = await submitOvertime({ department: department.trim(), workDate, startTime: start, endTime: end });
        setLoading(false);
        if (error) return setServerError(error);
        showToast('Mesai formunuz gönderildi.');
        navigation.goBack();
    };

    return (
        <FormScaffold icon="clock" tone="success" title="Mesai Formu" subtitle="Yaptığınız fazla mesaiyi bildirin"
            department={department} setDepartment={setDepartment} errors={errors} serverError={serverError} onSubmit={submit} loading={loading}>
            <DateField label="Yapıldığı Tarih" value={workDate} onChange={setWorkDate} error={errors.date} />
            <TimeField label="Başlangıç Saati" value={start} onChange={setStart} error={errors.start} defaultValue="18:00" />
            <TimeField label="Bitiş Saati" value={end} onChange={setEnd} error={errors.end} defaultValue="20:00" />
        </FormScaffold>
    );
}
