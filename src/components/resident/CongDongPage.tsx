import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye, Heart, ImagePlus, MessageCircle, Pin, Plus, Send, Trash2, Users, X, Megaphone, Check,
} from 'lucide-react';
import congDongService, {
  TRANG_THAI_BAI_VIET,
  thoiGianTuongDoi,
  type BaiVietCongDong,
  type BinhLuanBaiViet,
  type TepDinhKemBaiViet,
  type NguoiDangInfo,
} from '../../services/congDongService';
import type { Toast } from '../../data/mockResidentData';
import { confirmDelete } from '../../utils/alert';

const SO_ANH_TOI_DA = 5;
const DUNG_LUONG_ANH_TOI_DA = 5 * 1024 * 1024;

const mauTrangThai: Record<number, string> = {
  0: 'bg-amber-50 text-amber-700 ring-amber-200',
  1: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  2: 'bg-red-50 text-red-700 ring-red-200',
};

const mauLoai = [
  'bg-blue-50 text-blue-700',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-violet-50 text-violet-700',
  'bg-rose-50 text-rose-700',
];
const mauChuLoai = (ten: string) => {
  let h = 0;
  for (const ch of ten) h = (h + ch.charCodeAt(0)) % mauLoai.length;
  return mauLoai[h];
};

/* ---------- Lượt xem: mỗi người chỉ tính 1 lần cho mỗi bài ---------- */

// Tên khóa tính tại thời điểm dùng (không tính sẵn lúc nạp trang) để đổi tài khoản vẫn đúng
const khoaDaXem = () => `congdong_da_xem:${localStorage.getItem('hoVaTen') || ''}`;

function daXemRoi(id: number): boolean {
  try {
    return (JSON.parse(localStorage.getItem(khoaDaXem()) || '[]') as number[]).includes(id);
  } catch {
    return false;
  }
}

function danhDauDaXem(id: number) {
  try {
    const ds = JSON.parse(localStorage.getItem(khoaDaXem()) || '[]') as number[];
    ds.push(id);
    localStorage.setItem(khoaDaXem(), JSON.stringify(ds.slice(-1000)));
  } catch {
    /* bỏ qua */
  }
}

function chuCai(ten: string) {
  const p = ten.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return '?';
  if (p.length === 1) return p[0][0].toUpperCase();
  return (p[p.length - 2][0] + p[p.length - 1][0]).toUpperCase();
}

function Avatar({ ten, anh, size = 'size-11' }: { ten: string; anh?: string | null; size?: string }) {
  const [loi, setLoi] = useState(false);
  useEffect(() => { setLoi(false); }, [anh]);
  if (anh && !loi) {
    return (
      <img
        src={anh}
        alt={ten}
        onError={() => setLoi(true)}
        className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white`}
      />
    );
  }
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white ring-2 ring-white`}>
      {chuCai(ten)}
    </span>
  );
}

/* ---------- Modal xem ảnh lớn (Lightbox) ---------- */

function ModalXemAnh({
  danhSachAnh,
  currentIndex,
  onClose,
  onIndexChange,
}: {
  danhSachAnh: TepDinhKemBaiViet[];
  currentIndex: number;
  onClose: () => void;
  onIndexChange: (idx: number) => void;
}) {
  const tongSo = danhSachAnh.length;
  const hienTai = danhSachAnh[currentIndex];

  const sangTrai = useCallback(() => {
    onIndexChange((currentIndex - 1 + tongSo) % tongSo);
  }, [currentIndex, tongSo, onIndexChange]);

  const sangPhai = useCallback(() => {
    onIndexChange((currentIndex + 1) % tongSo);
  }, [currentIndex, tongSo, onIndexChange]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') sangTrai();
      if (e.key === 'ArrowRight') sangPhai();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, sangTrai, sangPhai]);

  useEffect(() => {
    const overflowCu = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflowCu;
    };
  }, []);

  if (!hienTai) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Nút đóng */}
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 hover:scale-105"
        title="Đóng (Esc)"
        aria-label="Đóng"
      >
        <X className="size-6" />
      </button>

      {/* Số thứ tự ảnh */}
      {tongSo > 1 && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-xs font-medium text-white/90 backdrop-blur">
          {currentIndex + 1} / {tongSo}
        </div>
      )}

      {/* Nút sang trái */}
      {tongSo > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            sangTrai();
          }}
          className="absolute left-4 z-10 flex size-12 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 hover:scale-110 active:scale-95"
          title="Ảnh trước (Mũi tên trái)"
          aria-label="Ảnh trước"
        >
          <ChevronLeft className="size-7" />
        </button>
      )}

      {/* Ảnh phóng to */}
      <div
        className="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={hienTai.url}
          alt={hienTai.ten || 'Hình ảnh'}
          className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain shadow-2xl transition duration-200 select-none"
        />
      </div>

      {/* Nút sang phải */}
      {tongSo > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            sangPhai();
          }}
          className="absolute right-4 z-10 flex size-12 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 hover:scale-110 active:scale-95"
          title="Ảnh tiếp theo (Mũi tên phải)"
          aria-label="Ảnh tiếp theo"
        >
          <ChevronRight className="size-7" />
        </button>
      )}
    </div>
  );
}

/* ---------- Lưới ảnh (tràn hết chiều ngang thẻ, kiểu Facebook/Instagram) ---------- */

function LuoiAnh({ anh }: { anh: TepDinhKemBaiViet[] }) {
  const [xemIndex, setXemIndex] = useState<number | null>(null);

  if (anh.length === 0) return null;

  const mo = (index: number, cls: string, extra?: React.ReactNode) => (
    <button
      key={anh[index].id}
      type="button"
      onClick={() => setXemIndex(index)}
      className={`relative block overflow-hidden bg-slate-100 text-left focus:outline-none ${cls}`}
    >
      <img
        src={anh[index].url}
        alt={anh[index].ten}
        className="size-full object-cover transition duration-300 hover:scale-[1.02]"
      />
      {extra}
    </button>
  );

  const con = anh.length - 3;
  return (
    <>
      {anh.length === 1 && <div>{mo(0, 'max-h-[640px] w-full')}</div>}
      {anh.length === 2 && (
        <div className="grid h-80 grid-cols-2 gap-0.5">
          {mo(0, 'h-full')}
          {mo(1, 'h-full')}
        </div>
      )}
      {anh.length >= 3 && (
        <div className="grid h-96 grid-cols-3 grid-rows-2 gap-0.5">
          {mo(0, 'col-span-2 row-span-2')}
          {mo(1, '')}
          {mo(2, '', con > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/55 text-3xl font-semibold text-white">
              +{con}
            </span>
          ))}
        </div>
      )}

      {/* Modal phóng to ảnh với 2 nút qua trái/phải */}
      {xemIndex !== null && (
        <ModalXemAnh
          danhSachAnh={anh}
          currentIndex={xemIndex}
          onClose={() => setXemIndex(null)}
          onIndexChange={setXemIndex}
        />
      )}
    </>
  );
}
/* ---------- Bình luận ---------- */

function BinhLuanSection({
  post,
  toast,
  onSoBinhLuan,
}: {
  post: BaiVietCongDong;
  toast: (t: Toast) => void;
  onSoBinhLuan: (n: number) => void;
}) {
  const [list, setList] = useState<BinhLuanBaiViet[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<BinhLuanBaiViet | null>(null);
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let huy = false;
    setLoading(true);
    congDongService
      .getChiTiet(post.id)
      .then(d => { if (!huy) setList(d.binhLuan); })
      .catch(e => toast({ message: e instanceof Error ? e.message : 'Không tải được bình luận', type: 'error' }))
      .finally(() => { if (!huy) setLoading(false); });
    return () => { huy = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id]);

  // Bấm "Trả lời": gắn tên người được trả lời vào đầu ô nhập (kiểu Facebook) và focus vào ô nhập
  const batDauTraLoi = (c: BinhLuanBaiViet) => {
    const moi = `@${c.nguoiBinhLuan.hoVaTen} `;
    const cu = replyTo ? `@${replyTo.nguoiBinhLuan.hoVaTen} ` : '';
    const conLai = cu && text.startsWith(cu) ? text.slice(cu.length) : text;
    setReplyTo(c);
    setText(moi + conLai);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const huyTraLoi = () => {
    if (replyTo) {
      const cu = `@${replyTo.nguoiBinhLuan.hoVaTen} `;
      if (text.startsWith(cu)) setText(text.slice(cu.length));
    }
    setReplyTo(null);
  };

  const gui = async () => {
    const noiDung = text.trim();
    if (!noiDung || sending) return;
    // Chỉ có mỗi tên người được trả lời, chưa viết nội dung
    if (replyTo && noiDung === `@${replyTo.nguoiBinhLuan.hoVaTen}`) return;

    setSending(true);
    try {
      const res = await congDongService.guiBinhLuan(post.id, noiDung, replyTo?.id);
      setList(prev => [...prev, res.data]);
      onSoBinhLuan(res.soBinhLuan);
      setText('');
      setReplyTo(null);
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Gửi bình luận thất bại', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const xoa = async (c: BinhLuanBaiViet) => {
    if (!(await confirmDelete('bình luận này'))) return;
    try {
      const res = await congDongService.xoaBinhLuan(c.id);
      setList(prev => prev.filter(x => x.id !== c.id && x.idBinhLuanCha !== c.id));
      if (replyTo?.id === c.id) setReplyTo(null);
      onSoBinhLuan(res.soBinhLuan);
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Xóa bình luận thất bại', type: 'error' });
    }
  };

  const goc = list.filter(c => c.idBinhLuanCha == null);
  const traLoi = (id: number) => list.filter(c => c.idBinhLuanCha === id);

  // Nếu nội dung bắt đầu bằng "@Tên" của một người đã bình luận thì hiện tên đó màu xanh, đậm (kiểu Facebook)
  const hienNoiDung = (noiDung: string) => {
    const ten = list
      .map(c => c.nguoiBinhLuan.hoVaTen)
      .filter(t => noiDung === `@${t}` || noiDung.startsWith(`@${t} `))
      .sort((a, b) => b.length - a.length)[0];
    if (!ten) return noiDung;
    return (
      <>
        <span className="font-semibold text-blue-600">{ten}</span>
        {noiDung.slice(ten.length + 1)}
      </>
    );
  };

  const dong = (c: BinhLuanBaiViet, con = false) => (
    <div key={c.id} className={`flex gap-2.5 ${con ? 'ml-11' : ''}`}>
      <Avatar ten={c.nguoiBinhLuan.hoVaTen} anh={c.nguoiBinhLuan.anhDaiDien} size="size-8" />
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl rounded-tl-md bg-slate-100 px-3.5 py-2">
          <p className="text-sm font-semibold text-slate-900">{c.nguoiBinhLuan.hoVaTen}</p>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{hienNoiDung(c.noiDung)}</p>
        </div>
        <div className="mt-1 flex gap-3 px-2 text-xs text-slate-400">
          <span>{thoiGianTuongDoi(c.ngayTao)}</span>
          <button onClick={() => batDauTraLoi(c)} className="font-medium hover:text-blue-600">Trả lời</button>
          {c.laCuaToi && <button onClick={() => xoa(c)} className="font-medium hover:text-red-600">Xóa</button>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      {loading ? (
        <p className="text-sm text-slate-400">Đang tải bình luận...</p>
      ) : goc.length === 0 ? (
        <p className="text-sm text-slate-400">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {goc.map(c => (
            <div key={c.id} className="flex flex-col gap-2.5">
              {dong(c)}
              {traLoi(c.id).map(r => dong(r, true))}
            </div>
          ))}
        </div>
      )}

      {replyTo && (
        <div className="mt-3 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
          <span>Đang trả lời <b>{replyTo.nguoiBinhLuan.hoVaTen}</b></span>
          <button onClick={huyTraLoi} aria-label="Hủy trả lời"><X className="size-3.5" /></button>
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          value={text}
          maxLength={1000}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && gui()}
          placeholder={replyTo ? `Trả lời ${replyTo.nguoiBinhLuan.hoVaTen}...` : 'Viết bình luận...'}
          className="h-11 flex-1 rounded-full border border-slate-200 bg-slate-50 px-5 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
        />
        <button
          onClick={gui}
          disabled={sending || !text.trim()}
          aria-label="Gửi bình luận"
          className="flex size-11 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-40"
        >
          <Send className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------- Modal xem danh sách người thích (Facebook-style) ---------- */

function ModalXemNguoiThich({
  soLuong,
  list,
  loading,
  daThich,
  onClose,
}: {
  soLuong: number;
  list: NguoiDangInfo[] | null;
  loading: boolean;
  daThich: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Fallback hiển thị người dùng hiện tại nếu API chưa trả về hoặc đang tải
  const tenHienTai = localStorage.getItem('hoVaTen') || 'Bạn';
  const anhHienTai = localStorage.getItem('anhDaiDien') || '';
  const canHoHienTai = localStorage.getItem('canHo') || '';

  const danhSachHienThi: NguoiDangInfo[] =
    list && list.length > 0
      ? list
      : daThich
        ? [{ id: -1, hoVaTen: tenHienTai, anhDaiDien: anhHienTai, canHo: canHoHienTai || undefined }]
        : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100">
        {/* Header với Tab cảm xúc phong cách Facebook */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-base">
              <span className="flex size-6 items-center justify-center rounded-full bg-rose-500 shadow-sm ring-2 ring-white">
                <Heart className="size-3.5 fill-white text-white" />
              </span>
              <span>Người đã bày tỏ cảm xúc</span>
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-600">
                {soLuong}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-600 transition"
            title="Đóng (Esc)"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Danh sách người thích */}
        <div className="flex-1 overflow-y-auto px-3 py-2 divide-y divide-slate-100 max-h-[60vh]">
          {loading && !list ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <div className="size-7 animate-spin rounded-full border-2 border-rose-500 border-t-transparent mb-2.5" />
              <p className="text-sm">Đang tải danh sách...</p>
            </div>
          ) : danhSachHienThi.length > 0 ? (
            <>
              {danhSachHienThi.map((u, idx) => (
                <div
                  key={u.id > 0 ? u.id : `fallback-${idx}`}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <Avatar ten={u.hoVaTen} anh={u.anhDaiDien} size="size-10" />
                      <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-rose-500 ring-2 ring-white shadow-sm">
                        <Heart className="size-2.5 fill-white text-white" />
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 leading-tight">
                        {u.hoVaTen}
                      </p>
                      {u.canHo ? (
                        <p className="truncate text-xs text-slate-500 mt-0.5">
                          Căn hộ {u.canHo}
                        </p>
                      ) : (
                        <p className="truncate text-xs text-slate-400 mt-0.5">Cư dân</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {list && list.length < soLuong && list.length > 0 && (
                <div className="py-2.5 text-center text-xs text-slate-400">
                  và {soLuong - list.length} người khác
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-400">
              Chưa có ai bày tỏ cảm xúc về bài viết này.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Thẻ bài viết ---------- */

function PostCard({
  post,
  toast,
  hienTrangThai,
  onChange,
  onDeleted,
}: {
  post: BaiVietCongDong;
  toast: (t: Toast) => void;
  hienTrangThai: boolean;
  onChange: (p: BaiVietCongDong) => void;
  onDeleted: (id: number) => void;
}) {
  const [moBinhLuan, setMoBinhLuan] = useState(false);
  const [luotXemMoi, setLuotXemMoi] = useState<number | null>(null);
  const [xemThem, setXemThem] = useState(false);
  const [moModalNguoiThich, setMoModalNguoiThich] = useState(false);
  const [nguoiThichList, setNguoiThichList] = useState<NguoiDangInfo[] | null>(null);
  const [dangTaiNguoiThich, setDangTaiNguoiThich] = useState(false);
  const [hoveringReactions, setHoveringReactions] = useState(false);
  const khungRef = useRef<HTMLElement>(null);
  const daDuyet = post.trangThai === 1;
  const luotXem = Math.max(post.luotXem, luotXemMoi ?? 0);
  const GIOI_HAN_KY_TU = 200;
  const noiDungDai = (post.noiDung?.length ?? 0) > GIOI_HAN_KY_TU;

  const loadNguoiThich = (force = false) => {
    if ((!nguoiThichList || force) && !dangTaiNguoiThich) {
      setDangTaiNguoiThich(true);
      congDongService
        .getNguoiThich(post.id)
        .then(res => setNguoiThichList(res))
        .catch(() => setNguoiThichList([]))
        .finally(() => setDangTaiNguoiThich(false));
    }
  };

  // Tính 1 lượt xem khi bài hiện ra màn hình (>= 50%), mỗi người chỉ 1 lần / bài, không tính bài của mình
  useEffect(() => {
    const el = khungRef.current;
    if (!el || !daDuyet || post.laCuaToi || daXemRoi(post.id) || !('IntersectionObserver' in window)) return;

    const quanSat = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting) || daXemRoi(post.id)) return;
      danhDauDaXem(post.id); // đánh dấu trước khi gọi API để không bị tính 2 lần
      quanSat.disconnect();
      congDongService.ghiNhanLuotXem(post.id).then(setLuotXemMoi).catch(() => {});
    }, { threshold: 0.5 });

    quanSat.observe(el);
    return () => quanSat.disconnect();
  }, [post.id, post.laCuaToi, daDuyet]);

  const thich = async () => {
    try {
      const res = await congDongService.tuongTac(post.id);
      onChange({ ...post, daThich: res.daThich, soLuotTuongTac: res.soLuotTuongTac });
      setNguoiThichList(null);
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Không thực hiện được', type: 'error' });
    }
  };

  const xoa = async () => {
    if (!(await confirmDelete('bài viết này'))) return;
    try {
      await congDongService.xoaBaiCuaToi(post.id);
      onDeleted(post.id);
      toast({ message: 'Đã xóa bài viết', type: 'success' });
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Xóa bài viết thất bại', type: 'error' });
    }
  };

  const anh = post.tepDinhKem.filter(t => t.loai.startsWith('image/'));

  return (
    <article ref={khungRef} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {post.ghimBaiViet && (
        <div className="flex items-center gap-1.5 bg-blue-50 px-4 py-1.5 text-xs font-medium text-blue-700">
          <Pin className="size-3.5" /> Bài viết được ghim bởi Ban quản lý
        </div>
      )}

      {/* Người đăng */}
      <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar ten={post.nguoiDang.hoVaTen} anh={post.nguoiDang.anhDaiDien} />
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight text-slate-900">{post.nguoiDang.hoVaTen}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-400">
              <span>{thoiGianTuongDoi(post.ngayTao)}</span>
              <span>·</span>
              <span className={`rounded-full px-2 py-0.5 font-medium ${mauChuLoai(post.tenLoaiBaiViet)}`}>{post.tenLoaiBaiViet}</span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {hienTrangThai && (
            <span className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${mauTrangThai[post.trangThai] ?? ''}`}>
              {TRANG_THAI_BAI_VIET[post.trangThai]}
            </span>
          )}
          {post.laCuaToi && (
            <button onClick={xoa} title="Xóa bài viết" className="rounded-full p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600">
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </header>

      {/* Nội dung */}
      <div className="px-4 pb-3">
        {post.tieuDe && <h3 className="text-[17px] font-bold leading-snug text-slate-900">{post.tieuDe}</h3>}
        <div className={`whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800 ${post.tieuDe ? 'mt-1' : ''}`}>
          {noiDungDai && !xemThem ? (
            <>
              {post.noiDung.slice(0, GIOI_HAN_KY_TU).trimEnd()}...{' '}
              <button
                type="button"
                onClick={() => setXemThem(true)}
                className="font-semibold text-slate-600 hover:text-blue-600 hover:underline cursor-pointer"
              >
                Xem thêm
              </button>
            </>
          ) : (
            <>
              {post.noiDung}
              {noiDungDai && xemThem && (
                <button
                  type="button"
                  onClick={() => setXemThem(false)}
                  className="ml-2 font-semibold text-slate-500 hover:text-blue-600 hover:underline cursor-pointer text-sm"
                >
                  Thu gọn
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <LuoiAnh anh={anh} />

      {hienTrangThai && post.trangThai === 0 && (
        <p className="mx-4 my-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Bài viết đang chờ Ban quản lý duyệt. Sau khi được duyệt sẽ hiển thị ở Bảng tin.
        </p>
      )}
      {hienTrangThai && post.trangThai === 2 && (
        <p className="mx-4 my-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          Bài viết không được duyệt nên không hiển thị trên Bảng tin.
        </p>
      )}

      {daDuyet ? (
        <>
          {/* Số liệu */}
          <div className="flex items-center justify-between px-4 py-2.5 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              {post.soLuotTuongTac > 0 && (
                <div
                  className="relative inline-flex items-center"
                  onMouseEnter={() => {
                    setHoveringReactions(true);
                    loadNguoiThich();
                  }}
                  onMouseLeave={() => setHoveringReactions(false)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMoModalNguoiThich(true);
                      loadNguoiThich();
                    }}
                    className="group inline-flex items-center gap-1.5 cursor-pointer text-slate-500 hover:text-slate-800 transition"
                    title="Xem ai đã bày tỏ cảm xúc"
                  >
                    <span className="flex size-5 items-center justify-center rounded-full bg-rose-500 shadow-sm transition group-hover:scale-110">
                      <Heart className="size-3 fill-white text-white" />
                    </span>
                    <span className="text-[13.5px] font-medium text-slate-600 group-hover:underline">
                      {post.soLuotTuongTac}
                    </span>
                  </button>

                  {/* Tooltip khi lia chuột giống Facebook */}
                  {hoveringReactions && (
                    <div className="absolute bottom-full left-0 mb-2 z-40 w-max max-w-[240px] rounded-xl bg-slate-900/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-sm pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                      <div className="font-semibold text-rose-300 pb-1 border-b border-slate-700/60 mb-1.5 flex items-center gap-1.5">
                        <Heart className="size-3.5 fill-rose-400 text-rose-400" />
                        <span>Thích ({post.soLuotTuongTac})</span>
                      </div>
                      {dangTaiNguoiThich && !nguoiThichList ? (
                        <span className="text-slate-300 text-[11px]">Đang tải...</span>
                      ) : nguoiThichList && nguoiThichList.length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {nguoiThichList.slice(0, 5).map(u => (
                            <span key={u.id} className="truncate font-medium text-slate-100">
                              {u.hoVaTen}
                            </span>
                          ))}
                          {nguoiThichList.length > 5 && (
                            <span className="text-slate-400 text-[11px] mt-0.5">
                              và {nguoiThichList.length - 5} người khác...
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span className="truncate font-medium text-slate-100">
                            {post.daThich ? (localStorage.getItem('hoVaTen') || 'Bạn') : `${post.soLuotTuongTac} người`}
                          </span>
                          {post.daThich && post.soLuotTuongTac > 1 && (
                            <span className="text-slate-400 text-[11px]">
                              và {post.soLuotTuongTac - 1} người khác...
                            </span>
                          )}
                        </div>
                      )}
                      {/* Tam giác mũi tên */}
                      <div className="absolute top-full left-3 -mt-1 border-4 border-transparent border-t-slate-900/95" />
                    </div>
                  )}
                </div>
              )}
            </span>
            <span className="flex items-center gap-3">
              {post.soBinhLuan > 0 && (
                <button onClick={() => setMoBinhLuan(v => !v)} className="hover:underline">{post.soBinhLuan} bình luận</button>
              )}
              <span className="flex items-center gap-1"><Eye className="size-4" />{luotXem}</span>
            </span>
          </div>

          {/* Thích / Bình luận */}
          <div className="mx-4 grid grid-cols-2 gap-1 border-t border-slate-100 py-1">
            <button
              onClick={thich}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition hover:bg-slate-100 ${post.daThich ? 'text-rose-600' : 'text-slate-600'}`}
            >
              <Heart className={`size-5 ${post.daThich ? 'fill-rose-500 text-rose-500' : ''}`} /> Thích
            </button>
            <button
              onClick={() => setMoBinhLuan(v => !v)}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition hover:bg-slate-100 ${moBinhLuan ? 'text-blue-600' : 'text-slate-600'}`}
            >
              <MessageCircle className="size-5" /> Bình luận
            </button>
          </div>

          {moBinhLuan && (
            <div className="px-4 pb-4">
              <BinhLuanSection post={post} toast={toast} onSoBinhLuan={n => onChange({ ...post, soBinhLuan: n })} />
            </div>
          )}
        </>
      ) : (
        <p className="px-4 pb-4 text-xs text-slate-400">Thích và bình luận sẽ mở sau khi bài được duyệt.</p>
      )}
      {moModalNguoiThich && (
        <ModalXemNguoiThich
          soLuong={post.soLuotTuongTac}
          list={nguoiThichList}
          loading={dangTaiNguoiThich}
          daThich={post.daThich}
          onClose={() => setMoModalNguoiThich(false)}
        />
      )}
    </article>
  );
}

/* ---------- Form đăng bài (hộp thoại) ---------- */

function DangBaiModal({
  loaiList,
  dangTaiLoai,
  thuLaiLoai,
  tenToi,
  anhToi,
  close,
  onPosted,
  toast,
}: {
  loaiList: string[];
  dangTaiLoai: boolean;
  thuLaiLoai: () => void;
  tenToi: string;
  anhToi?: string;
  close: () => void;
  onPosted: () => void;
  toast: (t: Toast) => void;
}) {
  const [loai, setLoai] = useState(loaiList[0] ?? '');
  const [tieuDe, setTieuDe] = useState('');
  const [noiDung, setNoiDung] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const urls = images.map(f => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [images]);

  useEffect(() => {
    if (!loai && loaiList.length) setLoai(loaiList[0]);
  }, [loaiList, loai]);

  const chonAnh = (files: FileList | null) => {
    if (!files) return;
    const hopLe: File[] = [];
    for (const f of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
        toast({ message: 'Ảnh chỉ chấp nhận JPG, PNG, WEBP', type: 'error' });
        continue;
      }
      if (f.size > DUNG_LUONG_ANH_TOI_DA) {
        toast({ message: `"${f.name}" vượt quá 5MB`, type: 'error' });
        continue;
      }
      hopLe.push(f);
    }
    const gop = [...images, ...hopLe];
    if (gop.length > SO_ANH_TOI_DA) toast({ message: `Chỉ được đính kèm tối đa ${SO_ANH_TOI_DA} ảnh`, type: 'error' });
    setImages(gop.slice(0, SO_ANH_TOI_DA));
  };

  const gui = async () => {
    if (!noiDung.trim()) { toast({ message: 'Vui lòng nhập nội dung bài viết', type: 'error' }); return; }
    setSending(true);
    try {
      await congDongService.dangBai({ tieuDe, noiDung, tenLoaiBaiViet: loai, images });
      toast({ message: 'Đã gửi bài viết, vui lòng chờ Ban quản lý duyệt', type: 'success' });
      onPosted();
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Đăng bài thất bại', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !sending && close()}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Đăng bài viết</h2>
            <p className="text-xs text-slate-400">Chia sẻ với cộng đồng cư dân Skyline Residence</p>
          </div>
          <button onClick={close} disabled={sending} aria-label="Đóng" className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-5 flex items-center gap-3">
            <Avatar ten={tenToi} anh={anhToi} />
            <div>
              <p className="font-semibold text-slate-900">{tenToi || 'Cư dân'}</p>
              <p className="text-xs text-slate-400">Bài viết sẽ được Ban quản lý duyệt trước khi hiển thị</p>
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="chu-de-bai-viet" className="mb-1.5 block text-sm font-medium text-slate-700">Chủ đề</label>
            {loaiList.length === 0 ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <span>{dangTaiLoai ? 'Đang tải danh sách chủ đề...' : 'Không tải được danh sách chủ đề.'}</span>
                {!dangTaiLoai && (
                  <button type="button" onClick={thuLaiLoai} className="font-semibold underline">Thử lại</button>
                )}
              </div>
            ) : (
              <div className="relative">
                <select
                  id="chu-de-bai-viet"
                  value={loai}
                  onChange={e => setLoai(e.target.value)}
                  className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white pl-4 pr-11 text-sm font-medium text-slate-800 outline-none transition hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                >
                  {loaiList.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              </div>
            )}
          </div>

          <input
            value={tieuDe}
            maxLength={250}
            onChange={e => setTieuDe(e.target.value)}
            placeholder="Tiêu đề (không bắt buộc)"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
          />
          <div className="relative mt-3">
            <textarea
              value={noiDung}
              maxLength={5000}
              onChange={e => setNoiDung(e.target.value)}
              placeholder="Bạn muốn chia sẻ điều gì với hàng xóm?"
              className="min-h-40 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            />
            <span className="absolute bottom-3 right-4 text-xs text-slate-400">{noiDung.length}/5000</span>
          </div>

          <div className="mt-4">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center transition hover:border-blue-300 hover:bg-blue-50/50">
              <ImagePlus className="size-6 text-blue-500" />
              <span className="text-sm font-medium text-slate-700">Thêm hình ảnh</span>
              <span className="text-xs text-slate-400">JPG, PNG, WEBP · tối đa {SO_ANH_TOI_DA} ảnh, mỗi ảnh 5MB ({images.length}/{SO_ANH_TOI_DA})</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={e => { chonAnh(e.target.files); e.target.value = ''; }}
              />
            </label>
            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {previews.map((u, i) => (
                  <div key={u} className="relative">
                    <img src={u} alt="" className="aspect-square w-full rounded-xl object-cover" />
                    <button
                      onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                      aria-label="Bỏ ảnh"
                      className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-1 text-white transition hover:bg-slate-900"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button onClick={close} disabled={sending} className="rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50">
            Hủy
          </button>
          <button
            onClick={gui}
            disabled={sending || !noiDung.trim() || !loai}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:shadow-lg disabled:opacity-50 disabled:shadow-none"
          >
            {sending ? 'Đang gửi...' : 'Đăng bài'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Trang Cộng đồng ---------- */

export default function CongDongPage({ toast }: { toast: (t: Toast) => void }) {
  const dangNhap = !!localStorage.getItem('token');
  const tenToi = localStorage.getItem('hoVaTen') || '';
  const anhToi = localStorage.getItem('anhDaiDien') || '';

  const [tab, setTab] = useState<'bangtin' | 'cuatoi'>('bangtin');
  const [posts, setPosts] = useState<BaiVietCongDong[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaiList, setLoaiList] = useState<string[]>([]);
  const [loaiLoc, setLoaiLoc] = useState('');
  const [dangTaiLoai, setDangTaiLoai] = useState(false);
  const [mo, setMo] = useState(false);
  const [xemThemChuDe, setXemThemChuDe] = useState(false);

  const load = useCallback(async () => {
    if (!dangNhap) return;
    setLoading(true);
    try {
      const res = tab === 'bangtin'
        ? await congDongService.getBangTin(1, 50, loaiLoc || undefined)
        : await congDongService.getBaiCuaToi(1, 100);
      setPosts(res.items);
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Không tải được bài viết', type: 'error' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dangNhap, tab, loaiLoc]);

  useEffect(() => { load(); }, [load]);

  // Chủ đề lấy từ bảng LoaiBaiViet qua API /api/congdong/loai
  const taiLoai = async () => {
    setDangTaiLoai(true);
    try {
      setLoaiList(await congDongService.getLoai());
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Không tải được danh sách chủ đề', type: 'error' });
    } finally {
      setDangTaiLoai(false);
    }
  };

  useEffect(() => {
    if (dangNhap) taiLoai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dangNhap]);

  const moForm = () => {
    setMo(true);
    if (loaiList.length === 0) taiLoai();
  };

  const nutDang = (
    <button
      onClick={moForm}
      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
    >
      <Plus className="size-4" /> Đăng bài
    </button>
  );

  if (!dangNhap) {
    return (
      <div className="mx-auto w-full max-w-[1000px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Vui lòng đăng nhập để xem và đăng bài trong cộng đồng.
        </div>
      </div>
    );
  }

  const capNhat = (p: BaiVietCongDong) => setPosts(prev => prev.map(x => (x.id === p.id ? p : x)));
  const daXoa = (id: number) => setPosts(prev => prev.filter(x => x.id !== id));
  const chonLoai = (l: string) => { setTab('bangtin'); setLoaiLoc(l); };

  const allLoai = ['', ...loaiList];
  const viTriCanhBao = allLoai.findIndex(l => l.toLowerCase().includes('cảnh báo') || l.toLowerCase().includes('an ninh'));
  const gioiHanLoai = viTriCanhBao !== -1 ? viTriCanhBao + 1 : 15;
  const dsLoaiHienThi = xemThemChuDe ? allLoai : allLoai.slice(0, gioiHanLoai);
  const coTheXemThemChuDe = allLoai.length > gioiHanLoai;

  const chipLoai = (l: string) => (
    <button
      key={l || 'all'}
      onClick={() => chonLoai(l)}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${tab === 'bangtin' && loaiLoc === l ? 'border-blue-600 bg-blue-600 font-medium text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'}`}
    >
      {l || 'Tất cả'}
    </button>
  );

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex w-full justify-center gap-6 items-start">
        {/* Cột trái: Chủ đề */}
        <aside className="hidden lg:block lg:w-[240px] xl:w-[260px] shrink-0 sticky top-20 self-start">
          <div className="flex flex-col gap-5">
            <div className="rounded-3xl border border-slate-100/90 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 px-1">
                <Megaphone className="size-4.5 stroke-[2.2] text-blue-600" />
                <h3 className="text-base font-bold tracking-tight text-slate-900">Chủ đề</h3>
              </div>
              <div
                className={`flex flex-col gap-1 pr-1.5 transition-all ${
                  xemThemChuDe
                    ? 'max-h-[560px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#94a3b8_#f1f5f9] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-thumb]:rounded-full'
                    : ''
                }`}
              >
                {dsLoaiHienThi.map(l => {
                  const isActive = tab === 'bangtin' && loaiLoc === l;
                  return (
                    <button
                      key={l || 'all'}
                      onClick={() => chonLoai(l)}
                      className={`cursor-pointer rounded-2xl px-3.5 py-2 text-left text-sm transition shrink-0 ${
                        isActive
                          ? 'bg-[#ebf3fe] font-semibold text-blue-600'
                          : 'font-medium text-slate-600 hover:bg-slate-50/80 hover:text-slate-900'
                      }`}
                    >
                      {l || 'Tất cả bài viết'}
                    </button>
                  );
                })}
              </div>

              {coTheXemThemChuDe && (
                <button
                  type="button"
                  onClick={() => setXemThemChuDe(prev => !prev)}
                  className="mt-1.5 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-left text-sm font-semibold text-blue-600 transition hover:bg-blue-50/80 cursor-pointer shrink-0"
                >
                  {xemThemChuDe ? (
                    <>
                      <ChevronUp className="size-4" /> Thu gọn
                    </>
                  ) : (
                    <>
                      <ChevronDown className="size-4" /> Xem thêm ({allLoai.length - gioiHanLoai})
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Cột giữa: Bảng tin */}
        <div className="mx-auto flex w-full min-w-0 max-w-[680px] flex-1 flex-col gap-4">
          {/* Ô soạn nhanh */}
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <Avatar ten={tenToi} anh={anhToi} size="size-10" />
            <button
              onClick={moForm}
              className="h-10 flex-1 rounded-full bg-slate-100 px-4 text-left text-sm text-slate-500 transition hover:bg-slate-200/70"
            >
              Bạn muốn chia sẻ điều gì với hàng xóm?
            </button>
            <button
              onClick={moForm}
              title="Thêm ảnh"
              className="flex size-10 items-center justify-center rounded-full text-emerald-600 transition hover:bg-emerald-50"
            >
              <ImagePlus className="size-5" />
            </button>
          </div>

          {/* Tab */}
          <div className="flex gap-6 border-b border-slate-200">
            {([['bangtin', 'Bảng tin'], ['cuatoi', 'Bài của tôi']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === key ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Chủ đề (mobile) */}
          {loaiList.length > 0 && (
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden">
              {['', ...loaiList].map(chipLoai)}
            </div>
          )}

          {/* Danh sách bài viết */}
          {loading && posts.length === 0 ? (
            <div className="flex flex-col gap-4">
              {[0, 1].map(i => (
                <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <div className="size-11 rounded-full bg-slate-200" />
                    <div className="flex-1 space-y-2"><div className="h-3 w-40 rounded bg-slate-200" /><div className="h-3 w-24 rounded bg-slate-100" /></div>
                  </div>
                  <div className="mt-4 space-y-2"><div className="h-3 rounded bg-slate-100" /><div className="h-3 w-4/5 rounded bg-slate-100" /></div>
                  <div className="-mx-4 mt-4 h-56 bg-slate-100" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-blue-50 text-blue-500"><Users className="size-7" /></span>
              <p className="mt-3 font-semibold text-slate-800">
                {tab === 'bangtin' ? 'Chưa có bài viết nào được duyệt' : 'Bạn chưa đăng bài viết nào'}
              </p>
              <p className="mt-1 text-sm text-slate-500">Hãy là người đầu tiên chia sẻ với hàng xóm của bạn.</p>
              <div className="mt-4">{nutDang}</div>
            </div>
          ) : (
            posts.map(p => (
              <PostCard key={p.id} post={p} toast={toast} hienTrangThai={tab === 'cuatoi'} onChange={capNhat} onDeleted={daXoa} />
            ))
          )}
        </div>

        {/* Cột phải: Quy tắc cộng đồng */}
        <aside className="hidden xl:block xl:w-[280px] shrink-0 sticky top-20 self-start">
          <div className="flex max-h-[calc(100vh-6rem)] flex-col gap-4 overflow-y-auto pr-1">
            <div className="relative overflow-hidden rounded-3xl border border-slate-100/90 bg-white p-4.5 shadow-xs sm:p-5">
              <div className="mb-3 flex items-center gap-2.5 px-1">
                <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xs">
                  <Check className="size-3 stroke-[3]" />
                </div>
                <h3 className="text-base font-bold tracking-tight text-slate-900">Quy tắc cộng đồng</h3>
              </div>
              <ul className="flex flex-col gap-2 text-xs leading-relaxed text-slate-600 sm:text-[12.5px]">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Tôn trọng, văn minh và lịch sự khi giao tiếp, thảo luận.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Không spam bình luận lặp lại, không gửi link rác hay mã độc.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Không đăng tin quảng cáo rác, dịch vụ cấm hay lừa đảo.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Giữ gìn trật tự chung, hạn chế làm ồn sau 22h00.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Đăng bài đúng chủ đề, thông tin trung thực và xác thực.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Tôn trọng quyền riêng tư và hình ảnh của cư dân khác.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Bảo vệ tài sản công cộng và giữ gìn vệ sinh chung tòa nhà.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Tuân thủ an toàn PCCC, không để đồ cản lối thoát hiểm.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Dắt thú cưng có dây xích, rọ mõm và luôn dọn vệ sinh.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>Bài viết được BQL duyệt; vi phạm nhiều lần sẽ bị tạm khóa.</span>
                </li>
              </ul>

              <div className="mt-4 border-t border-slate-100 pt-3.5 text-xs leading-relaxed">
                <p className="text-[12px] leading-normal text-slate-500">
                  Chung tay xây dựng Skyline Residence an toàn, gắn kết. Báo vi phạm qua mục Phản ánh đến BQL.
                </p>
                <div className="mt-2.5 flex flex-col gap-1 border-t border-slate-100 pt-2 text-[11.5px] font-medium text-slate-600">
                  <span>📞 <b className="text-slate-800">Hotline BQL:</b> 1900 1234 (Hỗ trợ 24/7)</span>
                  <span>🛡️ <b className="text-slate-800">An ninh / Bảo vệ:</b> 028.3888.9999</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {mo && (
        <DangBaiModal
          loaiList={loaiList}
          dangTaiLoai={dangTaiLoai}
          thuLaiLoai={taiLoai}
          tenToi={tenToi}
          anhToi={anhToi}
          close={() => setMo(false)}
          toast={toast}
          onPosted={() => { setMo(false); if (tab === 'cuatoi') load(); else setTab('cuatoi'); }}
        />
      )}
    </div>
  );
}
