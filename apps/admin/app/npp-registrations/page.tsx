'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { AdminPage } from '../../src/AdminPage';
import { apiGet, apiSend } from '../../src/lib/api';
import {
  eyebrowStyle,
  ghostButtonStyle,
  inputStyle,
  pageTitleStyle,
  panelStyle,
  primaryButtonStyle,
  subtitleStyle,
  tableCellStyle,
  tableHeadStyle,
  ui,
} from '../../src/ui';

type RegistrationStatus = 'PENDING' | 'REJECTED';

type Registration = {
  userId: string;
  code: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  province: string;
  address: string;
  status: RegistrationStatus;
  rejectReason: string;
  createdAt: string;
  reviewedAt: string | null;
};

const tabs: { value: RegistrationStatus; label: string }[] = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'REJECTED', label: 'Đã từ chối' },
];

export default function NppRegistrationsPage() {
  const [status, setStatus] = useState<RegistrationStatus>('PENDING');
  const [items, setItems] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rejecting, setRejecting] = useState<Registration | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await apiGet<Registration[]>(`/admin/npp-registrations?status=${status}`));
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không tải được danh sách.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function approve(item: Registration) {
    setBusyId(item.userId);
    try {
      await apiSend(`/admin/npp-registrations/${item.userId}/approve`, 'POST', {});
      setMessage(`Đã duyệt ${item.businessName} (${item.code}). NPP có thể đăng nhập ngay.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không duyệt được.');
    } finally {
      setBusyId('');
    }
  }

  async function confirmReject() {
    if (!rejecting) return;
    setBusyId(rejecting.userId);
    try {
      await apiSend(`/admin/npp-registrations/${rejecting.userId}/reject`, 'POST', { reason });
      setMessage(`Đã từ chối hồ sơ ${rejecting.businessName}.`);
      setRejecting(null);
      setReason('');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không từ chối được.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminPage>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: 24, display: 'grid', gap: 20 }}>
        <div>
          <div style={eyebrowStyle}>Nhà phân phối</div>
          <h1 style={pageTitleStyle}>Hồ sơ NPP tự đăng ký</h1>
          <p style={subtitleStyle}>NPP chưa được duyệt thì chưa đăng nhập được vào chức năng NPP. Duyệt xong, tài khoản dùng được ngay với mã quản lý đã cấp.</p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatus(tab.value)}
              style={{ ...ghostButtonStyle, ...(status === tab.value ? { background: ui.brandSoft, color: ui.brandText, borderColor: ui.brand } : null) }}
            >
              {tab.label}
            </button>
          ))}
          <button type="button" onClick={() => void load()} style={{ ...ghostButtonStyle, marginLeft: 'auto' }}>
            <RefreshCw size={15} /> Tải lại
          </button>
        </div>

        {message ? <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 10, background: ui.surfaceMuted, color: ui.text, fontWeight: 600 }}>{message}</p> : null}

        <section style={{ ...panelStyle, padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Mã NPP', 'Nhà phân phối', 'Liên hệ', 'Khu vực', 'Ngày đăng ký', status === 'REJECTED' ? 'Lý do từ chối' : '', ''].map((head, index) => (
                  <th key={`${head}-${index}`} style={tableHeadStyle}>{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.userId}>
                  <td style={{ ...tableCellStyle, fontWeight: 700 }}>{item.code}</td>
                  <td style={tableCellStyle}>
                    <div style={{ fontWeight: 700 }}>{item.businessName}</div>
                    <div style={{ color: ui.textMuted, fontSize: 13 }}>{item.contactName}</div>
                  </td>
                  <td style={tableCellStyle}>
                    <div>{item.email}</div>
                    <div style={{ color: ui.textMuted, fontSize: 13 }}>{item.phone}</div>
                  </td>
                  <td style={tableCellStyle}>{[item.address, item.province].filter(Boolean).join(', ') || '—'}</td>
                  <td style={tableCellStyle}>{new Date(item.createdAt).toLocaleString('vi-VN')}</td>
                  <td style={tableCellStyle}>{status === 'REJECTED' ? item.rejectReason || '—' : ''}</td>
                  <td style={{ ...tableCellStyle, whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button type="button" disabled={busyId === item.userId} onClick={() => void approve(item)} style={primaryButtonStyle}>
                        <Check size={15} /> Duyệt
                      </button>
                      {item.status === 'PENDING' ? (
                        <button type="button" disabled={busyId === item.userId} onClick={() => { setRejecting(item); setReason(''); }} style={ghostButtonStyle}>
                          <X size={15} /> Từ chối
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!items.length ? (
                <tr>
                  <td colSpan={7} style={{ ...tableCellStyle, textAlign: 'center', color: ui.textMuted, padding: 32 }}>
                    {loading ? 'Đang tải...' : status === 'PENDING' ? 'Không có hồ sơ nào đang chờ duyệt.' : 'Chưa có hồ sơ nào bị từ chối.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>

        {rejecting ? (
          <div role="dialog" aria-modal="true" aria-label="Từ chối hồ sơ" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}>
            <div style={{ ...panelStyle, width: '100%', maxWidth: 460, display: 'grid', gap: 14 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: ui.text }}>Từ chối hồ sơ {rejecting.businessName}</h2>
              <label style={{ display: 'grid', gap: 6, fontWeight: 600, fontSize: 14, color: ui.text }}>
                Lý do (bắt buộc)
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Ví dụ: thông tin liên hệ không khớp" />
              </label>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setRejecting(null)} style={ghostButtonStyle}>Huỷ</button>
                <button type="button" disabled={!reason.trim() || busyId === rejecting.userId} onClick={() => void confirmReject()} style={{ ...primaryButtonStyle, opacity: reason.trim() ? 1 : 0.6 }}>Xác nhận từ chối</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminPage>
  );
}
