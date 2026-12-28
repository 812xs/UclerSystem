import React from 'react';
import ResourcePage from '../components/ResourcePage';
import PartFormModal from '../components/PartFormModal';
import { Chip } from '../components/ui';
import { rpcAuth } from '../lib/api';

const cfg = {
  title: 'Parça Yönetimi', subtitle: 'Parçaları oluşturun ve QR kodlarını yazdırın. Çalışanlar parça QR\'ını okutarak işleme başlar.',
  addLabel: 'Parça Oluştur', noun: 'Parça', emptyText: 'İlk parçayı oluşturun ve QR kodunu yazdırın.',
  load: () => rpcAuth('mgmt_list_parts'),
  toggle: (r) => rpcAuth('mgmt_update_part', { p_part_id: r.id, p_name: r.name, p_drawing_number: r.drawing_number, p_is_active: !r.is_active }),
  remove: (r) => rpcAuth('mgmt_delete_part', { p_part_id: r.id }),
  removeText: (r) => `${r.name} parçası silinsin mi? Listeden kalkar, QR kodu geçersiz olur ve resimleri silinir; geçmiş üretim kayıtları korunur. Geri alınamaz.`,
  FormModal: PartFormModal,
  columns: [
    { key: 'name', label: 'Parça', render: (r) => <b>{r.name}</b> },
    { key: 'drawing_number', label: 'Resim No', render: (r) => <code>{r.drawing_number}</code> },
    { key: 'file_count', label: 'Resim', render: (r) => (r.file_count ? <Chip tone="blue">{r.file_count} görsel</Chip> : <span className="muted">—</span>) },
    { key: 'in_progress', label: 'İşlem', render: (r) => (r.in_progress ? <Chip tone="amber">Üretimde</Chip> : <span className="muted">Boşta</span>) },
    { key: 'completed_count', label: 'Tamamlanan', render: (r) => r.completed_count },
  ],
  search: (r) => `${r.name} ${r.drawing_number}`,
  qr: (r) => ({ title: r.name, subtitle: `Resim No: ${r.drawing_number}`, value: r.qr_value }),
};

export default function PartsPage() { return <ResourcePage cfg={cfg} />; }
