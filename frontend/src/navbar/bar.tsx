import React from 'react';
import './bar.css';

type Props = {
  current: 'record' | 'show';
  onGoRecord: () => void;
  onGoShow: () => void;
};

export default function Bar({ current, onGoRecord, onGoShow }: Props) {
  return (
    <div className="topbar">
      <div className="brand">Manage Patient</div>
      <div className="right-controls">
        {current === 'show' ? (
          <button className="btn-primary" onClick={onGoRecord} aria-label="ไปหน้าเพิ่มข้อมูล">
            + เพิ่มข้อมูล
          </button>
        ) : (
          <button className="btn-secondary" onClick={onGoShow} aria-label="ไปหน้ารายการ">
            รายการ/ค้นหา
          </button>
        )}
      </div>
    </div>
  );
}
