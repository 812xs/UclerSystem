import React, { useState } from 'react';
import { Field } from '../../components/ui';
import { showToast } from '../../components/Toast';
import { submitPurchase } from '../../services/api';
import FormScaffold from './FormScaffold';

export default function PurchaseFormScreen({ navigation }) {
    const [productName, setProductName] = useState('');
    const [quantity, setQuantity] = useState('');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        const e = {};
        const qty = Number(quantity);
        if (!productName.trim()) e.product = 'Ürün adı boş olamaz.';
        if (!Number.isInteger(qty) || qty < 1 || qty > 1000000) e.quantity = 'Geçerli bir adet girin.';
        if (!reason.trim()) e.reason = 'Neden alınması gerektiğini yazın.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setLoading(true);
        setServerError('');
        const { error } = await submitPurchase({ productName: productName.trim(), quantity: qty, reason: reason.trim() });
        setLoading(false);
        if (error) return setServerError(error);
        showToast('Satın alma formunuz gönderildi.');
        navigation.goBack();
    };

    return (
        <FormScaffold icon="cart" tone="primary" title="Satın Alma Formu" subtitle="Alınması gereken ürünü bildirin"
            nameLabel="Ad Soyad" showDepartment={false} errors={errors} serverError={serverError} onSubmit={submit} loading={loading}>
            <Field label="Ürün Adı" icon="box" value={productName} onChangeText={setProductName} placeholder="Örn. Matkap ucu 8 mm" error={errors.product} />
            <Field label="Adet Sayısı" value={quantity} onChangeText={(t) => setQuantity(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={7} placeholder="Örn. 10" error={errors.quantity} />
            <Field label="Neden Alınması Gerek?" value={reason} onChangeText={setReason} multiline placeholder="Açıklama yazın…" error={errors.reason} />
        </FormScaffold>
    );
}
