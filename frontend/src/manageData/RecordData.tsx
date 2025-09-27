// src/manageData/RecordData.tsx
import React, { useMemo, useRef, useState } from 'react';
import './manageDataDesign/record.css';
import { useAutosizeTextArea } from '../hook/useAutosizeTextArea';

type FormState = {
  firstName: string; lastName: string; age: string;
  phone: string; citizenId: string; symptoms: string;
  visitDate: string; nextVisit: string;
};

const INITIAL: FormState = { firstName:'', lastName:'', age:'', phone:'', citizenId:'', symptoms:'', visitDate:'', nextVisit:'' };
const API = 'http://localhost:4000/excel';

// helpers วันที่
const fmt = (d: Date) => d.toISOString().slice(0,10); // YYYY-MM-DD
const today = new Date();
const oneMonthAgo = new Date(today); oneMonthAgo.setMonth(today.getMonth() - 1);
const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

export default function RecordData() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const symptomsRef = useRef<HTMLTextAreaElement>(null);
  useAutosizeTextArea(symptomsRef.current, form.symptoms);

  // ค่าช่วย set min/max ใน input
  const constraints = useMemo(() => ({
    visitMin: fmt(oneMonthAgo),
    visitMax: fmt(today),
    nextMin: fmt(tomorrow),
  }), []);

  const setOnlyDigits = (name: keyof FormState, maxLen: number) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value.replace(/\D+/g, '').slice(0, maxLen);
      setForm(s => ({ ...s, [name]: value }));
    };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(s => ({ ...s, [e.target.name]: e.target.value }));

  const validate = (): string | null => {
    if (!form.firstName.trim() && !form.lastName.trim()) return 'กรุณากรอกชื่อหรือนามสกุล';
    if (form.phone && form.phone.length !== 10) return 'เบอร์โทรต้องมี 10 หลัก';
    if (form.citizenId && form.citizenId.length !== 13) return 'เลขบัตรฯ ต้องมี 13 หลัก';
    if (form.visitDate) {
      if (form.visitDate < constraints.visitMin || form.visitDate > constraints.visitMax)
        return `วันที่มาพบ แค่ช่วง ${constraints.visitMin} ถึง ${constraints.visitMax}`;
    }
    if (form.nextVisit) {
      if (form.nextVisit < constraints.nextMin) return `วันนัดครั้งถัดไป ต้องไม่น้อยกว่า ${constraints.nextMin}`;
    }
    return null;
  };

  const handleSubmit = async () => {
    if (loading) return;
    const err = validate();
    if (err) { setNotice({ type:'error', text: err }); return; }

    setLoading(true); setNotice(null);
    try {
      const res = await fetch(API, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form) });
      if (res.ok) {
        setForm(INITIAL);
        setNotice({ type:'success', text:'บันทึกแล้ว!' });
        setTimeout(() => setNotice(null), 2200);
        firstInputRef.current?.focus();
      } else {
        const data = await res.json().catch(()=> ({}));
        setNotice({ type:'error', text:'บันทึกล้มเหลว: ' + (data?.message ?? 'ไม่ทราบสาเหตุ') });
      }
    } catch {
      setNotice({ type:'error', text:'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' });
    } finally { setLoading(false); }
  };

  return (
    <div className="record-wrap">
      <h1 className='header-text'>บันทึกข้อมูล</h1>
      {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}

      <div className="form">
        <input ref={firstInputRef} name="firstName" placeholder="ชื่อ" value={form.firstName} onChange={handleChange} />
        <input name="lastName" placeholder="นามสกุล" value={form.lastName} onChange={handleChange} />

        <input name="age" placeholder="อายุ" value={form.age} onChange={setOnlyDigits('age', 3)}
               inputMode="numeric" pattern="\d*" />

        <input name="phone" placeholder="เบอร์โทร (10 หลัก)" value={form.phone}
               onChange={setOnlyDigits('phone', 10)} inputMode="numeric" pattern="\d*" />

        <input name="citizenId" placeholder="เลขบัตรประชาชน (13 หลัก)" value={form.citizenId}
               onChange={setOnlyDigits('citizenId', 13)} inputMode="numeric" pattern="\d*" />

        <textarea
        ref={symptomsRef}
        className="auto-textarea"
        name="symptoms"
        placeholder="อาการ"
        value={form.symptoms}
        rows={5}                // เริ่ม 5 แถว แล้ว hook จะคุมความสูงให้เอง
        onChange={handleChange}
      />

        {/* วันที่: ใช้ date + จำกัดช่วง */}
        <input name="visitDate" type="date" value={form.visitDate} onChange={handleChange}
               min={constraints.visitMin} max={constraints.visitMax} />

        <input name="nextVisit" type="date" value={form.nextVisit} onChange={handleChange}
               min={constraints.nextMin} />

        <button onClick={handleSubmit} disabled={loading}>{loading ? 'กำลังบันทึก…' : 'บันทึก'}</button>
      </div>
    </div>
  );
}
