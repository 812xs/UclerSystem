import React from 'react';
import ResourcePage from '../components/ResourcePage';
import { Chip } from '../components/ui';
import { rpcAuth } from '../lib/api';

const f = [
  { name: 'name', label: 'Makina Adı', required: true, placeholder: 'Örn. CNC-1' },
  { name: 'area', label: 'Makina Alanı', placeholder: 'Örn. Hat A', hint: 'Hat A-B vb. Boş bırakılabilir.' },
];

const cfg = {
  title: 'Makina Yönetimi', subtitle: 'Makinaları oluşturun, QR kodlarını yazdırıp makinaya yapıştırın. Çalışanlar QR okutarak "Makinalarım" listesine ekler.',
  addLabel: 'Makina Oluştur', noun: 'Makina', emptyText: 'İlk makinayı oluşturun ve QR kodunu yazdırın.',
  load: () => rpcAuth('mgmt_list_machines'),
  create: (v) => rpcAuth('mgmt_create_machine', { p_name: v.name, p_area: v.area || null }),
  update: (r, v) => rpcAuth('mgmt_update_machine', { p_machine_id: r.id, p_name: v.name, p_area: v.area || null, p_is_active: r.is_active }),
  toggle: (r) => rpcAuth('mgmt_update_machine', { p_machine_id: r.id, p_name: r.name, p_area: r.area, p_is_active: !r.is_active }),
  remove: (r) => rpcAuth('mgmt_delete_machine', { p_machine_id: r.id }),
  removeText: (r) => `${r.name} makinası silinsin mi? Listeden ve çalışanların "Makinalarım" sayfasından kalkar, QR kodu geçersiz olur; geçmiş üretim kayıtları korunur. Geri alınamaz.`,
  createFields: f, editFields: () => f,
  columns: [
    { key: 'name', label: 'Makina', render: (r) => <b>{r.name}</b> },
    { key: 'area', label: 'Alan', render: (r) => (r.area ? <Chip tone="blue">{r.area}</Chip> : <span className="muted">—</span>) },
    { key: 'active_jobs', label: 'Aktif iş', render: (r) => r.active_jobs },
    { key: 'user_count', label: 'Kullanan', render: (r) => r.user_count },
  ],
  search: (r) => `${r.name} ${r.area || ''}`,
  qr: (r) => ({ title: r.name, subtitle: r.area ? `Alan: ${r.area}` : 'Makina QR', value: r.qr_value }),
};

export default function MachinesPage() { return <ResourcePage cfg={cfg} />; }
