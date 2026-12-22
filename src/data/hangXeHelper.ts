import hangXeData from './danhsachhangxe.json';

export interface HangXeJson {
  metadata?: {
    title?: string;
    totalBrands?: number;
  };
  categories?: {
    xe_dap?: string[];
    xe_may?: string[];
    xe_hoi?: string[];
    [key: string]: string[] | undefined;
  };
  tat_ca?: string[];
}

const data = hangXeData as unknown as HangXeJson;

/**
 * Lấy toàn bộ danh sách hãng xe từ file JSON (453+ hãng xe).
 * Nếu có loại xe tương ứng, đưa các hãng xe của loại đó lên trước,
 * tiếp theo là các hãng xe còn lại trong file JSON để đảm bảo hiển thị đầy đủ tất cả hãng xe.
 * Không chứa tên quốc gia và không có từ "Khác".
 */
export function getHangXeByLoai(tenLoai?: string): string[] {
  const tatCa: string[] = data.tat_ca || [];
  const lower = (tenLoai || '').toLowerCase().trim();
  let catKey: 'xe_dap' | 'xe_may' | 'xe_hoi' | null = null;

  if (lower.includes('đạp') || lower.includes('dap') || lower.includes('bicycle') || lower.includes('bike')) {
    catKey = 'xe_dap';
  } else if (lower.includes('máy') || lower.includes('may') || lower.includes('motor') || lower.includes('moto')) {
    catKey = 'xe_may';
  } else if (
    lower.includes('ô tô') ||
    lower.includes('o to') ||
    lower.includes('hơi') ||
    lower.includes('hoi') ||
    lower.includes('car') ||
    lower.includes('oto')
  ) {
    catKey = 'xe_hoi';
  }

  const categories = data.categories || {};
  if (catKey && categories[catKey] && categories[catKey]!.length > 0) {
    const catList = categories[catKey]!;
    const catSet = new Set(catList);
    const remaining = tatCa.filter(b => !catSet.has(b));
    return [...catList, ...remaining];
  }

  return tatCa;
}

/**
 * Lấy toàn bộ tất cả hãng xe trong file JSON
 */
export function getTatCaHangXe(): string[] {
  return data.tat_ca || [];
}
