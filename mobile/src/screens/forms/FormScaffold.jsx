import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorBanner, Field, IconBadge, Screen } from '../../components/ui';
import useAuthStore from '../../store/authStore';
import { font, space } from '../../theme';

/** Üç formun ortak iskeleti: başlık, otomatik Çalışan Adı, Bölüm alanı, gönder düğmesi. */
export function useDepartment() {
    // Otomatik doldurma kapalı: her form boş açılır.
    const [department, setDepartment] = useState('');
    return [department, setDepartment];
}

export default function FormScaffold({ icon, tone, title, subtitle, department, setDepartment, errors = {}, serverError, onSubmit, loading, submitText = 'Formu Gönder', children, nameLabel = 'Çalışan Adı', showDepartment = true }) {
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
            <Field label={nameLabel} icon="user" value={user?.full_name || ''} editable={false} />
            {showDepartment ? (
                <Field label="Bölüm (Çalıştığı Bölüm)" icon="tool" value={department} onChangeText={setDepartment}
                    placeholder="Örn. Hat A, Talaşlı İmalat" error={errors.department} />
            ) : null}
            {children}
            <Button title={submitText} onPress={onSubmit} loading={loading} icon="check" style={{ marginTop: space.sm }} />
        </Screen>
    );
}
