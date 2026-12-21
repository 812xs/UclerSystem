import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TitleBar from '../components/TitleBar';
import Icon from '../components/Icon';
import { isConfigured, loginDevice, loginPassword } from '../lib/api';
import { deviceQrText, qrDataUrl, randomHex } from '../lib/qr';
import { deviceInfo, forgetDevice, hasSecureStore, loadDevice, saveDevice } from '../lib/device';
import { useAuth } from '../store/auth';

const REFRESH_SECONDS = 300;
const POLL_MS = 2500;

function QrLogin({ onSuccess, disabled }) {
  const [img, setImg] = useState('');
  const [left, setLeft] = useState(REFRESH_SECONDS);
  const [err, setErr] = useState('');
  const codeRef = useRef('');
  const stopped = useRef(false);

  const newCode = useCallback(async () => {
    const info = await deviceInfo();
    const code = randomHex(32);
    codeRef.current = code;
    setImg(await qrDataUrl(deviceQrText(info.platform, info.hostname, code), 240));
    setLeft(REFRESH_SECONDS);
  }, []);

  useEffect(() => { stopped.current = false; newCode(); return () => { stopped.current = true; }; }, [newCode]);

  useEffect(() => {
    if (disabled) return undefined;
    const t = setInterval(() => setLeft((s) => (s <= 1 ? (newCode(), REFRESH_SECONDS) : s - 1)), 1000);
    return () => clearInterval(t);
  }, [newCode, disabled]);

  useEffect(() => {
    if (disabled || !isConfigured) return undefined;
    let busy = false;
    const t = setInterval(async () => {
      if (busy || !codeRef.current || stopped.current) return;
      busy = true;
      const code = codeRef.current;
      const { data, error } = await loginDevice(code, null);
      busy = false;
      if (stopped.current) return;
      if (error) { setErr(error); return; }
      if (data?.ok) {
        stopped.current = true;
        if (data.device_secret) await saveDevice(code, data.device_secret);
        onSuccess(data);
      } else if (data?.error) setErr(data.error);
      else setErr('');
    }, POLL_MS);
    return () => clearInterval(t);
  }, [disabled, onSuccess]);

  return (
    <div className="login-pane qr-pane">
      <div className="login-icon alt"><Icon name="qr" size={24} /></div>
      <h2>QR ile Giriş</h2>
      <p>Mobil uygulamada <b>Hesabım → Masaüstü Yetkilendir</b> ile bu kodu okutun.</p>
      <div className="qr-box">{img ? <img src={img} alt="Giriş QR kodu" /> : <div className="spinner" />}</div>
      <div className="qr-timer"><div style={{ width: `${(left / REFRESH_SECONDS) * 100}%` }} /></div>
      <small>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} sonra yenilenir</small>
      {err && <div className="form-error" role="alert">{err}</div>}
    </div>
  );
}

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [auto, setAuto] = useState(true);
  const [remembered, setRemembered] = useState(false);
  const signIn = useAuth((s) => s.signIn);
  const skipAuto = useAuth((s) => s.skipAuto);
  const nav = useNavigate();

  const success = useCallback((data) => { signIn(data.user, data.token); nav('/', { replace: true }); }, [signIn, nav]);

  // Kayıtlı yetkili cihaz varsa otomatik giriş
  useEffect(() => {
    let off = false;
    (async () => {
      const d = await loadDevice();
      if (off) return;
      setRemembered(!!d);
      if (!d || skipAuto || !isConfigured) { setAuto(false); return; }
      const { data, error } = await loginDevice(d.code, d.secret);
      if (off) return;
      if (data?.ok) { success(data); return; }
      if (data?.pending) { await forgetDevice(); setRemembered(false); } // iptal edilmiş cihaz
      else if (error || data?.error) setErr(error || data.error);
      setAuto(false);
    })();
    return () => { off = true; };
  }, [skipAuto, success]);

  const submit = async (e) => {
    e.preventDefault();
    if (!password) { setErr('Şifre gerekli.'); return; }
    setBusy(true); setErr('');
    const { data, error } = await loginPassword(password);
    setBusy(false);
    if (error) { setErr(error); return; }
    if (!data?.ok) { setErr(data?.error || 'Giriş yapılamadı.'); return; }
    success(data);
  };

  const forget = async () => { await forgetDevice(); setRemembered(false); setErr(''); };

  return (
    <div className="login-root">
      <TitleBar />
      <main className="login-body">
        <div className="login-hero no-print">
          <img className="brand-img big" src="./assets/logo.png" alt="Üçler Makina" />
          <h1>Üçler Makina</h1>
          <p>Makina, parça ve çalışan takibini tek panelden yönetin.</p>
          <ul>
            <li><Icon name="check" size={16} /> Canlı üretim takibi</li>
            <li><Icon name="check" size={16} /> Mesai, izin ve durum formları</li>
            <li><Icon name="check" size={16} /> Haftalık ve aylık raporlar</li>
          </ul>
        </div>
        <div className="login-card">
          <div className="login-pane">
            <div className="login-icon"><Icon name="lock" size={24} /></div>
            <h2>Yönetim Paneli</h2>
            <p>Devam etmek için şifrenizi girin.</p>
            {auto && <div className="info-line"><div className="spinner sm" /> Yetkili cihaz doğrulanıyor…</div>}
            {!isConfigured && <div className="form-error">Sunucu ayarı eksik: <code>.env</code> dosyasında VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY tanımlayın.</div>}
            <form onSubmit={submit} noValidate>
              <label className="field"><span>Şifre</span>
                <div className="pw-wrap">
                  <input className="input" type={show ? 'text' : 'password'} value={password}
                    onChange={(e) => { setPassword(e.target.value); setErr(''); }} autoFocus autoComplete="current-password" placeholder="Şifrenizi girin" />
                  <button type="button" className="icon-btn" onClick={() => setShow((v) => !v)} aria-label="Şifreyi göster/gizle">
                    <Icon name={show ? 'eyeoff' : 'eye'} size={16} /></button>
                </div></label>
              {err && <div className="form-error" role="alert">{err}</div>}
              <button className="btn primary block" disabled={busy}>{busy ? 'Giriş yapılıyor…' : 'Giriş Yap'}</button>
            </form>
            {remembered && (
              <button className="link-btn" onClick={forget}><Icon name="monitor" size={14} /> Bu cihaz yetkili — cihazı unut</button>
            )}
            {!hasSecureStore() && <small className="muted">Tarayıcı önizlemesi: cihaz kaydı yalnızca masaüstü uygulamasında çalışır.</small>}
          </div>
          <div className="login-divider" />
          <QrLogin onSuccess={success} disabled={auto} />
        </div>
      </main>
    </div>
  );
}
