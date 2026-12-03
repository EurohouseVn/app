'use client';

import Link from 'next/link';
import { FormEvent, useState, type CSSProperties } from 'react';
import { Building2, CheckCircle2, UserPlus } from 'lucide-react';
import { apiUrl } from '../../src/auth';
import { registerErrorMessage } from '../../src/lib/registerErrors';
import { ui } from '../../src/ui';

const fieldStyle: CSSProperties = {
  border: `1px solid ${ui.borderStrong}`,
  borderRadius: 12,
  padding: '13px 14px',
  fontSize: 15,
  color: ui.text,
  background: ui.surface,
  width: '100%',
  boxSizing: 'border-box',
};
const labelStyle: CSSProperties = { display: 'grid', gap: 6, color: ui.text, fontWeight: 600, fontSize: 14 };

export default function RegisterNppPage() {
  const [form, setForm] = useState({ businessName: '', contactName: '', email: '', phone: '', province: '', address: '', password: '', confirm: '', website: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ code: string } | null>(null);

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Mật khẩu nhập lại chưa khớp.');
      return;
    }
    setLoading(true);
    try {
      const { confirm: _confirm, ...payload } = form;
      const response = await fetch(`${apiUrl}/auth/register-npp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(registerErrorMessage(response.status, body?.message));
      setDone({ code: body.code });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Không gửi được hồ sơ.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', background: ui.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 520, background: ui.surface, border: `1px solid ${ui.border}`, borderRadius: 20, padding: 32 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: ui.brandText, background: ui.brandSoft, borderRadius: 999, padding: '6px 14px', fontWeight: 700, fontSize: 13 }}>
          <Building2 size={16} /> EUROHOUSE NPP
        </div>
        {done ? (
          <div style={{ display: 'grid', gap: 14, marginTop: 20 }}>
            <CheckCircle2 size={44} color={ui.success} />
            <h1 style={{ margin: 0, fontSize: 26, color: ui.text }}>Đã gửi hồ sơ đăng ký</h1>
            <p style={{ margin: 0, color: ui.textMuted, lineHeight: 1.6 }}>
              Mã quản lý NPP của bạn: <strong style={{ color: ui.text }}>{done.code}</strong>. Hồ sơ đang chờ Eurohouse duyệt; sau khi được duyệt bạn đăng nhập bằng email hoặc số điện thoại vừa đăng ký.
            </p>
            <Link href="/" style={{ color: ui.brandText, fontWeight: 700 }}>Về trang đăng nhập</Link>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 16, marginTop: 20 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 28, color: ui.text }}>Đăng ký nhà phân phối</h1>
              <p style={{ margin: '8px 0 0', color: ui.textMuted, fontSize: 14 }}>Nhập thông tin liên hệ. Hệ thống tự cấp mã quản lý NPP; tài khoản dùng được sau khi công ty duyệt.</p>
            </div>
            <label style={labelStyle}>Tên nhà phân phối *<input required style={fieldStyle} value={form.businessName} onChange={set('businessName')} placeholder="Ví dụ: NPP Nhôm kính Hải Phòng" /></label>
            <label style={labelStyle}>Người liên hệ *<input required style={fieldStyle} value={form.contactName} onChange={set('contactName')} placeholder="Họ và tên" autoComplete="name" /></label>
            <label style={labelStyle}>Email *<input required type="email" style={fieldStyle} value={form.email} onChange={set('email')} placeholder="npp@congty.vn" autoComplete="email" /></label>
            <label style={labelStyle}>Số điện thoại *<input required type="tel" style={fieldStyle} value={form.phone} onChange={set('phone')} placeholder="09xx xxx xxx" autoComplete="tel" /></label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={labelStyle}>Tỉnh/Thành phố<input style={fieldStyle} value={form.province} onChange={set('province')} placeholder="Hải Phòng" /></label>
              <label style={labelStyle}>Địa chỉ<input style={fieldStyle} value={form.address} onChange={set('address')} placeholder="Số nhà, đường..." /></label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={labelStyle}>Mật khẩu *<input required type="password" minLength={8} style={fieldStyle} value={form.password} onChange={set('password')} placeholder="Ít nhất 8 ký tự" autoComplete="new-password" /></label>
              <label style={labelStyle}>Nhập lại mật khẩu *<input required type="password" minLength={8} style={fieldStyle} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
            </div>
            {/* Ô bẫy bot: ẩn với người dùng thật. */}
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
            {error ? <p role="alert" style={{ margin: 0, color: ui.danger, background: ui.dangerSoft, padding: '10px 14px', borderRadius: 10, fontSize: 14, fontWeight: 600 }}>{error}</p> : null}
            <button type="submit" disabled={loading} style={{ border: 0, borderRadius: 12, background: ui.brand, color: '#fff', padding: '14px 20px', fontWeight: 700, fontSize: 15, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loading ? 0.7 : 1 }}>
              <UserPlus size={18} /> {loading ? 'Đang gửi...' : 'Gửi hồ sơ đăng ký'}
            </button>
            <p style={{ margin: 0, textAlign: 'center', color: ui.textMuted, fontSize: 14 }}>Đã có tài khoản? <Link href="/" style={{ color: ui.brandText, fontWeight: 700 }}>Đăng nhập</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}
