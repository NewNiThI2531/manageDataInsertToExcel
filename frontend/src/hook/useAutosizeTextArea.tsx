import { useEffect } from 'react';

export function useAutosizeTextArea(
  textArea: HTMLTextAreaElement | null,
  value: string,
  maxPx: number = Math.round(window.innerHeight * 0.45) // ~45vh
) {
  useEffect(() => {
    if (!textArea) return;
    // รีเซ็ตก่อนคำนวณ (เผื่อมีการลบ/ขึ้นบรรทัดใหม่)
    textArea.style.height = 'auto';
    // จำกัดความสูงสูงสุด
    const next = Math.min(textArea.scrollHeight, maxPx);
    textArea.style.height = `${next}px`;
    // ถ้าเกิน max ให้เลื่อนแทนการขยาย
    textArea.style.overflowY = textArea.scrollHeight > maxPx ? 'auto' : 'hidden';
  }, [textArea, value, maxPx]);
}
