// backend/src/excel/excel.service.ts
import * as XLSX from 'xlsx';
import * as fs from 'fs-extra';
import { join, dirname, resolve } from 'path';
import { Injectable, NotFoundException } from '@nestjs/common';

export type Patient = {
  id: number;
  firstName?: string;
  lastName?: string;
  age?: string;
  phone?: string;
  citizenId?: string;
  symptoms?: string;
  visitDate?: string;
  nextVisit?: string;
  status: number;         // 1=on, 0=soft-deleted
  createdAt: string;
  updatedAt: string;
};

@Injectable()
export class ExcelService {
  // ใช้ path ที่ชัวร์ทั้งตอน dev (ts-node) และตอน build (dist)
  private readonly filePath = resolve(__dirname, '../../data/report.xlsx');
  private readonly headers: (keyof Patient)[] = [
    'id', 'firstName', 'lastName', 'age', 'phone', 'citizenId', 'symptoms',
    'visitDate', 'nextVisit', 'status', 'createdAt', 'updatedAt',
  ];

  private ensureFileReady() {
    fs.ensureDirSync(dirname(this.filePath));
    if (!fs.existsSync(this.filePath)) {
      const wb = XLSX.utils.book_new();
      // สร้างชีทเปล่าที่มี Header ให้เรียงตาม this.headers
      const ws = XLSX.utils.json_to_sheet<Partial<Patient>>([], { header: this.headers as string[] });
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      XLSX.writeFile(wb, this.filePath);
    }
  }

  private readExcel(): Patient[] {
    this.ensureFileReady();
    const wb = XLSX.readFile(this.filePath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) return [];
    const rows = XLSX.utils.sheet_to_json<Patient>(ws, { defval: '' });
    // บังคับชนิด + เติมฟิลด์ที่ขาด (รองรับไฟล์เก่า)
    return rows.map((r, i) => ({
      id: Number(r.id ?? i + 1),
      firstName: r.firstName ?? '',
      lastName: r.lastName ?? '',
      age: r.age ?? '',
      phone: r.phone ?? '',
      citizenId: r.citizenId ?? '',
      symptoms: r.symptoms ?? '',
      visitDate: r.visitDate ?? '',
      nextVisit: r.nextVisit ?? '',
      status: r.status === 0 || r.status === 1 ? r.status : 1,
      createdAt: r.createdAt ?? new Date().toISOString(),
      updatedAt: r.updatedAt ?? new Date().toISOString(),
    }));
  }

  private writeExcel(data: Patient[]) {
    this.ensureFileReady();
    // เรียงคีย์ตาม headers เพื่อให้หัวตารางคงที่
    const normalized = data.map((r) => {
      const obj: any = {};
      this.headers.forEach((h) => (obj[h] = (r as any)[h] ?? ''));
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(normalized, { header: this.headers as string[] });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, this.filePath);
  }

  // ค้นหาจาก q (ชื่อ/เบอร์/บัตร), หรือระบุ field แบบละเอียด
  findAll(params?: { q?: string; name?: string; phone?: string; citizenId?: string; includeDeleted?: boolean }) {
    const { q = '', name = '', phone = '', citizenId = '', includeDeleted = false } = params ?? {};
    const all = this.readExcel();

    const qLower = q.trim().toLowerCase();
    const nameLower = name.trim().toLowerCase();
    const phoneLower = phone.trim();
    const cidLower = citizenId.trim();

    const filtered = all.filter((r) => {
      if (!includeDeleted && r.status !== 1) return false;

      const matchQ =
        !qLower ||
        (r.firstName?.toLowerCase().includes(qLower)) ||
        (r.lastName?.toLowerCase().includes(qLower)) ||
        (r.phone?.includes(qLower)) ||
        (r.citizenId?.includes(qLower));

      const matchName =
        !nameLower ||
        (r.firstName?.toLowerCase().includes(nameLower) || r.lastName?.toLowerCase().includes(nameLower));

      const matchPhone = !phoneLower || r.phone?.includes(phoneLower);
      const matchCid = !cidLower || r.citizenId?.includes(cidLower);

      return matchQ && matchName && matchPhone && matchCid;
    });

    // เรียงจาก ใหม่ -> เก่า
    filtered.sort((a, b) => Number(b.id) - Number(a.id));
    return filtered;
  }

  create(payload: Omit<Patient, 'id' | 'status' | 'createdAt' | 'updatedAt'>) {
    const data = this.readExcel();
    const newId = (data[data.length - 1]?.id || 0) + 1;
    const now = new Date().toISOString();
    const record: Patient = {
      id: newId,
      status: 1,
      createdAt: now,
      updatedAt: now,
      ...payload,
    };
    data.push(record);
    this.writeExcel(data);
    return record;
  }
  
  update(id: number, patch: Partial<Patient>) {
    const data = this.readExcel();
    const idx = data.findIndex(r => r.id === id);
    if (idx === -1) throw new NotFoundException('not found');
    const now = new Date().toISOString();
    data[idx] = { ...data[idx], ...patch, updatedAt: now };
    this.writeExcel(data);
    return data[idx];
  }

  softDelete(id: number) {
    const data = this.readExcel();
    const idx = data.findIndex((r) => r.id === id);
    if (idx === -1) throw new NotFoundException('not found');
    data[idx].status = 0;
    data[idx].updatedAt = new Date().toISOString();
    this.writeExcel(data);
    return { deleted: id };
  }

  restore(id: number) {
    const data = this.readExcel();
    const idx = data.findIndex((r) => r.id === id);
    if (idx === -1) throw new NotFoundException('not found');
    data[idx].status = 1;
    data[idx].updatedAt = new Date().toISOString();
    this.writeExcel(data);
    return { restored: id };
  }

  getFilePath() {
    return this.filePath;
  }
}
