import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from '../../components/Icon';
import { Field } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { submitStatus } from '../../services/api';
import { colors, font, radius, space } from '../../theme';
import { REASONS } from '../../utils/format';
import FormScaffold, { useDepartment } from './FormScaffold';

const REASON_ICONS = { machine_fault: 'tool', material_shortage: 'box', maintenance: 'cog', other: 'alert' };

export default function StatusFormScreen({ navigation }) {
    const [department, setDepartment] = useDepartment();
    const [reason, setReason] = useState('');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        const e = {};
        if (!department.trim()) e.department = 'Bölüm boş olamaz.';
        if (!reason) e.reason = 'Bir sebep seçin.';
        if (reason === 'other' && !description.trim()) e.description = 'Lütfen durumu açıklayın.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setLoading(true);
        setServerError('');
        const { error } = await submitStatus({ department: department.trim(), reason, description: description.trim() });
        setLoading(false);
        if (error) return setServerError(error);
        showToast('Durum bildiriminiz iletildi.');
        navigation.goBack();
    };

    return (
        <FormScaffold icon="alert" tone="warning" title="Durum Bildirim Formu" subtitle="Üretimi etkileyen bir durumu bildirin"
            department={department} setDepartment={setDepartment} errors={errors} serverError={serverError} onSubmit={submit} loading={loading}>
            <Text style={[font.label, { marginBottom: 8 }]}>Sebep</Text>
            <View style={{ gap: 10, marginBottom: space.lg }}>
                {REASONS.map((r) => {
                    const on = reason === r.value;
                    return (
                        <Pressable key={r.value} onPress={() => setReason(r.value)} style={[styles.opt, on && styles.optOn]}>
                            <Icon name={REASON_ICONS[r.value]} size={20} color={on ? colors.primary : colors.textSecondary} />
                            <Text style={[styles.optText, on && { color: colors.primaryDark }]}>{r.label}</Text>
                            <View style={[styles.radio, on && styles.radioOn]}>{on ? <Icon name="check" size={13} color={colors.white} strokeWidth={3} /> : null}</View>
                        </Pressable>
                    );
                })}
                {errors.reason ? <Text style={{ color: colors.danger, fontSize: 12.5 }}>{errors.reason}</Text> : null}
            </View>
            <Field label={reason === 'other' ? 'Açıklama' : 'Açıklama (opsiyonel)'} value={description} onChangeText={setDescription}
                multiline placeholder="Ayrıntıları yazın…" error={errors.description} />
        </FormScaffold>
    );
}

const styles = StyleSheet.create({
    opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14 },
    optOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    optText: { flex: 1, fontSize: 15.5, fontWeight: '600', color: colors.text },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    radioOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
