import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from './Modal';
import Icon from './Icon';
import { labeledQrPng, qrDataUrl } from '../lib/qr';
import { saveFile } from '../lib/device';
import { useToast } from './Toast';

/** Kayıt QR'ını gösterir; PNG kaydet / yazdır. */
export default function QrModal({ title, subtitle, value, onClose }) {
  const [img, setImg] = useState('');
  const toast = useToast();
  useEffect(() => { qrDataUrl(value, 360).then(setImg); }, [value]);

  const save = async () => {
    const png = await labeledQrPng(value, title, subtitle);
    const r = await saveFile({
      defaultName: `QR-${title}.png`, base64: png.split(',')[1], mime: 'image/png',
      filters: [{ name: 'PNG görseli', extensions: ['png'] }],
    });
    if (r?.ok) toast('QR kod kaydedildi.', 'success');
  };
  const print = () => {
    document.body.classList.add('printing-qr');
    const done = () => { document.body.classList.remove('printing-qr'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 50);
  };

  return (
    <>
      <Modal title="QR Kod" onClose={onClose} width={420}
        footer={<>
          <button className="btn" onClick={print}><Icon name="print" size={16} /> Yazdır</button>
          <button className="btn primary" onClick={save}><Icon name="download" size={16} /> PNG kaydet</button>
        </>}>
        <div className="qr-view">
          {img ? <img src={img} alt={`${title} QR kodu`} /> : <div className="spinner" />}
          <b>{title}</b>
          {subtitle && <span>{subtitle}</span>}
          <p className="hint">Bu QR kod kalıcıdır; değişmez ve silinmez.</p>
        </div>
      </Modal>
      {createPortal(
        <div className="print-sheet">
          {img && <img src={img} alt="" />}
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
          <small>ÜÇLER QR</small>
        </div>, document.body)}
    </>
  );
}
