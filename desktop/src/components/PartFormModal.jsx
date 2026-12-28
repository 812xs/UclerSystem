import React, { useCallback, useEffect, useRef, useState } from 'react';
import Modal from './Modal';
import Icon from './Icon';
import { rpcAuth } from '../lib/api';
import { extOf, renderPages, shareThumb, toUpload } from '../lib/drawings';

const share = () => window.electronAPI?.share;
const jpg = (b64) => `data:image/jpeg;base64,${b64}`;

/** Görünür olunca küçük görselini üretir. */
function Thumb({ rel }) {
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      shareThumb(rel, () => alive).then((u) => { if (alive && u) setUrl(u); });
    });
    io.observe(ref.current);
    return () => { alive = false; io.disconnect(); };
  }, [rel]);
  return <span ref={ref} className="draw-thumb">{url ? <img src={url} alt="" /> : <em>{extOf(rel).toUpperCase()}</em>}</span>;
}

export default function PartFormModal({ row, onClose, onDone }) {
  const [partId, setPartId] = useState(row?.id || null);
  const [name, setName] = useState(row?.name || '');
  const [number, setNumber] = useState(row?.drawing_number || '');
  const [groups, setGroups] = useState([]);
  const [status, setStatus] = useState(null);
  const [selected, setSelected] = useState([]); // [{rel, name}]
  const [saved, setSaved] = useState([]); // kayıtlı görseller
  const [preview, setPreview] = useState(null); // {title, urls, loading, error}
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const previewKey = useRef(null);

  const loadSaved = useCallback(async (id) => {
    if (!id) return;
    const { data, error } = await rpcAuth('me_list_part_files', { p_part_id: id });
    if (error) setErr(error); else setSaved(data);
  }, []);
  useEffect(() => { loadSaved(row?.id); }, [row, loadSaved]);

  useEffect(() => {
    if (!share()) return undefined;
    share().status().then(setStatus);
    return share().onStatus(setStatus);
  }, []);

  // Resim numarası yazıldıkça (ve dizin ilerledikçe) ara.
  useEffect(() => {
    if (!share()) return undefined;
    let alive = true;
    const t = setTimeout(async () => {
      const r = await share().search(number);
      if (alive) { setGroups(r.groups); setStatus(r.status); }
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [number, Math.floor((status?.count || 0) / 20000), status?.scanning]);

  const showShare = async (item) => {
    previewKey.current = item.rel;
    setPreview({ title: item.rel, urls: [], loading: true });
    try {
      const pages = await renderPages(item.name, await share().read(item.rel), 1400, 12);
      if (previewKey.current === item.rel) setPreview({ title: item.rel, urls: pages.map((c) => c.toDataURL('image/jpeg', 0.85)) });
    } catch (e) {
      if (previewKey.current === item.rel) setPreview({ title: item.rel, urls: [], error: e.message || 'Dosya açılamadı.' });
    }
  };

  const showSaved = async (f) => {
    previewKey.current = f.id;
    const title = `${f.name}${f.page > 1 ? ` · sayfa ${f.page}` : ''}`;
    setPreview({ title, urls: [], loading: true });
    const { data, error } = await rpcAuth('me_get_part_file', { p_file_id: f.id });
    if (previewKey.current === f.id) setPreview(error ? { title, urls: [], error } : { title, urls: [jpg(data.data)] });
  };

  const toggle = (item) => {
    const on = selected.some((s) => s.rel === item.rel);
    setSelected(on ? selected.filter((s) => s.rel !== item.rel) : [...selected, { rel: item.rel, name: item.name }]);
    if (!on) showShare(item);
  };

  const removeSaved = async (f) => {
    const { error } = await rpcAuth('mgmt_remove_part_file', { p_file_id: f.id });
    if (error) setErr(error); else loadSaved(partId);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Parça Adı gerekli.');
    if (!number.trim()) return setErr('Parça Resim Numarası gerekli.');
    setErr(''); setBusy('Kaydediliyor…');
    const res = partId
      ? await rpcAuth('mgmt_update_part', { p_part_id: partId, p_name: name, p_drawing_number: number, p_is_active: row?.is_active ?? true })
      : await rpcAuth('mgmt_create_part', { p_name: name, p_drawing_number: number });
    if (res.error) { setBusy(''); return setErr(res.error); }
    const id = res.data.id;
    setPartId(id); // yükleme yarıda kalırsa tekrar "Kaydet" yeni parça açmaz

    let remaining = [...selected];
    for (const file of selected) {
      try {
        setBusy(`${file.name} hazırlanıyor…`);
        const pages = await renderPages(file.name, await share().read(file.rel));
        if (!pages.length) throw new Error('Dosyada görüntülenecek sayfa yok.');
        for (let i = 0; i < pages.length; i += 1) {
          setBusy(`${file.name} yükleniyor (${i + 1}/${pages.length})…`);
          const up = toUpload(pages[i]);
          const r = await rpcAuth('mgmt_add_part_file', {
            p_part_id: id, p_name: file.name, p_source_path: file.rel, p_page: i + 1,
            p_width: up.width, p_height: up.height, p_data: up.data, p_thumb: up.thumb,
          });
          if (r.error) throw new Error(r.error);
        }
        remaining = remaining.filter((s) => s.rel !== file.rel);
        setSelected(remaining);
      } catch (ex) {
        setBusy('');
        loadSaved(id);
        return setErr(`Parça kaydedildi ama "${file.name}" yüklenemedi: ${ex.message}`);
      }
    }
    setBusy('');
    return onDone(row ? 'Değişiklikler kaydedildi.' : 'Parça oluşturuldu.');
  };

  const found = groups.reduce((n, g) => n + g.total, 0);

  return (
    <Modal title={row ? 'Parça düzenle' : 'Parça Oluştur'} onClose={busy ? () => {} : onClose} width={1040} footer={<>
      {busy && <span className="muted draw-busy">{busy}</span>}
      <button className="btn" onClick={onClose} type="button" disabled={!!busy}>Vazgeç</button>
      <button className="btn primary" form="part-form" disabled={!!busy}>{busy ? 'Bekleyin…' : partId ? 'Kaydet' : 'Oluştur'}</button>
    </>}>
      <form id="part-form" onSubmit={submit}>
        <div className="draw-top">
          <label className="field"><span>Parça Adı<em> *</em></span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus /></label>
          <label className="field"><span>Parça Resim Numarası<em> *</em></span>
            <input className="input" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" placeholder="Örn. 461983, 0093" />
            <small className="muted">Birden fazla numarayı virgülle ayırın.</small></label>
        </div>
        {err && <div className="form-error" role="alert">{err}</div>}

        {saved.length > 0 && (
          <div className="draw-saved">
            <b>Kayıtlı görseller ({saved.length})</b>
            <div>
              {saved.map((f) => (
                <figure key={f.id}>
                  <button type="button" onClick={() => showSaved(f)} title={f.source_path || f.name}><img src={jpg(f.thumb)} alt={f.name} /></button>
                  <figcaption>{f.name}{f.page > 1 ? ` (${f.page})` : ''}</figcaption>
                  <button type="button" className="draw-x" onClick={() => removeSaved(f)} aria-label="Kaldır" disabled={!!busy}><Icon name="close" size={12} /></button>
                </figure>
              ))}
            </div>
          </div>
        )}

        {!share() ? <p className="muted">Ortak alan araması yalnızca masaüstü uygulamasında çalışır.</p> : (
          <>
            <div className="draw-status">
              <span className="muted">
                {status?.error || (status?.scanning
                  ? `Ortak alan taranıyor… ${status.count.toLocaleString('tr-TR')} dosya`
                  : status?.at ? `${status.count.toLocaleString('tr-TR')} dosya dizinde` : 'Dizin henüz yok')}
              </span>
              <button type="button" className="btn sm" onClick={() => share().rescan().then(setStatus)} disabled={status?.scanning}><Icon name="refresh" size={13} /> Yeniden tara</button>
              <button type="button" className="btn sm" onClick={() => share().chooseRoot().then(setStatus)} title={status?.root}>Klasör seç</button>
            </div>
            <div className="draw-grid">
              <div className="draw-list">
                {groups.length === 0 && <p className="muted">Aramak için en az 3 karakter yazın.</p>}
                {groups.length > 0 && found === 0 && <p className="muted">{status?.scanning ? 'Henüz eşleşme yok, tarama sürüyor…' : 'Bu numaraya ait dosya bulunamadı.'}</p>}
                {groups.map((g) => (
                  <div key={g.term}>
                    {g.total > 0 && <div className="draw-group">{g.term} · {g.total} dosya{g.total > g.items.length ? ` (ilk ${g.items.length}; daraltmak için müşteri/proje adı ekleyin)` : ''}</div>}
                    {g.items.map((it) => {
                      const on = selected.some((s) => s.rel === it.rel);
                      return (
                        <div key={it.rel} className={`draw-row${on ? ' on' : ''}`}>
                          <input type="checkbox" checked={on} onChange={() => toggle(it)} aria-label={`${it.name} seç`} />
                          <button type="button" onClick={() => showShare(it)}>
                            <Thumb rel={it.rel} />
                            <span><b>{it.name}</b><small>{it.folder}</small></span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="draw-preview">
                {!preview ? <p className="muted">Önizlemek için bir dosyaya tıklayın.</p> : (
                  <>
                    <small title={preview.title}>{preview.title}</small>
                    {preview.loading && <p className="muted">Açılıyor…</p>}
                    {preview.error && <p className="form-error">{preview.error}</p>}
                    {preview.urls.map((u, i) => <img key={i} src={u} alt={`Sayfa ${i + 1}`} />)}
                  </>
                )}
              </div>
            </div>
            {selected.length > 0 && (
              <div className="draw-chips">
                <b>Seçilen ({selected.length}):</b>
                {selected.map((s) => <button type="button" key={s.rel} onClick={() => setSelected(selected.filter((x) => x.rel !== s.rel))} title={s.rel}>{s.name} ✕</button>)}
              </div>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}
