import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorBanner, Field, IconBadge, Screen } from '../../components/ui';
import { getMe } from '../../services/api';
import useAuthStore from '../../store/authStore';
import { font, space } from '../../theme';

/** Üç formun ortak iskeleti: başlık, otomatik Çalışan Adı, Bölüm alanı, gönder düğmesi. */
export function useDepartment() {
    const [department, setDepartment] = useState('');
    useEffect(() => {
        let alive = true;
        getMe().then(({ data }) => { if (alive && data?.last_department) setDepartment((d) => d || data.last_department); });
        return () => { alive = false; };
    }, []);
    return [department, setDepartment];
}

export default function FormScaffold({ icon, tone, title, subtitle, department, setDepartment, errors = {}, serverError, onSubmit, loading, submitText = 'Formu Gönder', children }) {
    const user = useAuthStore((s) => s.user);
    return (
        <Screen>
            <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <IconBadge name={icon} tone={tone} size={48} />
                <View style={{ flex: 1 }}>
                    <Text style={font.h2}>{title}</Text>
                    <Text style={font.small}>{subtitle}</Text>
                </View>
            </Card>
            <ErrorBanner message={serverError} />
            <Field label="Çalışan Adı" icon="user" value={user?.full_name || ''} editable={false} />
            <Field label="Bölüm (Çalıştığı Bölüm)" icon="tool" value={department} onChangeText={setDepartment}
                placeholder="Örn. Hat A, Talaşlı İmalat" error={errors.department} />
            {children}
            <Button title={submitText} onPress={onSubmit} loading={loading} icon="check" style={{ marginTop: space.sm }} />
        </Screen>
    );
}
