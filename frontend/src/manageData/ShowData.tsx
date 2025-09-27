// src/manageData/ShowData.tsx
import React, { useEffect, useMemo, useState } from 'react';
import './manageDataDesign/show.css';

type Patient = {
  id: number;
  firstName?: string; lastName?: string; age?: string;
  phone?: string; citizenId?: string; symptoms?: string;
  visitDate?: string; nextVisit?: string;
  status: number; createdAt: string; updatedAt: string;
};

const API = 'http://localhost:4000/excel';

const safeFormatDate = (val?: string) => {
  if (!val) return '';
  const d = val.length <= 10 ? new Date(val + 'T00:00:00') : new Date(val);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
};

export default function ShowData() {
  const [rows, setRows] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);

  // สำหรับแก้ไข
  const [editing, setEditing] = useState<Patient | null>(null);
  const [saving, setSaving] = useState(false);

  const queryKey = useMemo(() => ({ q, includeDeleted }), [q, includeDeleted]);

  const fetchList = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (includeDeleted) params.set('includeDeleted', 'true');
    const res = await fetch(`${API}?${params.toString()}`);
    const data = await res.json();
    setRows(data);
  };

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      await fetchList();
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [queryKey]);

  const softDelete = async (id: number, firstName?: string, lastName?: string) => {
    const displayName = `${firstName ?? ''} ${lastName ?? ''}`.trim() || `ID ${id}`;
    const ok = window.confirm(`ยืนยันลบรายการของ : ${displayName}`);
    if (!ok) return;
    const res = await fetch(`${API}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    res.ok ? fetchList() : alert('ลบไม่สำเร็จ');
  };

  const restore = async (id: number) => {
    const ok = window.confirm(`ยืนยัน Restore รายการนี้ ?`);
    if (!ok) return;
    const res = await fetch(`${API}/${encodeURIComponent(id)}/restore`, { method: 'PATCH' });
    res.ok ? fetchList() : alert('Restore ไม่สำเร็จ');
  };

  /* ---------- จำกัดช่วงวันที่สำหรับ input type="date" ---------- */
  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  const today = new Date();
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(today.getMonth() - 1);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const TODAY = formatDate(today);
  const ONE_MONTH_AGO = formatDate(oneMonthAgo);
  const TOMORROW = formatDate(tomorrow); // ใช้ถ้าต้องการอนาคตเท่านั้น

  // clamp ค่าเก่าให้เข้าเงื่อนไขช่วง (กันบาง browser clear ค่าเมื่ออยู่นอกช่วง)
  const clamp = (val: string, min: string, max?: string) => {
    if (!val) return val;
    if (val < min) return min;
    if (max && val > max) return max;
    return val;
  };

  // === แก้ไข ===
  const openEdit = (r: Patient) => {
    const visit = clamp(r.visitDate ?? '', ONE_MONTH_AGO, TODAY);
    // ถ้าต้องการนัดถัดไป "อนาคตเท่านั้น" ให้ clamp ขั้นต่ำที่ TOMORROW
    const next = r.nextVisit && r.nextVisit < TOMORROW ? TOMORROW : r.nextVisit;
    setEditing({ ...r, visitDate: visit, nextVisit: next });
  };

  const saveEdit = async () => {
    if (!editing) return;

    // ตรวจเบอร์/บัตร (กันผิดหลุด)
    if (editing.phone && !/^\d{10}$/.test(editing.phone)) return alert('เบอร์โทรต้องมี 10 หลัก');
    if (editing.citizenId && !/^\d{13}$/.test(editing.citizenId)) return alert('เลขบัตรฯ ต้องมี 13 หลัก');

    setSaving(true);
    const res = await fetch(`${API}/${editing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    setSaving(false);
    if (res.ok) {
      setEditing(null);
      fetchList();
    } else {
      const data = await res.json().catch(()=> ({}));
      alert('แก้ไขไม่สำเร็จ: ' + (data?.message ?? ''));
    }
  };

  const digitOnly =
    (field: keyof Patient, len: number) =>
      (e: React.ChangeEvent<HTMLInputElement>) =>
        setEditing(ed => ed ? { ...ed, [field]: e.target.value.replace(/\D+/g, '').slice(0, len) } as Patient : ed);

  return (
    <div className="show-wrap">
      <h2>รายการ</h2>

      {/* ช่องค้นหาเดียว */}
      <div className="filters single">
        <input placeholder="ค้นหา (ชื่อ/เบอร์/บัตร)" value={q} onChange={e => setQ(e.target.value)} />
        <label className="check">
          <input type="checkbox" checked={includeDeleted} onChange={e => setIncludeDeleted(e.target.checked)} />
          แสดงที่ถูกลบ (status=0)
        </label>
      </div>

      {loading ? <div>กำลังโหลด…</div> : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th><th>ชื่อ</th><th>นามสกุล</th>
                <th>เบอร์โทร</th><th>บัตรประชาชน</th>
                <th>อาการ</th><th>นัดถัดไป</th><th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={8} style={{ textAlign:'center' }}>ไม่พบข้อมูล</td></tr>}
              {rows.map(r => (
                <tr key={r.id} className={r.status === 0 ? 'row-deleted' : ''}>
                  <td>{r.id}</td>
                  <td>{r.firstName}</td>
                  <td>{r.lastName}</td>
                  <td>{r.phone}</td>
                  <td>{r.citizenId}</td>
                  <td title={r.symptoms}>{r.symptoms?.slice(0, 20)}</td>
                  <td>{safeFormatDate(r.nextVisit)}</td>
                  <td style={{whiteSpace:'nowrap'}}>
                    {r.status === 1 ? (
                      <>
                        <button className="btn-secondary" onClick={() => openEdit(r)}>แก้ไข</button>{' '}
                        <button className="btn-danger" onClick={() => softDelete(r.id, r.firstName, r.lastName)}>ลบ</button>
                      </>
                    ) : (
                      <button className="btn-secondary" onClick={() => restore(r.id)}>Restore</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ======================== Edit Dialog ======================== */}
      {editing && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-title"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}
          onKeyDown={(e) => { if (e.key === 'Escape') setEditing(null); }}
        >
          <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="modal-header">
              <h3 id="edit-title">แก้ไขข้อมูล : {editing.firstName} {editing.lastName}</h3>
              <button className="icon-btn" aria-label="ปิดหน้าต่าง" onClick={() => setEditing(null)}>✕</button>
            </div>

            {/* Body */}
            <div className="modal-body">
              <div className="grid2">
                <label className="field">
                  <span>ชื่อ</span>
                  <input
                    value={editing.firstName ?? ''}
                    onChange={(e) => setEditing((ed) => (ed ? ({ ...ed, firstName: e.target.value }) : ed) as any)}
                    placeholder="ชื่อ"
                  />
                </label>

                <label className="field">
                  <span>นามสกุล</span>
                  <input
                    value={editing.lastName ?? ''}
                    onChange={(e) => setEditing((ed) => (ed ? ({ ...ed, lastName: e.target.value }) : ed) as any)}
                    placeholder="นามสกุล"
                  />
                </label>

                <label className="field">
                  <span>เบอร์โทร (10 หลัก)</span>
                  <input
                    value={editing.phone ?? ''}
                    onChange={digitOnly('phone', 10)}
                    placeholder="เช่น 0812345678"
                    inputMode="numeric"
                  />
                </label>

                <label className="field">
                  <span>เลขบัตรประชาชน (13 หลัก)</span>
                  <input
                    value={editing.citizenId ?? ''}
                    onChange={digitOnly('citizenId', 13)}
                    placeholder="เช่น 1234567890123"
                    inputMode="numeric"
                  />
                </label>

                <label className="field">
                  <span>วันที่มาพบ</span>
                  <input
                    type="date"
                    value={editing.visitDate ?? ''}
                    min={ONE_MONTH_AGO}  // ย้อนหลังได้สุด 1 เดือน
                    max={TODAY}          // ไม่เกินวันนี้
                    onChange={(e) =>
                      setEditing((ed) => (ed ? { ...ed, visitDate: e.target.value } : ed) as any)
                    }
                  />
                </label>

                <label className="field">
                  <span>นัดถัดไป</span>
                  <input
                    type="date"
                    value={editing.nextVisit ?? ''}
                    min={TOMORROW}       // อนาคตเท่านั้น (เริ่มพรุ่งนี้)
                    onChange={(e) =>
                      setEditing((ed) => (ed ? { ...ed, nextVisit: e.target.value } : ed) as any)
                    }
                  />
                </label>
              </div>

              <label className="field">
                <span>อาการ</span>
                <textarea
                  rows={3}
                  value={editing.symptoms ?? ''}
                  onChange={(e) => setEditing((ed) => (ed ? ({ ...ed, symptoms: e.target.value }) : ed) as any)}
                  placeholder="อาการโดยย่อ"
                />
              </label>
            </div>

            {/* Footer */}
            <div className="modal-footer">
              <button className="btn" onClick={() => setEditing(null)} disabled={saving}>ยกเลิก</button>
              <button className="btn btn-primary" onClick={saveEdit} disabled={saving}>
                {saving ? 'กำลังบันทึก…' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
