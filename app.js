/* Morrison IGCSE 0580 · v5+ Demo (Kế hoạch buổi → Vào buổi)
   Phiên bản demo tách riêng từ v5: gọn thanh điều khiển (glass header + Công cụ ▾),
   sửa 6 lỗi nền (printHW, async BTVN, Exam MCQ, bảng nháp HiDPI/tẩy, ?role=hs, Hiệu chỉnh),
   và khép vòng chấm nhanh BTVN buổi trước. */
(function () {
  'use strict';
  const IDX = window.M3IDX, G = window.M3GRADE;
  const QSP = new URLSearchParams(location.search);
  const ROLE = QSP.get('role') === 'hs' ? 'hs' : QSP.get('role') === 'ph' ? 'ph' : 'gv';
  const LV = ['Easy', 'Medium', 'Hard'];
  const ASSET_VER = 'next89';
  const KEY = 'm3_v5plus_demo_v1';
  const MSG_KEY = 'm3v5plus_msg';
  function safeSetItem(k, v) {
    try { localStorage.setItem(k, v); return true; }
    catch (e) { console.warn('localStorage write failed:', k, e); if (ROLE === 'gv') toast = '⚠ Không lưu được dữ liệu (bộ nhớ trình duyệt đầy hoặc bị chặn).'; return false; }
  }
  const hsStudentId = () => QSP.get('stu') || 'stu_phuc';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const strip = (h) => String(h == null ? '' : h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const noAcc = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const SECS = [];
  IDX.chapters.forEach((c) => c.sections.forEach((s) => SECS.push(Object.assign({ chNum: c.num, chTitle: c.title }, s))));
  const LIVE_CHS = () => IDX.chapters.filter((c) => c.sections.some((s) => s.types && s.types.length));
  const LIVE_CH_NUMS = () => new Set(LIVE_CHS().map((c) => String(c.num)));
  const secMeta = (sec) => SECS.find((s) => s.sec === sec);
  const secCls = (sec) => {
    const sub = parseInt(String(sec || '').split('.')[1], 10);
    return 'sc-' + (Number.isFinite(sub) && sub > 0 ? (sub - 1) % 7 : 0);
  };
  const TYPE = {};
  SECS.forEach((s) => (s.types || []).forEach((t) => { TYPE[t.code] = { t: t.t, tv: t.tv || '', sec: s.sec, secTitle: s.title, rel: t.rel, opt: t.opt, track: t.track, blockedLevels: t.blockedLevels, prereq: t.prereq }; }));
  const CH15_OLD_TO_NEW = {
    '15.3:LB': ['15.1', '15.1:LB'], '15.3:RF': ['15.1', '15.1:RF'], '15.3:SM': ['15.1', '15.1:SM'], '15.3:SV': ['15.1', '15.1:SV'], '15.3:AT': ['15.1', '15.1:AT'],
    '15.4:EX': ['15.2', '15.2:EX'], '15.4:SV': ['15.2', '15.2:SV'],
    '15.3:EL': ['15.3', '15.3:EL'], '15.5:SM': ['15.3', '15.3:PD'], '15.3:TT': ['15.3', '15.3:PD'], '15.5:IS': ['15.3', '15.3:IS'], '15.5:RP': ['15.3', '15.3:RP'], '15.5:AR': ['15.3', '15.3:AR'],
    '15.1:SC': ['15.4', '15.4:SC'], '15.1:RD': ['15.4', '15.4:SC'], '15.2:CB': ['15.4', '15.4:CB'], '15.2:RB': ['15.4', '15.4:RB'], '15.2:BS': ['15.4', '15.4:BR'], '15.3:BC': ['15.4', '15.4:BR'],
    '15.6:RA': ['15.5', '15.5:SY'], '15.6:SE': ['15.5', '15.5:SY'], '15.6:BE': ['15.5', '15.5:BE'], '15.6:LE': ['15.5', '15.5:LE'], '15.6:QE': ['15.5', '15.5:QE'],
    '15.6:SS': ['15.6', '15.6:SC'], '15.6:SA': ['15.6', '15.6:SC'], '15.6:CS': ['15.6', '15.6:SC'], '15.6:CA': ['15.6', '15.6:SC'], '15.6:AR': ['15.6', '15.6:AF'],
    '15.7:SS': ['15.6', '15.6:SC'], '15.7:SA': ['15.6', '15.6:SC'], '15.7:CS': ['15.6', '15.6:SC'], '15.7:CA': ['15.6', '15.6:SC'],
    '15.8:AF': ['15.6', '15.6:AF'], '15.8:RA': ['15.6', '15.6:AF'], '15.8:MA': ['15.6', '15.6:AF'], '15.7:BN': ['15.6', '15.6:BN'], '15.2:BT': ['15.6', '15.6:BN'],
    '15.9:FL': ['15.7', '15.7:FL'], '15.9:SD': ['15.7', '15.7:SD'], '15.9:LP': ['15.7', '15.7:LP'], '15.9:AF': ['15.7', '15.7:AF'],
  };
  const CH15_SEC_FALLBACK = { '15.1': '15.4', '15.2': '15.4', '15.3': '15.1', '15.4': '15.2', '15.5': '15.3', '15.6': '15.5', '15.7': '15.6', '15.8': '15.6', '15.9': '15.7' };
  const CH15_DROPPED = new Set(['15.3:CS', '15.3:CA', '15.5:AT', '15.1:SA', '15.1:SD']);
  function mapCh15Code(code) {
    if (!code || CH15_DROPPED.has(code)) return null;
    if (CH15_OLD_TO_NEW[code]) return CH15_OLD_TO_NEW[code];
    if (TYPE[code]) return [TYPE[code].sec, code];
    return null;
  }
  function normalizeCh15PlanOrder(arr) {
    if (!Array.isArray(arr) || !arr.length) return;
    const rank = {};
    SECS.filter((s) => String(s.chNum) === '15').forEach((s) => (s.types || []).forEach((t, idx) => { rank[t.code] = idx; }));
    for (let i = 0; i < arr.length;) {
      if (arr[i] && String(arr[i].sec || '').startsWith('15.')) {
        const s0 = arr[i].sec;
        let j = i;
        while (j < arr.length && arr[j] && arr[j].sec === s0) j++;
        const slice = arr.slice(i, j).sort((a, b) => (rank[a.code] ?? 999) - (rank[b.code] ?? 999));
        arr.splice(i, j - i, ...slice);
        i = j;
      } else i++;
    }
  }
  function migrateCh15V45(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj.plan)) {
      const seen = new Set(), out = [];
      obj.plan.forEach((it) => {
        if (!it || !it.code) return;
        const m = String(it.code).startsWith('15.') ? mapCh15Code(it.code) : [(TYPE[it.code] || {}).sec || it.sec, it.code];
        if (!m || seen.has(m[1])) return;
        seen.add(m[1]);
        out.push(Object.assign({}, it, { sec: m[0], code: m[1] }));
      });
      normalizeCh15PlanOrder(out);
      obj.plan = out;
    }
    if (Array.isArray(obj.hw)) {
      const seenH = new Set(), outH = [];
      obj.hw.forEach((h) => {
        if (!h || !h.code) return;
        const m = String(h.code).startsWith('15.') ? mapCh15Code(h.code) : [h.sec, h.code];
        if (!m || seenH.has(h.id)) return;
        seenH.add(h.id);
        outH.push(Object.assign({}, h, { sec: m[0], code: m[1] }));
      });
      obj.hw = outH;
    }
    const remapObj = (dict, valFn) => {
      if (!dict || typeof dict !== 'object') return {};
      const out = {};
      Object.entries(dict).forEach(([k, v]) => {
        if (String(k).startsWith('15.')) {
          const m = mapCh15Code(k);
          if (m && !(m[1] in out)) out[m[1]] = valFn ? valFn(v, m[0], m[1]) : v;
        } else out[k] = v;
      });
      return out;
    };
    if (obj.flags) obj.flags = remapObj(obj.flags, (f, s, c) => Object.assign({}, f, { sec: s, code: c }));
    if (obj.level) obj.level = remapObj(obj.level);
    if (obj.manualDone) obj.manualDone = remapObj(obj.manualDone);
    if (obj.recent) obj.recent = [...new Set(obj.recent.map((c) => (String(c).startsWith('15.') ? (mapCh15Code(c) || [])[1] : c)).filter(Boolean))];
    if (obj.fav) obj.fav = [...new Set(obj.fav.map((c) => (String(c).startsWith('15.') ? (mapCh15Code(c) || [])[1] : c)).filter(Boolean))];
    if (obj.code && String(obj.code).startsWith('15.')) {
      const m = mapCh15Code(obj.code);
      if (m) {
        if (m[1] !== obj.code) obj.cur = null;
        obj.sec = m[0]; obj.code = m[1];
      } else {
        const fb = CH15_SEC_FALLBACK[obj.sec] || '15.1';
        const sm = secMeta(fb) || secMeta('15.1');
        obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
      }
    } else if (obj.sec && String(obj.sec).startsWith('15.') && !secMeta(obj.sec)) {
      const fb = CH15_SEC_FALLBACK[obj.sec] || '15.1';
      const sm = secMeta(fb) || secMeta('15.1');
      obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
    }
  }

  const CH14_16_OLD_TO_NEW = {
    '14.1:GR': ['14.1', '14.1:GR'], '14.1:SX': ['14.1', '14.1:SX'], '14.1:AC': ['14.1', '14.1:SX'],
    '14.1:SM': ['14.1', '14.1:SM'], '14.1:S1': ['14.1', '14.1:S1'], '14.1:S2': ['14.1', '14.1:S2'],
    '14.1:FR': ['14.1', '14.1:FR'], '14.1:WP': ['14.1', '14.1:WP'],
    '14.2:NL': ['14.2', '14.2:NL'], '14.2:ND': ['14.2', '14.2:NL'], '14.2:IL': ['14.2', '14.2:IL'],
    '14.2:S1': ['14.2', '14.2:SL'], '14.2:S2': ['14.2', '14.2:SL'], '14.2:BS': ['14.2', '14.2:BS'],
    '14.2:FR': ['14.2', '14.2:FR'], '14.2:DB': ['14.2', '14.2:DB'], '14.2:WI': ['14.2', '14.2:WI'],
    '14.3:RU': ['14.3', '14.3:RU'], '14.3:VH': ['14.3', '14.3:VH'], '14.3:SL': ['14.3', '14.3:SL'],
    '14.3:SR': ['14.3', '14.3:SR'], '14.3:FI': ['14.3', '14.3:FI'], '14.3:IP': ['14.3', '14.3:IP'],
    '14.4:MO': ['14.5', '14.5:CM'], '14.4:NM': ['14.5', '14.5:CN'], '14.4:RF': ['14.5', '14.5:CQ'], '14.4:TP': ['14.5', '14.5:CT'],
    '14.5:MO': ['14.6', '14.6:QF'], '14.5:NM': ['14.6', '14.6:QF'], '14.5:NA': ['14.6', '14.6:QN'],
    '14.5:RF': ['14.6', '14.6:QR'], '14.5:CX': ['14.6', '14.6:QX'], '14.5:HQ': ['14.6', '14.6:HB'],
    '14.6:NM': ['14.4', '14.4:FN'], '14.6:NA': ['14.4', '14.4:FA'], '14.6:CF': ['14.4', '14.4:FC'],
    '14.6:TV': ['14.4', '14.4:FT'], '14.6:HQ': ['14.4', '14.4:FH'],
    '14.7:MS': ['14.7', '14.7:MS'], '14.7:BU': ['14.7', '14.7:MS'], '14.7:FS': ['14.7', '14.7:FS'],
    '14.7:MM': ['14.7', '14.7:MD'], '14.7:DM': ['14.7', '14.7:MD'], '14.7:AN': ['14.7', '14.7:AN'],
    '14.7:AL': ['14.7', '14.7:AL'], '14.7:AB': ['14.7', '14.7:AB'],
    '16.1:RD': ['16.1', '16.1:RD'], '16.1:DS': ['16.1', '16.1:DS'], '16.1:CO': ['16.1', '16.1:CO'],
    '16.1:LB': ['16.1', '16.1:LB'], '16.1:ES': ['16.1', '16.1:ES'], '16.1:RE': ['16.1', '16.1:RE'],
  };
  const CH14_16_SEC_FALLBACK = {
    '14.1': '14.1', '14.2': '14.2', '14.3': '14.3',
    '14.4': '14.5', '14.5': '14.6', '14.6': '14.4', '14.7': '14.7', '16.1': '16.1',
  };
  const CH14_16_RESET_UI_CODES = new Set([
    '14.1:GR', '14.1:SX', '14.1:AC',
    '14.2:NL', '14.2:ND', '14.2:IL', '14.2:S1', '14.2:S2', '14.2:DB',
    '14.3:RU', '14.3:SL', '14.3:IP',
    '14.4:MO', '14.4:NM', '14.4:RF', '14.4:TP',
    '14.5:MO', '14.5:NM', '14.5:NA', '14.5:RF', '14.5:CX', '14.5:HQ',
    '14.6:NM', '14.6:NA', '14.6:CF', '14.6:TV', '14.6:HQ',
    '14.7:MS', '14.7:BU', '14.7:MM', '14.7:DM',
    '16.1:CO', '16.1:LB',
  ]);
  const CH14_16_ID_TO_NEW = {"14.1|14.1|4|a":["14.1","14.1:GR","Hard"],"14.1|14.1|4|b":["14.1","14.1:GR","Hard"],"14.1:AC|t2|1":["14.1","14.1:GR","Hard"],"14.1|14.1|3|a":["14.1","14.1:SX","Easy"],"14.1|14.1|3|b":["14.1","14.1:SX","Easy"],"14.1|14.1|3|c":["14.1","14.1:SX","Easy"],"14.1|14.1|3|d":["14.1","14.1:SX","Easy"],"14.1:AC|t3|1":["14.1","14.1:SX","Easy"],"14.2:ND|t0|4":["14.2","14.2:NL",null],"14.2:ND|t0|x18":["14.2","14.2:NL",null],"14.2:ND|t0|x10":["14.2","14.2:NL",null],"14.2:ND|t0|x9":["14.2","14.2:NL",null],"14.2:ND|t0|2":["14.2","14.2:NL",null],"14.2:ND|t0|5":["14.2","14.2:NL",null],"14.2:ND|t0|6":["14.2","14.2:NL",null],"14.2:ND|t0|8":["14.2","14.2:NL",null],"14.2:ND|t0|x11":["14.2","14.2:NL",null],"14.2:ND|t0|x12":["14.2","14.2:NL",null],"14.2:ND|t0|x13":["14.2","14.2:NL",null],"14.2:ND|t0|x14":["14.2","14.2:NL",null],"14.2:ND|t0|x16":["14.2","14.2:NL",null],"14.2:ND|t0|x17":["14.2","14.2:NL",null],"14.2:ND|t0|x19":["14.2","14.2:NL",null],"14.2:ND|t0|x20":["14.2","14.2:NL",null],"14.2:ND|t0|x21":["14.2","14.2:NL",null],"14.2:ND|t0|x22":["14.2","14.2:NL",null],"14.2:ND|t0|x23":["14.2","14.2:NL",null],"14.2:ND|t0|7":["14.2","14.2:NL",null],"14.2:ND|t0|x15":["14.2","14.2:NL",null],"14.2:ND|t0|x24":["14.2","14.2:NL",null],"14.2:ND|t0|3":["14.2","14.2:NL",null],"14.2:ND|t0|1":["14.2","14.2:NL",null],"14.2|14.3|1|g":["14.2","14.2:NL",null],"14.2|14.3|1|h":["14.2","14.2:NL",null],"14.2|14.3|1|i":["14.2","14.2:NL",null],"IG-C-2025W-P1-V13-Q13#-":["14.2","14.2:NL",null],"IG-E-2026S-P2-V23-Q03#-":["14.2","14.2:NL",null],"IG-C-2026S-P1-V12-Q20#-":["14.2","14.2:NL",null],"IG-E-2025W-P4-V41-Q07#b":["14.2","14.2:DB",null],"14.2:S1|t0|4":["14.2","14.2:SL",null],"14.2:S1|t0|x20":["14.2","14.2:SL",null],"14.2:S1|t0|x26":["14.2","14.2:SL",null],"14.2:S1|t0|x28":["14.2","14.2:SL",null],"14.2:S1|t0|x16":["14.2","14.2:SL",null],"14.2:S1|t0|x14":["14.2","14.2:SL",null],"14.2:S1|t0|x19":["14.2","14.2:SL",null],"14.2:S1|t0|7":["14.2","14.2:SL",null],"14.2:S1|t0|x22":["14.2","14.2:SL",null],"14.2:S1|t0|9":["14.2","14.2:SL",null],"14.2:S1|t0|x17":["14.2","14.2:SL",null],"14.2:S1|t0|x11":["14.2","14.2:SL",null],"14.2:S1|t0|10":["14.2","14.2:SL",null],"14.2:S1|t0|8":["14.2","14.2:SL",null],"14.2:S1|t0|x18":["14.2","14.2:SL",null],"14.2:S1|t0|x29":["14.2","14.2:SL",null],"14.2:S1|t0|x12":["14.2","14.2:SL",null],"14.2:S1|t0|x13":["14.2","14.2:SL",null],"14.2:S1|t0|x21":["14.2","14.2:SL",null],"14.2:S1|t0|5":["14.2","14.2:SL",null],"14.2:S1|t0|x30":["14.2","14.2:SL",null],"14.2:S1|t0|x27":["14.2","14.2:SL",null],"14.2:S1|t0|x24":["14.2","14.2:SL",null],"14.2:S1|t0|x15":["14.2","14.2:SL",null],"14.2:S1|t0|x25":["14.2","14.2:SL",null],"14.2:S1|t0|x23":["14.2","14.2:SL",null],"14.2:S1|t0|2":["14.2","14.2:SL",null],"14.2:S1|t0|1":["14.2","14.2:SL",null],"14.2:S1|t0|3":["14.2","14.2:SL",null],"14.2:S1|t0|6":["14.2","14.2:SL",null],"14.2:S1|t1|x15":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x18":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x22":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x25":["14.2","14.2:SL","Medium"],"14.2:S1|t1|2":["14.2","14.2:SL","Medium"],"14.2:S1|t1|3":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x13":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x17":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x19":["14.2","14.2:SL","Medium"],"14.2:S1|t1|9":["14.2","14.2:SL","Medium"],"14.2:S1|t1|5":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x11":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x12":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x24":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x26":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x30":["14.2","14.2:SL","Medium"],"14.2:S1|t1|1":["14.2","14.2:SL","Medium"],"14.2:S1|t1|10":["14.2","14.2:SL","Medium"],"14.2:S1|t1|x27":["14.2","14.2:SL","Medium"],"14.2:S1|t1|4":["14.2","14.2:SL","Hard"],"14.2:S1|t1|6":["14.2","14.2:SL","Hard"],"14.2:S1|t1|8":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x14":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x29":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x16":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x20":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x23":["14.2","14.2:SL","Hard"],"14.2:S1|t1|7":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x21":["14.2","14.2:SL","Hard"],"14.2:S1|t1|x28":["14.2","14.2:SL","Hard"],"14.2|14.4|1|c":["14.2","14.2:SL",null],"14.2|14.4|1|a":["14.2","14.2:SL",null],"14.2|14.4|1|b":["14.2","14.2:SL",null],"14.2|14.4|1|d":["14.2","14.2:SL",null],"14.2|14.4|1|g":["14.2","14.2:SL",null],"IG-E-2016S-P2-V22-Q08#-":["14.2","14.2:SL",null],"IG-E-2018W-P2-V22-Q06#-":["14.2","14.2:SL",null],"14.2:S2|t0|4":["14.2","14.2:SL",null],"14.2:S2|t0|2":["14.2","14.2:SL",null],"14.2:S2|t0|x18":["14.2","14.2:SL",null],"14.2:S2|t0|6":["14.2","14.2:SL",null],"14.2:S2|t0|x11":["14.2","14.2:SL",null],"14.2:S2|t0|x13":["14.2","14.2:SL",null],"14.2:S2|t0|5":["14.2","14.2:SL",null],"14.2:S2|t0|9":["14.2","14.2:SL",null],"14.2:S2|t0|x19":["14.2","14.2:SL",null],"14.2:S2|t0|x30":["14.2","14.2:SL",null],"14.2:S2|t0|x17":["14.2","14.2:SL",null],"14.2|14.4|1|e":["14.2","14.2:SL",null],"14.2:S2|t0|7":["14.2","14.2:SL",null],"14.2:S2|t0|x21":["14.2","14.2:SL",null],"14.2:S2|t0|10":["14.2","14.2:SL",null],"14.2:S2|t0|3":["14.2","14.2:SL",null],"14.2:S2|t0|x29":["14.2","14.2:SL",null],"14.2:S2|t0|x16":["14.2","14.2:SL",null],"14.2:S2|t0|x22":["14.2","14.2:SL",null],"14.2:S2|t0|x25":["14.2","14.2:SL",null],"14.2:S2|t0|1":["14.2","14.2:SL",null],"14.2:S2|t0|8":["14.2","14.2:SL",null],"14.2:S2|t0|x12":["14.2","14.2:SL",null],"14.2:S2|t0|x27":["14.2","14.2:SL",null],"14.2:S2|t0|x23":["14.2","14.2:SL",null],"14.2:S2|t0|x24":["14.2","14.2:SL",null],"14.2:S2|t0|x26":["14.2","14.2:SL",null],"14.2:S2|t0|x14":["14.2","14.2:SL",null],"14.2:S2|t0|x20":["14.2","14.2:SL",null],"14.2:S2|t0|x28":["14.2","14.2:SL",null],"14.2:S2|t0|x15":["14.2","14.2:SL",null],"14.2|14.4|1|h":["14.2","14.2:SL",null],"14.2|14.4|1|i":["14.2","14.2:SL",null],"14.2:S2|t1|x27":["14.2","14.2:SL",null],"14.2:S2|t1|6":["14.2","14.2:SL",null],"14.2:S2|t1|x11":["14.2","14.2:SL",null],"14.2:S2|t1|x13":["14.2","14.2:SL",null],"14.2:S2|t1|x15":["14.2","14.2:SL",null],"14.2:S2|t1|x16":["14.2","14.2:SL",null],"14.2:S2|t1|x18":["14.2","14.2:SL",null],"14.2:S2|t1|x23":["14.2","14.2:SL",null],"14.2:S2|t1|x30":["14.2","14.2:SL",null],"14.2:S2|t1|5":["14.2","14.2:SL",null],"14.2:S2|t1|7":["14.2","14.2:SL",null],"14.2:S2|t1|x17":["14.2","14.2:SL",null],"14.2:S2|t1|x22":["14.2","14.2:SL",null],"14.2:S2|t1|x28":["14.2","14.2:SL",null],"14.2|14.4|1|k":["14.2","14.2:SL",null],"14.2|14.4|1|j":["14.2","14.2:SL",null],"14.2:S2|t1|x29":["14.2","14.2:SL",null],"14.2:S2|t1|2":["14.2","14.2:SL",null],"14.2:S2|t1|x14":["14.2","14.2:SL",null],"14.2:S2|t1|x12":["14.2","14.2:SL",null],"14.2:S2|t1|x20":["14.2","14.2:SL",null],"14.2:S2|t1|1":["14.2","14.2:SL",null],"14.2:S2|t1|3":["14.2","14.2:SL",null],"14.2:S2|t1|x21":["14.2","14.2:SL",null],"14.2:S2|t1|x24":["14.2","14.2:SL",null],"14.2:S2|t1|10":["14.2","14.2:SL",null],"14.2:S2|t1|4":["14.2","14.2:SL",null],"14.2:S2|t1|8":["14.2","14.2:SL",null],"14.2:S2|t1|9":["14.2","14.2:SL",null],"14.2:S2|t1|x26":["14.2","14.2:SL",null],"14.2:S2|t1|x19":["14.2","14.2:SL",null],"14.2:S2|t1|x25":["14.2","14.2:SL",null],"14.2|14.4|1|l":["14.2","14.2:SL",null],"IG-E-2023W-P2-V21-Q11#-":["14.2","14.2:SL",null],"IG-E-2026S-P4-V41-Q15#-":["14.2","14.2:SL",null],"IG-E-2023S-P2-V22-Q08#b":["14.2","14.2:SL",null],"14.3:RU|t1|x14":["14.3","14.3:SL",null],"14.3:RU|t1|x24":["14.3","14.3:SL",null],"14.3:RU|t1|3":["14.3","14.3:SL",null],"14.3:RU|t1|8":["14.3","14.3:SL",null],"14.3:RU|t1|x13":["14.3","14.3:SL",null],"14.3:RU|t1|x15":["14.3","14.3:SL",null],"14.3:RU|t1|5":["14.3","14.3:SL",null],"14.3:RU|t1|x16":["14.3","14.3:SL",null],"14.3:RU|t1|x22":["14.3","14.3:SL",null],"14.3:RU|t1|6":["14.3","14.3:SL",null],"14.3:RU|t1|x18":["14.3","14.3:SL",null],"14.3:RU|t1|x20":["14.3","14.3:SL",null],"14.3:RU|t1|4":["14.3","14.3:SL",null],"14.3:RU|t1|x10":["14.3","14.3:SL",null],"14.3:RU|t1|x9":["14.3","14.3:SL",null],"14.3:RU|t1|2":["14.3","14.3:SL",null],"14.3:RU|t1|1":["14.3","14.3:SL",null],"14.3:RU|t1|7":["14.3","14.3:SL",null],"14.3:RU|t1|x12":["14.3","14.3:SL",null],"14.3:RU|t1|x17":["14.3","14.3:SL",null],"14.3:RU|t1|x21":["14.3","14.3:SL",null],"14.3:RU|t1|x11":["14.3","14.3:SL",null],"14.3:RU|t1|x19":["14.3","14.3:SL",null],"14.3:RU|t1|x23":["14.3","14.3:SL",null],"IG-E-2017M-P4-V42-Q09#d.i":["14.3","14.3:IP",null],"IG-E-2019W-P4-V41-Q09#d.i":["14.3","14.3:IP",null],"14.5|14.9|1|a":["14.4","14.4:SF",null],"14.5|14.9|1|b":["14.4","14.4:SF",null],"14.5|14.9|1|c":["14.4","14.4:SF",null],"14.5|14.9|1|d":["14.4","14.4:SF",null],"14.5|14.9|1|g":["14.4","14.4:SF",null],"14.5|14.9|1|e":["14.4","14.4:SF",null],"14.5|14.9|1|o":["14.4","14.4:SF",null],"14.5|14.9|1|j":["14.4","14.4:SF",null],"14.5|14.9|1|m":["14.4","14.4:SF",null],"14.5|14.9|1|n":["14.4","14.4:SF",null],"14.5|14.9|1|f":["14.4","14.4:SF",null],"14.5|14.9|1|h":["14.4","14.4:SF",null],"14.5|14.9|1|i":["14.4","14.4:SF",null],"14.5|14.9|1|k":["14.4","14.4:SF",null],"14.5|14.9|1|l":["14.4","14.4:SF",null],"IG-E-2015S-P2-V22-Q21#b":["14.5","14.5:CQ",null],"14.4|14.7|2|b":["14.5","14.5:CQ",null],"14.4|14.7|2|a":["14.5","14.5:CQ",null],"14.4:MO|t1|4":["14.5","14.5:CQ",null],"14.4:MO|t1|x26":["14.5","14.5:CQ",null],"14.4:MO|t1|x13":["14.5","14.5:CQ",null],"14.4:MO|t1|x15":["14.5","14.5:CQ",null],"14.4:MO|t1|x19":["14.5","14.5:CQ",null],"14.4:MO|t1|x23":["14.5","14.5:CQ",null],"14.4:MO|t1|1":["14.5","14.5:CQ",null],"14.4:MO|t1|8":["14.5","14.5:CQ",null],"14.4:MO|t1|9":["14.5","14.5:CQ",null],"14.4:MO|t1|x20":["14.5","14.5:CQ",null],"14.4:MO|t1|x29":["14.5","14.5:CQ",null],"14.4:MO|t1|x30":["14.5","14.5:CQ",null],"14.4:MO|t1|x11":["14.5","14.5:CQ",null],"14.4:MO|t1|x12":["14.5","14.5:CQ",null],"14.4:MO|t1|x18":["14.5","14.5:CQ",null],"14.4:MO|t1|x21":["14.5","14.5:CQ",null],"IG-E-2020S-P4-V42-Q09#a.ii":["14.5","14.5:CQ",null],"14.4|14.7|3|b":["14.5","14.5:CQ",null],"14.4|14.7|3|a":["14.5","14.5:CQ",null],"14.4|14.7|2|c":["14.5","14.5:CQ",null],"14.4|14.7|2|d":["14.5","14.5:CQ",null],"14.4|14.7|2|e":["14.5","14.5:CQ",null],"14.4|14.7|2|f":["14.5","14.5:CQ",null],"14.4:MO|t1|10":["14.5","14.5:CQ",null],"14.4:MO|t1|x27":["14.5","14.5:CQ",null],"14.4:MO|t1|5":["14.5","14.5:CQ",null],"14.4:MO|t1|x17":["14.5","14.5:CQ",null],"14.4:MO|t1|x25":["14.5","14.5:CQ",null],"14.4:MO|t1|2":["14.5","14.5:CQ",null],"14.4:MO|t1|3":["14.5","14.5:CQ",null],"14.4:MO|t1|x14":["14.5","14.5:CQ",null],"14.4:MO|t1|x28":["14.5","14.5:CQ",null],"14.4:MO|t1|6":["14.5","14.5:CQ",null],"14.4:MO|t1|7":["14.5","14.5:CQ",null],"14.4:MO|t1|x16":["14.5","14.5:CQ",null],"14.4:MO|t1|x22":["14.5","14.5:CQ",null],"14.4:MO|t1|x24":["14.5","14.5:CQ",null],"14.4|14.8|2|a":["14.5","14.5:CQ",null],"14.4|14.8|2|b":["14.5","14.5:CQ",null],"14.4|14.8|2|d":["14.5","14.5:CQ",null],"14.4:NM|t1|5":["14.5","14.5:CQ",null],"14.4:NM|t1|6":["14.5","14.5:CQ",null],"14.4:NM|t1|x11":["14.5","14.5:CQ",null],"14.4:NM|t1|x16":["14.5","14.5:CQ",null],"14.4:NM|t1|x18":["14.5","14.5:CQ",null],"14.4:NM|t1|x26":["14.5","14.5:CQ",null],"14.4:NM|t1|x27":["14.5","14.5:CQ",null],"14.4:NM|t1|x28":["14.5","14.5:CQ",null],"14.4:NM|t1|x14":["14.5","14.5:CQ",null],"14.4:NM|t1|1":["14.5","14.5:CQ",null],"14.4:NM|t1|2":["14.5","14.5:CQ",null],"14.4:NM|t1|x15":["14.5","14.5:CQ",null],"14.4|14.8|2|e":["14.5","14.5:CQ",null],"14.4|14.8|2|f":["14.5","14.5:CQ",null],"14.4|14.8|2|c":["14.5","14.5:CQ",null],"14.4:NM|t1|10":["14.5","14.5:CQ",null],"14.4:NM|t1|7":["14.5","14.5:CQ",null],"14.4:NM|t1|9":["14.5","14.5:CQ",null],"14.4:NM|t1|x20":["14.5","14.5:CQ",null],"14.4:NM|t1|x22":["14.5","14.5:CQ",null],"14.4:NM|t1|x23":["14.5","14.5:CQ",null],"14.4:NM|t1|x24":["14.5","14.5:CQ",null],"14.4:NM|t1|x25":["14.5","14.5:CQ",null],"14.4:NM|t1|x29":["14.5","14.5:CQ",null],"14.4:NM|t1|x12":["14.5","14.5:CQ",null],"14.4:NM|t1|x13":["14.5","14.5:CQ",null],"14.4:NM|t1|x19":["14.5","14.5:CQ",null],"14.4:NM|t1|x21":["14.5","14.5:CQ",null],"14.4:NM|t1|3":["14.5","14.5:CQ",null],"14.4:NM|t1|4":["14.5","14.5:CQ",null],"14.4:NM|t1|8":["14.5","14.5:CQ",null],"14.4:NM|t1|x17":["14.5","14.5:CQ",null],"14.4:NM|t1|x30":["14.5","14.5:CQ",null],"IG-E-2021W-P4-V41-Q04#c":["14.6","14.6:QR",null],"IG-E-2026M-P2-V22-Q18#b":["14.6","14.6:QX",null],"IG-E-2023W-P4-V42-Q05#b.i":["14.6","14.6:QX",null],"cur|hq|r-E1":["14.6","14.6:HR",null],"cur|hq|r-E2":["14.6","14.6:HR",null],"cur|hq|r-E3":["14.6","14.6:HR",null],"cur|hq|r-E4":["14.6","14.6:HR",null],"cur|hq|r-E5":["14.6","14.6:HR",null],"cur|hq|r-E6":["14.6","14.6:HR",null],"cur|hq|r-E7":["14.6","14.6:HR",null],"cur|hq|r-E8":["14.6","14.6:HR",null],"cur|hq|r-E9":["14.6","14.6:HR",null],"cur|hq|r-E10":["14.6","14.6:HR",null],"cur|hq|r-E11":["14.6","14.6:HR",null],"cur|hq|r-E12":["14.6","14.6:HR",null],"cur|hq|r-E13":["14.6","14.6:HR",null],"cur|hq|r-E14":["14.6","14.6:HR",null],"cur|hq|r-E15":["14.6","14.6:HR",null],"cur|hq|r-E16":["14.6","14.6:HR",null],"cur|hq|r-E17":["14.6","14.6:HR",null],"cur|hq|r-E18":["14.6","14.6:HR",null],"cur|hq|r-E19":["14.6","14.6:HR",null],"cur|hq|r-E20":["14.6","14.6:HR",null],"cur|hq|r-E21":["14.6","14.6:HR",null],"cur|hq|r-E22":["14.6","14.6:HR",null],"cur|hq|r-E23":["14.6","14.6:HR",null],"cur|hq|r-E24":["14.6","14.6:HR",null],"cur|hq|r-E25":["14.6","14.6:HR",null],"cur|hq|r-E26":["14.6","14.6:HR",null],"cur|hq|r-E27":["14.6","14.6:HR",null],"cur|hq|r-E28":["14.6","14.6:HR",null],"cur|hq|r-E29":["14.6","14.6:HR",null],"cur|hq|r-E30":["14.6","14.6:HR",null],"cur|hq|r-E31":["14.6","14.6:HR",null],"cur|hq|r-E32":["14.6","14.6:HR",null],"cur|hq|r-E33":["14.6","14.6:HR",null],"cur|hq|r-M1":["14.6","14.6:HR",null],"cur|hq|r-M2":["14.6","14.6:HR",null],"cur|hq|r-M3":["14.6","14.6:HR",null],"cur|hq|r-M4":["14.6","14.6:HR",null],"cur|hq|r-M5":["14.6","14.6:HR",null],"cur|hq|r-M6":["14.6","14.6:HR",null],"cur|hq|r-M7":["14.6","14.6:HR",null],"cur|hq|r-M8":["14.6","14.6:HR",null],"cur|hq|r-M9":["14.6","14.6:HR",null],"cur|hq|r-M10":["14.6","14.6:HR",null],"cur|hq|r-M11":["14.6","14.6:HR",null],"cur|hq|r-M12":["14.6","14.6:HR",null],"cur|hq|r-M13":["14.6","14.6:HR",null],"cur|hq|r-M14":["14.6","14.6:HR",null],"cur|hq|r-M15":["14.6","14.6:HR",null],"cur|hq|r-M16":["14.6","14.6:HR",null],"cur|hq|r-M17":["14.6","14.6:HR",null],"cur|hq|r-M18":["14.6","14.6:HR",null],"cur|hq|r-M19":["14.6","14.6:HR",null],"cur|hq|r-M20":["14.6","14.6:HR",null],"cur|hq|r-M21":["14.6","14.6:HR",null],"cur|hq|r-M22":["14.6","14.6:HR",null],"cur|hq|r-M23":["14.6","14.6:HR",null],"cur|hq|r-M24":["14.6","14.6:HR",null],"cur|hq|r-M25":["14.6","14.6:HR",null],"cur|hq|r-M26":["14.6","14.6:HR",null],"cur|hq|r-M27":["14.6","14.6:HR",null],"cur|hq|r-M28":["14.6","14.6:HR",null],"cur|hq|r-M29":["14.6","14.6:HR",null],"cur|hq|r-M30":["14.6","14.6:HR",null],"cur|hq|r-M31":["14.6","14.6:HR",null],"cur|hq|r-M32":["14.6","14.6:HR",null],"cur|hq|r-M33":["14.6","14.6:HR",null],"cur|hq|r-M34":["14.6","14.6:HR",null],"cur|hq|r-M35":["14.6","14.6:HR",null],"cur|hq|r-M36":["14.6","14.6:HR",null],"cur|hq|14.9-Q7b":["14.6","14.6:HR",null],"cur|hq|r-H2":["14.6","14.6:HR",null],"cur|hq|r-H3":["14.6","14.6:HR",null],"cur|hq|r-H4":["14.6","14.6:HR",null],"cur|hq|r-H5":["14.6","14.6:HR",null],"cur|hq|r-H6":["14.6","14.6:HR",null],"cur|hq|r-H7":["14.6","14.6:HR",null],"cur|hq|r-H8":["14.6","14.6:HR",null],"cur|hq|r-H9":["14.6","14.6:HR",null],"cur|hq|r-H10":["14.6","14.6:HR",null],"cur|hq|r-H11":["14.6","14.6:HR",null],"cur|hq|r-H12":["14.6","14.6:HR",null],"cur|hq|r-H13":["14.6","14.6:HR",null],"cur|hq|r-H14":["14.6","14.6:HR",null],"cur|hq|r-H15":["14.6","14.6:HR",null],"cur|hq|r-H16":["14.6","14.6:HR",null],"cur|hq|r-H17":["14.6","14.6:HR",null],"cur|hq|r-H18":["14.6","14.6:HR",null],"cur|hq|r-H19":["14.6","14.6:HR",null],"cur|hq|r-H20":["14.6","14.6:HR",null],"cur|hq|r-H21":["14.6","14.6:HR",null],"cur|hq|r-H22":["14.6","14.6:HR",null],"cur|hq|r-H23":["14.6","14.6:HR",null],"cur|hq|r-H24":["14.6","14.6:HR",null],"cur|hq|r-H25":["14.6","14.6:HR",null],"cur|hq|r-H26":["14.6","14.6:HR",null],"cur|hq|r-H27":["14.6","14.6:HR",null],"cur|hq|r-H28":["14.6","14.6:HR",null],"cur|hq|r-H29":["14.6","14.6:HR",null],"cur|hq|r-H30":["14.6","14.6:HR",null],"cur|hq|r-H31":["14.6","14.6:HR",null],"cur|hq|r-H32":["14.6","14.6:HR",null],"cur|hq|r-H33":["14.6","14.6:HR",null],"cur|hq|r-H34":["14.6","14.6:HR",null],"cur|hq|r-H35":["14.6","14.6:HR",null],"cur|hq|r-H36":["14.6","14.6:HR",null],"14.7:BU|t0|10":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x19":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x27":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x28":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x29":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x16":["14.7","14.7:MS","Medium"],"14.7:BU|t0|6":["14.7","14.7:MS","Medium"],"14.7:BU|t0|9":["14.7","14.7:MS","Medium"],"14.7:BU|t0|5":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x14":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x15":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x17":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x20":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x30":["14.7","14.7:MS","Medium"],"14.7:BU|t0|1":["14.7","14.7:MS","Medium"],"14.7:BU|t0|4":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x12":["14.7","14.7:MS","Medium"],"14.7:BU|t0|2":["14.7","14.7:MS","Medium"],"14.7:BU|t0|3":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x18":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x21":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x22":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x24":["14.7","14.7:MS","Medium"],"14.7:BU|t0|7":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x11":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x23":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x26":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x13":["14.7","14.7:MS","Medium"],"14.7:BU|t0|8":["14.7","14.7:MS","Medium"],"14.7:BU|t0|x25":["14.7","14.7:MS","Medium"],"14.7|14.13|2|e":["14.7","14.7:MD",null],"14.7|14.13|2|h":["14.7","14.7:MD",null],"14.7|14.13|2|f":["14.7","14.7:MD",null],"IG-E-2022W-P2-V23-Q22#b":["14.7","14.7:MD",null],"14.7|14.12|5|f":["14.7","14.7:BR",null],"14.7:BU|t1|4":["14.7","14.7:BR",null],"14.7:BU|t1|x10":["14.7","14.7:BR",null],"14.7:BU|t1|x14":["14.7","14.7:BR",null],"14.7:BU|t1|x9":["14.7","14.7:BR",null],"14.7:BU|t1|1":["14.7","14.7:BR",null],"14.7:BU|t1|2":["14.7","14.7:BR",null],"14.7:BU|t1|3":["14.7","14.7:BR",null],"14.7:BU|t1|5":["14.7","14.7:BR",null],"14.7:BU|t1|6":["14.7","14.7:BR",null],"14.7:BU|t1|7":["14.7","14.7:BR",null],"14.7:BU|t1|x11":["14.7","14.7:BR",null],"14.7:BU|t1|x12":["14.7","14.7:BR",null],"14.7:BU|t1|x13":["14.7","14.7:BR",null],"14.7:BU|t1|x15":["14.7","14.7:BR",null],"14.7:BU|t1|x16":["14.7","14.7:BR",null],"14.7:BU|t1|x17":["14.7","14.7:BR",null],"14.7:BU|t1|x18":["14.7","14.7:BR",null],"14.7:BU|t1|x19":["14.7","14.7:BR",null],"14.7:BU|t1|x20":["14.7","14.7:BR",null],"14.7:BU|t1|x3":["14.7","14.7:BR",null],"14.7|14.13|2|g":["14.7","14.7:BR",null],"IG-C-2025M-P1-V12-Q16#b":["16.1","16.1:CR","Hard"],"16.1|16.1|4|b":["16.1","16.1:CR","Hard"],"16.1|16.1|5|b":["16.1","16.1:CR","Hard"],"16.1:LB|t1|17":["16.1","16.1:MP",null],"16.1:LB|t1|7":["16.1","16.1:MP",null],"16.1:LB|t1|15":["16.1","16.1:MP",null],"16.1:LB|t1|18":["16.1","16.1:MP",null],"16.1:LB|t1|19":["16.1","16.1:MP",null],"16.1:LB|t1|8":["16.1","16.1:MP",null],"16.1:LB|t1|x38":["16.1","16.1:MP",null],"16.1:LB|t1|x39":["16.1","16.1:MP",null],"16.1:LB|t1|x53":["16.1","16.1:MP",null],"16.1:LB|t1|13":["16.1","16.1:MP",null],"16.1:LB|t1|14":["16.1","16.1:MP",null],"16.1:LB|t1|16":["16.1","16.1:MP",null],"16.1:LB|t1|20":["16.1","16.1:MP",null],"16.1:LB|t1|9":["16.1","16.1:MP",null],"16.1:LB|t1|x21":["16.1","16.1:MP",null],"16.1:LB|t1|x23":["16.1","16.1:MP",null],"16.1:LB|t1|x28":["16.1","16.1:MP",null],"16.1:LB|t1|x35":["16.1","16.1:MP",null],"16.1:LB|t1|x47":["16.1","16.1:MP",null],"16.1:LB|t1|x33":["16.1","16.1:MP",null],"16.1:LB|t1|1":["16.1","16.1:MP",null],"16.1:LB|t1|12":["16.1","16.1:MP",null],"16.1:LB|t1|2":["16.1","16.1:MP",null],"16.1:LB|t1|3":["16.1","16.1:MP",null],"16.1:LB|t1|x22":["16.1","16.1:MP",null],"16.1:LB|t1|x30":["16.1","16.1:MP",null],"16.1:LB|t1|x31":["16.1","16.1:MP",null],"16.1:LB|t1|x36":["16.1","16.1:MP",null],"16.1:LB|t1|x45":["16.1","16.1:MP",null],"16.1:LB|t1|x56":["16.1","16.1:MP",null],"16.1:LB|t1|10":["16.1","16.1:MP",null],"16.1:LB|t1|11":["16.1","16.1:MP",null],"16.1:LB|t1|x24":["16.1","16.1:MP",null],"16.1:LB|t1|x52":["16.1","16.1:MP",null],"16.1:LB|t1|4":["16.1","16.1:MP",null],"16.1:LB|t1|5":["16.1","16.1:MP",null],"16.1:LB|t1|6":["16.1","16.1:MP",null],"16.1:LB|t1|x25":["16.1","16.1:MP",null],"16.1:LB|t1|x26":["16.1","16.1:MP",null],"16.1:LB|t1|x27":["16.1","16.1:MP",null],"16.1:LB|t1|x29":["16.1","16.1:MP",null],"16.1:LB|t1|x34":["16.1","16.1:MP",null],"16.1:LB|t1|x37":["16.1","16.1:MP",null],"16.1:LB|t1|x41":["16.1","16.1:MP",null],"16.1:LB|t1|x44":["16.1","16.1:MP",null],"16.1:LB|t1|x46":["16.1","16.1:MP",null],"16.1:LB|t1|x59":["16.1","16.1:MP",null],"16.1:LB|t1|x50":["16.1","16.1:MP",null],"16.1:LB|t0|12":["16.1","16.1:LB","Easy"],"16.1:LB|t0|4":["16.1","16.1:LB","Easy"],"16.1:LB|t0|x40":["16.1","16.1:LB","Easy"],"16.1:LB|t0|10":["16.1","16.1:LB","Easy"],"16.1:LB|t0|x33":["16.1","16.1:LB","Easy"],"16.1:LB|t0|1":["16.1","16.1:LB","Easy"],"16.1:LB|t0|9":["16.1","16.1:LB","Easy"],"16.1:LB|t0|3":["16.1","16.1:LB","Easy"],"16.1:LB|t0|2":["16.1","16.1:LB","Easy"],"IG-C-2026S-P3-V31-Q16#c.i":["16.1","16.1:LB","Hard"],"16.1|16.1|2|c":["16.1","16.1:LB","Hard"],"16.1|16.1|4|c":["16.1","16.1:LB","Hard"],"16.1|16.1|5|c":["16.1","16.1:LB","Hard"],"16.1:LB|t2|x29":["16.1","16.1:LB","Medium"],"16.1:LB|t2|1":["16.1","16.1:LB","Medium"],"16.1:LB|t2|6":["16.1","16.1:LB","Medium"],"16.1:LB|t2|2":["16.1","16.1:LB","Medium"],"16.1:LB|t2|11":["16.1","16.1:LB","Medium"],"16.1:LB|t2|10":["16.1","16.1:LB","Medium"],"16.1:LB|t2|20":["16.1","16.1:LB","Medium"],"16.1:LB|t2|9":["16.1","16.1:LB","Medium"],"16.1:LB|t2|x52":["16.1","16.1:LB","Medium"],"16.1:LB|t2|8":["16.1","16.1:LB","Medium"],"16.1:LB|t2|4":["16.1","16.1:LB","Medium"],"16.1:LB|t2|x34":["16.1","16.1:LB","Medium"],"16.1:LB|t2|19":["16.1","16.1:LB","Medium"],"16.1:LB|t2|7":["16.1","16.1:LB","Medium"],"16.1:LB|t2|3":["16.1","16.1:LB","Medium"],"16.1:LB|t2|x27":["16.1","16.1:LB","Medium"],"16.1:LB|t2|12":["16.1","16.1:LB","Medium"],"16.1:LB|t2|x43":["16.1","16.1:LB","Medium"]};
  const CH14_16_LV_RANK = { Easy: 0, Medium: 1, Hard: 2 };
  const isCh1416Code = (c) => /^(14\.[1-7]|16\.1):/.test(String(c || ''));
  const isCh1416Sec = (s) => /^(14\.[1-7]|16\.1)$/.test(String(s || ''));
  function mapCh1416Code(code, id) {
    if (id && CH14_16_ID_TO_NEW[id]) {
      const hit = CH14_16_ID_TO_NEW[id];
      return [hit[0], hit[1], hit[2] || null];
    }
    if (code && CH14_16_OLD_TO_NEW[code]) {
      const m = CH14_16_OLD_TO_NEW[code];
      return [m[0], m[1], null];
    }
    if (code && TYPE[code]) return [TYPE[code].sec, code, null];
    return null;
  }
  function normalizeCh1416PlanOrder(arr) {
    if (!Array.isArray(arr) || !arr.length) return;
    const rank = {};
    SECS.filter((s) => ['14', '16'].includes(String(s.chNum))).forEach((s) => (s.types || []).forEach((t, idx) => { rank[t.code] = idx; }));
    for (let i = 0; i < arr.length;) {
      if (arr[i] && isCh1416Sec(arr[i].sec)) {
        const s0 = arr[i].sec;
        let j = i;
        while (j < arr.length && arr[j] && arr[j].sec === s0) j++;
        const slice = arr.slice(i, j).sort((a, b) => (rank[a.code] ?? 999) - (rank[b.code] ?? 999));
        arr.splice(i, j - i, ...slice);
        i = j;
      } else i++;
    }
  }
  function mergeFlagEntry(prev, next, sec, code) {
    if (!prev) return Object.assign({}, next, { sec, code });
    const n1 = (prev.note || '').trim(), n2 = (next.note || '').trim();
    const note = n1 && n2 && n1 !== n2 ? (n1 + ' · ' + n2) : (n1 || n2);
    const r1 = CH14_16_LV_RANK[prev.level] ?? -1, r2 = CH14_16_LV_RANK[next.level] ?? -1;
    const level = (r1 >= r2 ? prev.level : next.level) || prev.level || next.level || 'Medium';
    return Object.assign({}, prev, next, {
      sec, code,
      checked: !!(prev.checked && next.checked),
      note,
      at: Math.max(+prev.at || 0, +next.at || 0),
      level,
    });
  }
  function migrateCh14_16(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.migr && obj.migr.ch14_16) return;
    const maxLv = (a, b) => ((CH14_16_LV_RANK[a] ?? -1) >= (CH14_16_LV_RANK[b] ?? -1) ? (a || b) : b);
    // Tier 1: ID-first on log, hw, calMeta
    if (Array.isArray(obj.log)) {
      obj.log = obj.log.map((e) => {
        if (!e || (!isCh1416Code(e.code) && !(e.id && CH14_16_ID_TO_NEW[e.id]))) return e;
        const m = mapCh1416Code(e.code, e.id);
        if (!m) return e;
        return Object.assign({}, e, { sec: m[0], code: m[1], level: m[2] || e.level });
      });
    }
    if (Array.isArray(obj.hw)) {
      const seenH = new Set(), outH = [];
      obj.hw.forEach((h) => {
        if (!h || !h.code) return;
        const m = (isCh1416Code(h.code) || (h.id && CH14_16_ID_TO_NEW[h.id])) ? mapCh1416Code(h.code, h.id) : [h.sec, h.code, null];
        if (!m) return;
        const hid = h.id || (m[1] + '|' + (h.at || outH.length));
        if (seenH.has(hid)) return;
        seenH.add(hid);
        outH.push(Object.assign({}, h, { sec: m[0], code: m[1], level: m[2] || h.level }));
      });
      obj.hw = outH;
    }
    if (obj.calMeta && typeof obj.calMeta === 'object') {
      const outCM = {};
      Object.entries(obj.calMeta).forEach(([id, meta]) => {
        if (!meta || (!isCh1416Code(meta.code) && !CH14_16_ID_TO_NEW[id])) { outCM[id] = meta; return; }
        const m = mapCh1416Code(meta.code, id);
        outCM[id] = m ? Object.assign({}, meta, { sec: m[0], code: m[1], lv: m[2] || meta.lv }) : meta;
      });
      obj.calMeta = outCM;
    }
    // Tier 2: plan, upNext, prevHw, level, adaptLv, adaptAt, flags, manualDone, recent, fav, sec/code
    const remapListCodeSec = (arr, dedupByNewCode) => {
      if (!Array.isArray(arr)) return arr;
      const seen = new Set(), out = [];
      arr.forEach((it) => {
        if (!it || !it.code) return;
        const m = isCh1416Code(it.code) ? mapCh1416Code(it.code) : [(TYPE[it.code] || {}).sec || it.sec, it.code];
        if (!m) return;
        if (dedupByNewCode && seen.has(m[1])) return;
        if (dedupByNewCode) seen.add(m[1]);
        out.push(Object.assign({}, it, { sec: m[0], code: m[1] }));
      });
      return out;
    };
    if (Array.isArray(obj.plan)) {
      obj.plan = remapListCodeSec(obj.plan, true);
      normalizeCh1416PlanOrder(obj.plan);
    }
    if (Array.isArray(obj.upNext)) obj.upNext = remapListCodeSec(obj.upNext, true);
    if (Array.isArray(obj.prevHw)) {
      obj.prevHw = obj.prevHw.map((p) => {
        if (!p || !Array.isArray(p.items)) return p;
        const byCode = {};
        p.items.forEach((it) => {
          if (!it || !it.code) return;
          const m = isCh1416Code(it.code) ? mapCh1416Code(it.code) : [it.sec, it.code];
          if (!m) return;
          const prev = byCode[m[1]];
          byCode[m[1]] = prev
            ? Object.assign({}, prev, { n: (+prev.n || 0) + (+it.n || 0), done: (+prev.done || 0) + (+it.done || 0), right: (+prev.right || 0) + (+it.right || 0) })
            : Object.assign({}, it, { sec: m[0], code: m[1] });
        });
        return Object.assign({}, p, { items: Object.values(byCode) });
      });
    }
    if (obj.flags && typeof obj.flags === 'object') {
      const outF = {};
      Object.entries(obj.flags).forEach(([k, v]) => {
        if (!isCh1416Code(k)) { outF[k] = v; return; }
        const m = mapCh1416Code(k);
        if (m) outF[m[1]] = mergeFlagEntry(outF[m[1]], v, m[0], m[1]);
      });
      obj.flags = outF;
    }
    if (obj.level && typeof obj.level === 'object') {
      const outL = {};
      Object.entries(obj.level).forEach(([k, v]) => {
        if (!isCh1416Code(k)) { outL[k] = v; return; }
        const m = mapCh1416Code(k);
        if (m) outL[m[1]] = outL[m[1]] ? maxLv(outL[m[1]], v) : v;
      });
      obj.level = outL;
    }
    if (obj.adaptLv && typeof obj.adaptLv === 'object') {
      const outAL = {};
      Object.entries(obj.adaptLv).forEach(([k, v]) => {
        if (!isCh1416Code(k)) { outAL[k] = v; return; }
        const m = mapCh1416Code(k);
        if (m) outAL[m[1]] = outAL[m[1]] ? maxLv(outAL[m[1]], v) : v;
      });
      obj.adaptLv = outAL;
    }
    if (obj.adaptAt && typeof obj.adaptAt === 'object') {
      const outAA = {};
      Object.entries(obj.adaptAt).forEach(([k, v]) => {
        if (!isCh1416Code(k)) { outAA[k] = v; return; }
        const m = mapCh1416Code(k);
        if (m) outAA[m[1]] = Math.max(+outAA[m[1]] || 0, +v || 0);
      });
      obj.adaptAt = outAA;
    }
    if (obj.manualDone && typeof obj.manualDone === 'object') {
      const outMD = {};
      Object.entries(obj.manualDone).forEach(([k, v]) => {
        if (!isCh1416Code(k)) { outMD[k] = v; return; }
        const m = mapCh1416Code(k);
        if (m) outMD[m[1]] = !!(outMD[m[1]] || v);
      });
      obj.manualDone = outMD;
    }
    if (Array.isArray(obj.recent)) obj.recent = [...new Set(obj.recent.map((c) => (isCh1416Code(c) ? (mapCh1416Code(c) || [])[1] : c)).filter(Boolean))];
    if (Array.isArray(obj.fav)) obj.fav = [...new Set(obj.fav.map((c) => (isCh1416Code(c) ? (mapCh1416Code(c) || [])[1] : c)).filter(Boolean))];
    // Roster-only nested structures
    if (obj.entranceTest && Array.isArray(obj.entranceTest.topics)) {
      obj.entranceTest.topics = obj.entranceTest.topics.map((t) => {
        if (!t || !isCh1416Code(t.code)) return t;
        const m = mapCh1416Code(t.code);
        return m ? Object.assign({}, t, { sec: m[0], code: m[1] }) : t;
      });
    }
    if (Array.isArray(obj.schedule)) {
      obj.schedule = obj.schedule.map((sch) => {
        if (!sch || typeof sch !== 'object') return sch;
        const s2 = Object.assign({}, sch);
        if (Array.isArray(s2.secs)) s2.secs = [...new Set(s2.secs.map((sc) => CH14_16_SEC_FALLBACK[sc] || sc))];
        if (Array.isArray(s2.classwork)) s2.classwork = remapListCodeSec(s2.classwork, false);
        if (Array.isArray(s2.hwItems)) s2.hwItems = remapListCodeSec(s2.hwItems, false);
        return s2;
      });
    }
    // Current sec / code (safe against already-valid v4 codes)
    if (obj.code && isCh1416Code(obj.code)) {
      const m = mapCh1416Code(obj.code);
      if (m) {
        if (m[1] !== obj.code) obj.cur = null;
        obj.sec = m[0]; obj.code = m[1];
      } else if (!TYPE[obj.code] && isCh1416Sec(obj.sec)) {
        const fb = CH14_16_SEC_FALLBACK[obj.sec] || '14.4';
        const sm = secMeta(fb) || firstSec();
        obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
      }
    } else if (obj.sec && isCh1416Sec(obj.sec) && !secMeta(obj.sec)) {
      const fb = CH14_16_SEC_FALLBACK[obj.sec] || '14.4';
      const sm = secMeta(fb) || firstSec();
      obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
    }
    // Reset stale UI state dicts ONLY for changed/merged/split Ch14/16 codes
    ['learn', 'lp', 'wi', 'patFilter'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => { if (CH14_16_RESET_UI_CODES.has(k)) delete d[k]; });
    });
    ['ls', 'we', 'fmSel', 'fmVar'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => {
        const c = k.split('|')[0];
        if (CH14_16_RESET_UI_CODES.has(c)) delete d[k];
      });
    });
    if (obj.dis && typeof obj.dis === 'object') {
      Object.keys(obj.dis).forEach((k) => {
        for (const rc of CH14_16_RESET_UI_CODES) {
          if (k.startsWith(rc)) { delete obj.dis[k]; break; }
        }
      });
    }
    obj.migr = obj.migr || {};
    obj.migr.ch14_16 = 1;
  }

  const CH21_24_OLD_TO_NEW = {
    '21.1:WR':['21.1','21.1:WR'],'21.1:RS':['21.1','21.1:WR'],'21.1:UC':['21.1','21.1:UC'],'21.1:MV':['21.1','21.1:MV'],'21.1:SH':['21.1','21.1:SH'],'21.1:TF':['21.1','21.1:TF'],'21.1:AL':['21.1','21.1:AL'],
    '21.2:FS':['21.2','21.2:FS'],'21.2:DR':['21.2','21.2:DR'],'21.2:MP':['21.2','21.2:DR'],'21.2:RD':['21.2','21.2:RD'],'21.2:DW':['21.2','21.2:RD'],'21.2:AR':['21.2','21.2:AR'],
    '21.3:UR':['21.3','21.3:UR'],'21.3:RA':['21.3','21.3:RA'],'21.3:DI':['21.3','21.3:DI'],'21.3:TI':['21.3','21.3:TI'],'21.3:SP':['21.3','21.3:SP'],'21.3:CU':['21.3','21.3:CU'],
    '21.4:DR':['21.4','21.4:DR'],'21.4:DM':['21.4','21.4:DM'],'21.4:DG':['21.4','21.4:DG'],'21.4:DD':['21.4','21.4:DD'],'21.4:QW':['21.4','21.4:QW'],
    '21.4:SR':['21.5','21.5:SR'],'21.4:SA':['21.5','21.5:SA'],'21.4:SD':['21.5','21.5:SD'],
    '21.5:RC':['21.6','21.6:PR'],'21.6:RC':['21.6','21.6:PR'],'21.5:DU':['21.6','21.6:DU'],'21.5:BB':['21.6','21.6:BB'],'21.5:DK':['21.6','21.6:GP'],'21.5:IU':['21.6','21.6:IP'],'21.6:IU':['21.6','21.6:IP'],
    '21.6:DK':['21.7','21.7:DK'],'21.6:IK':['21.7','21.7:IK'],'21.6:JV':['21.7','21.7:JV'],
    '22.1:WF':['22.1','22.1:WF'],'22.2:WF':['22.1','22.1:WF'],'22.1:SB':['22.1','22.1:SB'],'22.2:SB':['22.1','22.1:SB'],'22.2:SS':['22.1','22.1:SS'],
    '22.1:L1':['22.2','22.2:LS'],'22.1:L2':['22.2','22.2:LS'],'22.1:L3':['22.2','22.2:LB'],'22.1:WP':['22.2','22.2:WP'],'22.1:SP':['22.2','22.2:SP'],
    '22.1:QF':['22.3','22.3:QF'],'22.1:QN':['22.3','22.3:QN'],'22.1:QG':['22.3','22.3:QG'],
    '22.2:LN':['22.4','22.4:LN'],'22.2:BR':['22.4','22.4:BR'],'22.2:DN':['22.4','22.4:DN'],'22.2:SQ':['22.4','22.4:SQ'],'22.2:TW':['22.4','22.4:TW'],
    '22.3:EV':['22.5','22.5:EV'],'22.3:EA':['22.5','22.5:EA'],'22.3:SE':['22.5','22.5:SE'],'22.3:DR':['22.5','22.5:DR'],
    '22.3:CN':['22.6','22.6:CN'],'22.3:CF':['22.6','22.6:CF'],'22.3:IV':['22.6','22.6:IV'],'22.3:CK':['22.6','22.6:CK'],'22.3:IU':['22.6','22.6:IU'],
    '23.1:TR':['23.1','23.1:TR'],'23.1:RH':['23.1','23.1:RF'],'23.2:RH':['23.1','23.1:RF'],'23.1:RO':['23.1','23.1:RO'],'23.2:RO':['23.1','23.1:RO'],
    '23.1:EP':['23.1','23.1:EP'],'23.2:EP':['23.1','23.1:EP'],'23.1:SC':['23.1','23.1:SL'],
    '23.2:RD':['23.2','23.2:RD'],'23.2:EN':['23.2','23.2:EN'],'23.2:CM':['23.2','23.2:CM'],'23.1:ID':['23.2','23.2:CM'],
    '23.3:RD':['23.3','23.3:RD'],'23.3:DR':['23.3','23.3:DR'],'23.3:SM':['23.3','23.3:SM'],'23.3:CB':['23.3','23.3:CB'],'23.3:MG':['23.3','23.3:MG'],
    '23.3:PV':['23.4','23.4:PV'],'23.3:VP':['23.4','23.4:VP'],'23.3:RT':['23.4','23.4:RT'],'23.3:PF':['23.4','23.4:PF'],'23.3:PR':['23.4','23.4:PP'],
    '24.1:TI':['24.1','24.1:TO'],'24.2:TI':['24.1','24.1:TP'],'24.4:TT':['24.1','24.1:TT'],
    '24.3:V2':['24.2','24.2:VB'],'24.4:V2':['24.2','24.2:VB'],'24.3:V3':['24.2','24.2:V3'],
    '24.4:OS':['24.3','24.3:OS'],'24.4:TW':['24.3','24.3:TW'],'24.3:TC':['24.3','24.3:TC'],'24.4:TC':['24.3','24.3:TC'],
    '24.3:CP':['24.4','24.4:CV'],'24.4:CP':['24.4','24.4:CV'],
  };
  const CH21_24_SEC_FALLBACK = {
    '21.1':'21.1','21.2':'21.2','21.3':'21.3','21.4':'21.4','21.5':'21.6','21.6':'21.7',
    '22.1':'22.2','22.2':'22.4','22.3':'22.5',
    '23.1':'23.1','23.2':'23.2','23.3':'23.3',
    '24.1':'24.1','24.2':'24.1','24.3':'24.2','24.4':'24.3',
  };
  const CH21_24_RESET_UI_CODES = new Set([
    '21.1:WR','21.1:RS','21.2:DR','21.2:MP','21.2:RD','21.2:DW','21.4:DG','21.4:DM','21.5:RC','21.6:RC','21.5:IU','21.6:IU','21.6:DK','21.5:DK','21.6:JV',
    '22.1:WF','22.2:WF','22.1:SB','22.2:SB','22.1:L1','22.1:L2','22.3:IV',
    '23.1:RH','23.2:RH','23.1:RO','23.2:RO','23.1:EP','23.2:EP','23.1:SC','23.2:CM','23.1:ID','23.3:PR',
    '24.1:TI','24.2:TI','24.3:V2','24.4:V2','24.3:TC','24.4:TC','24.3:CP','24.4:CP',
  ]);
  const CH21_24_ID_TO_NEW = {"IG-E-2017S-P4-V42-Q09#a.i":["21.4","21.4:DG","Hard"],"21.4:DG|t0|11":["21.4","21.4:DG","Medium"],"21.4:DG|t0|18":["21.4","21.4:DG","Medium"],"21.4:DG|t0|2":["21.4","21.4:DG","Medium"],"21.4:DG|t0|3":["21.4","21.4:DG","Medium"],"21.4:DG|t0|7":["21.4","21.4:DG","Medium"],"21.4:DG|t0|10":["21.4","21.4:DG","Medium"],"21.4:DG|t0|17":["21.4","21.4:DG","Medium"],"21.4:DG|t0|19":["21.4","21.4:DG","Medium"],"21.4:DG|t0|4":["21.4","21.4:DG","Medium"],"21.4:DG|t0|5":["21.4","21.4:DG","Medium"],"21.4:DG|t0|6":["21.4","21.4:DG","Medium"],"21.4:DG|t0|8":["21.4","21.4:DG","Medium"],"21.4:DG|t0|9":["21.4","21.4:DG","Medium"],"21.4:DG|t0|1":["21.4","21.4:DG","Medium"],"21.4:DG|t0|12":["21.4","21.4:DG","Medium"],"21.4:DG|t0|13":["21.4","21.4:DG","Medium"],"21.4:DG|t0|14":["21.4","21.4:DG","Medium"],"IG-C-2019M-P3-V32-Q06#b":["21.4","21.4:DG","Hard"],"IG-C-2022S-P3-V32-Q06#a.iv":["21.4","21.4:DG","Hard"],"IG-C-2023S-P3-V31-Q08#a":["21.4","21.4:DG","Hard"],"IG-C-2023W-P3-V31-Q05#e":["21.4","21.4:DG","Hard"],"IG-E-2017S-P4-V42-Q09#a.ii":["21.4","21.4:DG","Hard"],"21.4:DG|t2|12":["21.4","21.4:DG","Easy"],"21.4:DG|t2|16":["21.4","21.4:DG","Easy"],"21.4:DG|t2|1":["21.4","21.4:DG","Easy"],"21.4:DG|t2|11":["21.4","21.4:DG","Easy"],"21.4:DG|t2|14":["21.4","21.4:DG","Easy"],"21.4:DG|t2|5":["21.4","21.4:DG","Easy"],"21.4:DG|t2|13":["21.4","21.4:DG","Easy"],"21.4:DG|t2|8":["21.4","21.4:DG","Easy"],"21.4:DG|t2|15":["21.4","21.4:DG","Easy"],"21.4:DG|t2|17":["21.4","21.4:DG","Easy"],"21.4:DG|t2|6":["21.4","21.4:DG","Easy"],"21.4:DG|t2|10":["21.4","21.4:DG","Easy"],"21.4:DG|t2|19":["21.4","21.4:DG","Easy"],"21.4:DG|t2|2":["21.4","21.4:DG","Easy"],"21.4:DG|t2|18":["21.4","21.4:DG","Easy"],"21.4:DG|t2|20":["21.4","21.4:DG","Easy"],"21.4:DG|t2|3":["21.4","21.4:DG","Easy"],"21.4:DG|t2|4":["21.4","21.4:DG","Easy"],"21.4:DG|t2|7":["21.4","21.4:DG","Easy"],"21.4:DG|t2|9":["21.4","21.4:DG","Easy"],"21.4:DM|t0|19":["21.4","21.4:DG","Medium"],"21.4:DM|t0|10":["21.4","21.4:DG","Medium"],"21.4:DM|t0|13":["21.4","21.4:DG","Medium"],"21.4:DM|t0|17":["21.4","21.4:DG","Medium"],"21.4:DM|t0|16":["21.4","21.4:DG","Medium"],"21.4:DM|t0|18":["21.4","21.4:DG","Medium"],"21.4:DM|t0|8":["21.4","21.4:DG","Medium"],"21.4:DM|t0|1":["21.4","21.4:DG","Medium"],"21.4:DM|t0|11":["21.4","21.4:DG","Medium"],"21.4:DM|t0|5":["21.4","21.4:DG","Medium"],"21.4:DM|t0|14":["21.4","21.4:DG","Medium"],"21.4:DM|t0|3":["21.4","21.4:DG","Medium"],"21.4:DM|t0|15":["21.4","21.4:DG","Medium"],"21.5:RC|t0|7":["21.6","21.6:PR","Easy"],"21.5:RC|t0|9":["21.6","21.6:PR","Easy"],"21.5:RC|t0|13":["21.6","21.6:PR","Easy"],"21.5:RC|t0|5":["21.6","21.6:PR","Easy"],"21.5:RC|t0|20":["21.6","21.6:PR","Easy"],"21.5:RC|t0|6":["21.6","21.6:PR","Easy"],"21.5:RC|t1|18":["21.6","21.6:PR","Medium"],"21.5:RC|t1|7":["21.6","21.6:PR","Medium"],"21.5:RC|t0|19":["21.6","21.6:PR","Easy"],"21.5:RC|t0|2":["21.6","21.6:PR","Easy"],"21.5:RC|t0|3":["21.6","21.6:PR","Easy"],"21.5:RC|t1|20":["21.6","21.6:PR","Medium"],"21.5:RC|t1|8":["21.6","21.6:PR","Medium"],"21.5:RC|t1|4":["21.6","21.6:PR","Medium"],"21.5:RC|t0|10":["21.6","21.6:PR","Easy"],"21.5:RC|t0|4":["21.6","21.6:PR","Easy"],"21.5:RC|t1|5":["21.6","21.6:PR","Medium"],"21.5:RC|t0|15":["21.6","21.6:PR","Easy"],"21.5:RC|t0|16":["21.6","21.6:PR","Easy"],"21.5:RC|t1|16":["21.6","21.6:PR","Medium"],"21.5:RC|t1|3":["21.6","21.6:PR","Medium"],"21.5:RC|t1|1":["21.6","21.6:PR","Medium"],"21.5:IU|t0|13":["21.6","21.6:IP","Easy"],"21.5:IU|t0|8":["21.6","21.6:IP","Easy"],"21.5:IU|t0|10":["21.6","21.6:IP","Easy"],"21.5:IU|t0|16":["21.6","21.6:IP","Easy"],"21.5:IU|t0|18":["21.6","21.6:IP","Easy"],"21.5:IU|t0|2":["21.6","21.6:IP","Easy"],"21.5:IU|t0|3":["21.6","21.6:IP","Easy"],"21.5:IU|t0|20":["21.6","21.6:IP","Easy"],"21.5:IU|t0|11":["21.6","21.6:IP","Easy"],"21.5:IU|t0|4":["21.6","21.6:IP","Easy"],"21.5:IU|t0|14":["21.6","21.6:IP","Easy"],"21.5:IU|t0|1":["21.6","21.6:IP","Easy"],"21.5:IU|t0|5":["21.6","21.6:IP","Easy"],"21.5:IU|t0|9":["21.6","21.6:IP","Easy"],"21.5:DK|t0|1":["21.6","21.6:GP","Hard"],"21.5:DK|t0|11":["21.6","21.6:GP","Hard"],"21.5:DK|t0|12":["21.6","21.6:GP","Hard"],"21.5:DK|t0|2":["21.6","21.6:GP","Hard"],"21.5:DK|t0|3":["21.6","21.6:GP","Hard"],"21.5:DK|t0|4":["21.6","21.6:GP","Hard"],"21.5:DK|t0|6":["21.6","21.6:GP","Hard"],"21.5:DK|t0|7":["21.6","21.6:GP","Hard"],"21.5:DK|t0|8":["21.6","21.6:GP","Hard"],"21.5:DK|t1|16":["21.6","21.6:GP","Easy"],"21.5:DK|t1|14":["21.6","21.6:GP","Easy"],"21.5:DK|t1|7":["21.6","21.6:GP","Easy"],"21.5:DK|t1|11":["21.6","21.6:GP","Easy"],"21.5:DK|t1|12":["21.6","21.6:GP","Easy"],"21.5:DK|t1|18":["21.6","21.6:GP","Easy"],"21.5:DK|t1|19":["21.6","21.6:GP","Easy"],"21.5:DK|t1|9":["21.6","21.6:GP","Easy"],"21.5:DK|t1|5":["21.6","21.6:GP","Medium"],"21.5:DK|t1|1":["21.6","21.6:GP","Medium"],"21.5:DK|t1|13":["21.6","21.6:GP","Medium"],"21.5:DK|t1|3":["21.6","21.6:GP","Medium"],"21.5:DK|t1|2":["21.6","21.6:GP","Medium"],"21.5:DK|t1|15":["21.6","21.6:GP","Medium"],"21.5:DK|t1|17":["21.6","21.6:GP","Medium"],"21.5:DK|t1|10":["21.6","21.6:GP","Medium"],"21.5:DK|t1|4":["21.6","21.6:GP","Medium"],"21.5:DK|t1|6":["21.6","21.6:GP","Medium"],"21.5:DK|t1|8":["21.6","21.6:GP","Medium"],"21.6:RC|t0|15":["21.6","21.6:PR","Hard"],"21.6:RC|t0|5":["21.6","21.6:PR","Hard"],"21.6:RC|t0|10":["21.6","21.6:PR","Hard"],"21.6:RC|t0|12":["21.6","21.6:PR","Hard"],"21.6:RC|t0|4":["21.6","21.6:PR","Hard"],"21.6:RC|t0|16":["21.6","21.6:PR","Hard"],"21.6:RC|t0|2":["21.6","21.6:PR","Hard"],"21.6:RC|t0|20":["21.6","21.6:PR","Hard"],"21.6:RC|t0|3":["21.6","21.6:PR","Hard"],"21.6:RC|t0|8":["21.6","21.6:PR","Hard"],"21.6:RC|t0|9":["21.6","21.6:PR","Hard"],"21.6:RC|t0|1":["21.6","21.6:PR","Hard"],"21.6:RC|t0|11":["21.6","21.6:PR","Hard"],"21.6:RC|t0|13":["21.6","21.6:PR","Hard"],"21.6:RC|t0|14":["21.6","21.6:PR","Hard"],"21.6:RC|t0|18":["21.6","21.6:PR","Hard"],"21.6:RC|t0|19":["21.6","21.6:PR","Hard"],"21.6:RC|t0|6":["21.6","21.6:PR","Hard"],"21.6:RC|t0|7":["21.6","21.6:PR","Hard"],"21.6:RC|t0|17":["21.6","21.6:PR","Hard"],"21.6|21.12|12|-":["21.7","21.7:EF","Medium"],"21.6:RC|t1|11":["21.7","21.7:EF","Easy"],"21.6:RC|t1|3":["21.7","21.7:EF","Easy"],"21.6:RC|t1|2":["21.7","21.7:EF","Easy"],"21.6:RC|t1|13":["21.7","21.7:EF","Easy"],"21.6:RC|t1|20":["21.7","21.7:EF","Easy"],"21.6:RC|t1|9":["21.7","21.7:EF","Easy"],"21.6:RC|t1|18":["21.7","21.7:EF","Easy"],"21.6:RC|t1|4":["21.7","21.7:EF","Easy"],"21.6:RC|t1|15":["21.7","21.7:EF","Easy"],"21.6:RC|t1|17":["21.7","21.7:EF","Easy"],"21.6:RC|t1|8":["21.7","21.7:EF","Easy"],"21.6:RC|t1|14":["21.7","21.7:EF","Easy"],"21.6:RC|t1|10":["21.7","21.7:EF","Easy"],"21.6:RC|t1|16":["21.7","21.7:EF","Easy"],"21.6:RC|t1|7":["21.7","21.7:EF","Easy"],"21.6:RC|t1|19":["21.7","21.7:EF","Easy"],"21.6:RC|t1|5":["21.7","21.7:EF","Easy"],"21.6:RC|t1|6":["21.7","21.7:EF","Easy"],"21.6:RC|t1|12":["21.7","21.7:EF","Easy"],"21.6:RC|t1|1":["21.7","21.7:EF","Easy"],"21.6|21.12|17|-":["21.7","21.7:EF","Hard"],"21.6:IU|t2|4":["21.7","21.7:EF","Medium"],"21.6:IU|t2|1":["21.7","21.7:EF","Medium"],"21.6:IU|t2|10":["21.7","21.7:EF","Medium"],"21.6:IU|t2|14":["21.7","21.7:EF","Medium"],"21.6:IU|t2|16":["21.7","21.7:EF","Medium"],"21.6:IU|t2|2":["21.7","21.7:EF","Medium"],"21.6:IU|t2|9":["21.7","21.7:EF","Medium"],"21.6:IU|t2|15":["21.7","21.7:EF","Medium"],"21.6:IU|t2|17":["21.7","21.7:EF","Medium"],"21.6:IU|t2|18":["21.7","21.7:EF","Medium"],"21.6:IU|t2|11":["21.7","21.7:EF","Medium"],"21.6:IU|t2|8":["21.7","21.7:EF","Medium"],"21.6:IU|t2|5":["21.7","21.7:EF","Medium"],"21.6:IU|t2|7":["21.7","21.7:EF","Medium"],"21.6:IU|t2|12":["21.7","21.7:EF","Medium"],"21.6:IU|t2|13":["21.7","21.7:EF","Medium"],"21.6:IU|t2|19":["21.7","21.7:EF","Medium"],"21.6:IU|t2|20":["21.7","21.7:EF","Medium"],"21.6:IU|t2|3":["21.7","21.7:EF","Medium"],"21.6:IU|t2|6":["21.7","21.7:EF","Medium"],"IG-E-2022S-P2-V22-Q18#b":["21.7","21.7:EF","Medium"],"IG-E-2021W-P4-V42-Q06#e":["21.7","21.7:EF","Hard"],"IG-E-2022W-P4-V42-Q06#f.ii":["21.7","21.7:EF","Hard"],"21.6:IU|t1|1":["21.7","21.7:EF","Hard"],"21.6:IU|t1|10":["21.7","21.7:EF","Hard"],"21.6:IU|t1|13":["21.7","21.7:EF","Hard"],"21.6:IU|t1|17":["21.7","21.7:EF","Hard"],"21.6:IU|t1|18":["21.7","21.7:EF","Hard"],"21.6:IU|t1|7":["21.7","21.7:EF","Hard"],"21.6:IU|t1|8":["21.7","21.7:EF","Hard"],"21.6:IU|t1|15":["21.7","21.7:EF","Hard"],"21.6:IU|t1|5":["21.7","21.7:EF","Hard"],"21.6:IU|t1|6":["21.7","21.7:EF","Hard"],"21.6:IU|t1|16":["21.7","21.7:EF","Hard"],"21.6:IU|t1|11":["21.7","21.7:EF","Hard"],"21.6:IU|t1|4":["21.7","21.7:EF","Hard"],"21.6:IU|t1|19":["21.7","21.7:EF","Hard"],"21.6:IU|t1|14":["21.7","21.7:EF","Hard"],"21.6:IU|t1|3":["21.7","21.7:EF","Hard"],"21.6:IU|t1|9":["21.7","21.7:EF","Hard"],"21.6:IU|t1|12":["21.7","21.7:EF","Hard"],"21.6:IU|t1|20":["21.7","21.7:EF","Hard"],"21.6:IU|t1|2":["21.7","21.7:EF","Hard"],"IG-E-2022W-P2-V21-Q23#-":["21.7","21.7:IK","Hard"],"22.1:WP|t0|12":["22.2","22.2:WP","Medium"],"22.1:WP|t0|15":["22.2","22.2:WP","Medium"],"22.1:WP|t0|11":["22.2","22.2:WP","Medium"],"22.1:WP|t0|13":["22.2","22.2:WP","Medium"],"22.1:WP|t0|14":["22.2","22.2:WP","Medium"],"22.1:WP|t0|18":["22.2","22.2:WP","Medium"],"22.1:WP|t0|2":["22.2","22.2:WP","Medium"],"22.1:WP|t0|20":["22.2","22.2:WP","Medium"],"22.1:WP|t0|4":["22.2","22.2:WP","Medium"],"22.1:WP|t0|5":["22.2","22.2:WP","Medium"],"22.1:WP|t0|6":["22.2","22.2:WP","Medium"],"22.1:WP|t0|8":["22.2","22.2:WP","Medium"],"22.1:WP|t0|7":["22.2","22.2:WP","Medium"],"22.1:WP|t0|16":["22.2","22.2:WP","Medium"],"22.1:WP|t0|3":["22.2","22.2:WP","Medium"],"22.1:WP|t0|9":["22.2","22.2:WP","Medium"],"22.1:WP|t0|17":["22.2","22.2:WP","Medium"],"22.1:WP|t0|1":["22.2","22.2:WP","Medium"],"22.1:WP|t0|10":["22.2","22.2:WP","Medium"],"22.1:WP|t0|19":["22.2","22.2:WP","Medium"],"22.1:WP|t1|1":["22.2","22.2:WP","Hard"],"22.1:WP|t1|10":["22.2","22.2:WP","Hard"],"22.1:WP|t1|2":["22.2","22.2:WP","Hard"],"22.1:WP|t1|6":["22.2","22.2:WP","Hard"],"22.1:WP|t1|13":["22.2","22.2:WP","Hard"],"22.1:WP|t1|17":["22.2","22.2:WP","Hard"],"22.1:WP|t1|3":["22.2","22.2:WP","Hard"],"22.1:WP|t1|5":["22.2","22.2:WP","Hard"],"22.1:WP|t1|7":["22.2","22.2:WP","Hard"],"22.1:WP|t1|18":["22.2","22.2:WP","Hard"],"22.1:WP|t1|19":["22.2","22.2:WP","Hard"],"22.1:WP|t1|11":["22.2","22.2:WP","Hard"],"22.1:WP|t1|12":["22.2","22.2:WP","Hard"],"22.1:WP|t1|14":["22.2","22.2:WP","Hard"],"22.1:WP|t1|15":["22.2","22.2:WP","Hard"],"22.1:WP|t1|16":["22.2","22.2:WP","Hard"],"22.1:WP|t1|20":["22.2","22.2:WP","Hard"],"22.1:WP|t1|4":["22.2","22.2:WP","Hard"],"22.1:WP|t1|8":["22.2","22.2:WP","Hard"],"22.1:WP|t1|9":["22.2","22.2:WP","Hard"],"22.1:WP|t2|5":["22.2","22.2:WP","Easy"],"22.1:WP|t2|16":["22.2","22.2:WP","Easy"],"22.1:WP|t2|11":["22.2","22.2:WP","Easy"],"22.1:WP|t2|17":["22.2","22.2:WP","Easy"],"22.1:WP|t2|2":["22.2","22.2:WP","Easy"],"22.1:WP|t2|4":["22.2","22.2:WP","Easy"],"22.1:WP|t2|6":["22.2","22.2:WP","Easy"],"22.1:WP|t2|13":["22.2","22.2:WP","Easy"],"22.1:WP|t2|8":["22.2","22.2:WP","Easy"],"22.1:WP|t2|14":["22.2","22.2:WP","Easy"],"22.1:WP|t2|9":["22.2","22.2:WP","Easy"],"22.1:WP|t2|12":["22.2","22.2:WP","Easy"],"22.1:WP|t2|15":["22.2","22.2:WP","Easy"],"22.1:WP|t2|19":["22.2","22.2:WP","Easy"],"22.1:WP|t2|1":["22.2","22.2:WP","Easy"],"22.1:WP|t2|20":["22.2","22.2:WP","Easy"],"22.1:WP|t2|3":["22.2","22.2:WP","Easy"],"22.1:WP|t2|10":["22.2","22.2:WP","Easy"],"22.1:WP|t2|18":["22.2","22.2:WP","Easy"],"22.1:WP|t2|7":["22.2","22.2:WP","Easy"],"22.1|22.3|11|-":["22.3","22.3:QN","Hard"],"22.1|22.3|16|-":["22.3","22.3:QN","Hard"],"22.1|22.3|10|-":["22.3","22.3:QN","Hard"],"22.1|22.3|4|-":["22.3","22.3:QN","Easy"],"22.1|22.3|1|-":["22.3","22.3:QN","Easy"],"22.1|22.1|5|b":["22.2","22.2:SP","Easy"],"IG-E-2026S-P4-V42-Q17#a":["22.5","22.5:EV","Hard"],"22.3:SE|t0|15":["22.5","22.5:SE","Easy"],"22.3:SE|t0|20":["22.5","22.5:SE","Easy"],"22.3:SE|t0|3":["22.5","22.5:SE","Easy"],"22.3:SE|t0|18":["22.5","22.5:SE","Easy"],"22.3:SE|t0|8":["22.5","22.5:SE","Easy"],"IG-E-2026S-P4-V43-Q18#a.iii":["22.6","22.6:CF","Hard"],"22.3:CF|t1|11":["22.6","22.6:CF","Hard"],"22.3:CF|t1|8":["22.6","22.6:CF","Hard"],"22.3|22.8|3|a.ii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|a.iii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|b.ii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|b.iii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|d.ii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|d.iii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|c.ii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|g.ii":["22.6","22.6:CK","Hard"],"22.3|22.8|3|c.iii":["22.6","22.6:CK","Medium"],"22.3|22.8|3|g.iii":["22.6","22.6:CK","Hard"],"22.3|22.8|3|f.ii":["22.6","22.6:CK","Hard"],"22.3|22.8|3|f.iii":["22.6","22.6:CK","Hard"],"22.3|22.8|3|e.ii":["22.6","22.6:CK","Hard"],"22.3|22.8|3|e.iii":["22.6","22.6:CK","Hard"],"23.1:TR|t0|8":["23.1","23.1:TR","Easy"],"23.1:TR|t0|12":["23.1","23.1:TR","Easy"],"23.1:TR|t0|14":["23.1","23.1:TR","Easy"],"23.1:TR|t0|2":["23.1","23.1:TR","Easy"],"23.1:TR|t0|9":["23.1","23.1:TR","Easy"],"23.1:TR|t1|1":["23.1","23.1:TR","Hard"],"23.1:TR|t1|2":["23.1","23.1:TR","Hard"],"23.1:TR|t1|3":["23.1","23.1:TR","Hard"],"23.1:TR|t1|4":["23.1","23.1:TR","Hard"],"23.1:TR|t0|17":["23.1","23.1:TR","Easy"],"23.1:TR|t0|13":["23.1","23.1:TR","Easy"],"23.1:TR|t0|15":["23.1","23.1:TR","Easy"],"23.1:TR|t0|16":["23.1","23.1:TR","Easy"],"23.1:TR|t0|6":["23.1","23.1:TR","Easy"],"23.1:TR|t0|10":["23.1","23.1:TR","Easy"],"23.1:TR|t0|4":["23.1","23.1:TR","Easy"],"23.1:TR|t0|5":["23.1","23.1:TR","Easy"],"23.1:TR|t0|18":["23.1","23.1:TR","Easy"],"23.1:TR|t0|1":["23.1","23.1:TR","Easy"],"23.1:TR|t2|19":["23.1","23.1:TR","Medium"],"23.1:TR|t2|5":["23.1","23.1:TR","Medium"],"23.1:TR|t2|9":["23.1","23.1:TR","Medium"],"23.1:TR|t2|13":["23.1","23.1:TR","Medium"],"23.1:TR|t2|14":["23.1","23.1:TR","Medium"],"23.1:TR|t2|17":["23.1","23.1:TR","Medium"],"23.1:TR|t2|2":["23.1","23.1:TR","Medium"],"23.1:TR|t2|6":["23.1","23.1:TR","Medium"],"23.1:TR|t2|16":["23.1","23.1:TR","Medium"],"23.1:TR|t2|18":["23.1","23.1:TR","Medium"],"23.1:TR|t2|3":["23.1","23.1:TR","Medium"],"23.1:TR|t2|8":["23.1","23.1:TR","Medium"],"23.1:TR|t2|10":["23.1","23.1:TR","Medium"],"23.1:TR|t2|15":["23.1","23.1:TR","Medium"],"23.1:TR|t2|11":["23.1","23.1:TR","Medium"],"23.1:TR|t2|1":["23.1","23.1:TR","Medium"],"23.1:TR|t2|12":["23.1","23.1:TR","Medium"],"23.1:TR|t2|7":["23.1","23.1:TR","Medium"],"23.1:TR|t2|20":["23.1","23.1:TR","Medium"],"23.1:TR|t2|4":["23.1","23.1:TR","Medium"],"23.1:RH|t1|1":["23.1","23.1:RF","Hard"],"23.1:RH|t1|3":["23.1","23.1:RF","Hard"],"23.1:RH|t1|4":["23.1","23.1:RF","Hard"],"23.1:RH|t1|5":["23.1","23.1:RF","Hard"],"23.1:RH|t1|7":["23.1","23.1:RF","Hard"],"23.1:RH|t0|7":["23.1","23.1:RF","Easy"],"23.1:RH|t0|17":["23.1","23.1:RF","Easy"],"23.1:RH|t0|19":["23.1","23.1:RF","Easy"],"23.1:RH|t0|4":["23.1","23.1:RF","Easy"],"23.1:RH|t0|9":["23.1","23.1:RF","Easy"],"23.1:RH|t0|10":["23.1","23.1:RF","Easy"],"23.1:RH|t0|12":["23.1","23.1:RF","Easy"],"23.1:RH|t0|13":["23.1","23.1:RF","Easy"],"23.1:RH|t0|3":["23.1","23.1:RF","Easy"],"23.1:RH|t0|11":["23.1","23.1:RF","Easy"],"23.1:RH|t0|2":["23.1","23.1:RF","Easy"],"23.1:RH|t0|18":["23.1","23.1:RF","Easy"],"23.1:RH|t0|20":["23.1","23.1:RF","Easy"],"23.1:RH|t0|15":["23.1","23.1:RF","Easy"],"23.1:RH|t0|6":["23.1","23.1:RF","Easy"],"23.1:RH|t0|5":["23.1","23.1:RF","Easy"],"23.1:RH|t0|14":["23.1","23.1:RF","Easy"],"23.1:RH|t2|8":["23.1","23.1:RF","Medium"],"23.1:RH|t2|1":["23.1","23.1:RF","Medium"],"23.1:RH|t2|10":["23.1","23.1:RF","Medium"],"23.1:RH|t2|13":["23.1","23.1:RF","Medium"],"23.1:RH|t2|17":["23.1","23.1:RF","Medium"],"23.1:RH|t2|11":["23.1","23.1:RF","Medium"],"23.1:RH|t2|19":["23.1","23.1:RF","Medium"],"23.1:RH|t2|20":["23.1","23.1:RF","Medium"],"23.1:RH|t2|7":["23.1","23.1:RF","Medium"],"23.1:RH|t2|14":["23.1","23.1:RF","Medium"],"23.1:RH|t2|15":["23.1","23.1:RF","Medium"],"23.1:RH|t2|5":["23.1","23.1:RF","Medium"],"23.1:RH|t2|6":["23.1","23.1:RF","Medium"],"23.1:RH|t2|12":["23.1","23.1:RF","Medium"],"23.1:RH|t2|2":["23.1","23.1:RF","Medium"],"23.1:RH|t2|9":["23.1","23.1:RF","Medium"],"23.1:RH|t2|18":["23.1","23.1:RF","Medium"],"23.1:RH|t2|3":["23.1","23.1:RF","Medium"],"23.1:RH|t2|16":["23.1","23.1:RF","Medium"],"23.1:RH|t2|4":["23.1","23.1:RF","Medium"],"23.1:RO|t1|1":["23.1","23.1:RO","Hard"],"23.1:RO|t0|19":["23.1","23.1:RO","Easy"],"23.1:RO|t0|6":["23.1","23.1:RO","Easy"],"23.1:RO|t0|8":["23.1","23.1:RO","Easy"],"23.1:RO|t0|18":["23.1","23.1:RO","Easy"],"23.1:RO|t0|16":["23.1","23.1:RO","Easy"],"23.1:RO|t0|5":["23.1","23.1:RO","Easy"],"23.1:RO|t0|15":["23.1","23.1:RO","Easy"],"23.1:RO|t0|17":["23.1","23.1:RO","Easy"],"23.1:RO|t0|4":["23.1","23.1:RO","Easy"],"23.1:RO|t0|13":["23.1","23.1:RO","Easy"],"23.1:RO|t0|12":["23.1","23.1:RO","Easy"],"23.1:RO|t0|2":["23.1","23.1:RO","Easy"],"23.1:RO|t2|16":["23.1","23.1:RO","Medium"],"23.1:RO|t2|18":["23.1","23.1:RO","Medium"],"23.1:RO|t2|14":["23.1","23.1:RO","Medium"],"23.1:RO|t2|4":["23.1","23.1:RO","Medium"],"23.1:RO|t2|1":["23.1","23.1:RO","Medium"],"23.1:RO|t2|8":["23.1","23.1:RO","Medium"],"23.1:RO|t2|9":["23.1","23.1:RO","Medium"],"23.1:RO|t2|12":["23.1","23.1:RO","Medium"],"23.1:RO|t2|5":["23.1","23.1:RO","Medium"],"23.1:RO|t2|11":["23.1","23.1:RO","Medium"],"23.1:RO|t2|13":["23.1","23.1:RO","Medium"],"23.1:RO|t2|2":["23.1","23.1:RO","Medium"],"23.1:RO|t2|19":["23.1","23.1:RO","Medium"],"23.1:RO|t2|20":["23.1","23.1:RO","Medium"],"23.1:RO|t2|6":["23.1","23.1:RO","Medium"],"23.1:RO|t2|17":["23.1","23.1:RO","Medium"],"23.1:RO|t2|10":["23.1","23.1:RO","Medium"],"23.1:RO|t2|3":["23.1","23.1:RO","Medium"],"23.1:EP|t1|1":["23.1","23.1:EP","Medium"],"23.1:EP|t1|2":["23.1","23.1:EP","Medium"],"23.1:EP|t1|3":["23.1","23.1:EP","Medium"],"23.1:EP|t1|4":["23.1","23.1:EP","Medium"],"23.1:EP|t0|1":["23.1","23.1:EP","Hard"],"23.1:EP|t0|3":["23.1","23.1:EP","Hard"],"23.1:EP|t2|8":["23.1","23.1:EP","Medium"],"23.1:EP|t2|9":["23.1","23.1:EP","Medium"],"23.1:EP|t2|4":["23.1","23.1:EP","Medium"],"23.1:EP|t2|11":["23.1","23.1:EP","Medium"],"23.1:EP|t2|15":["23.1","23.1:EP","Medium"],"23.1:EP|t2|18":["23.1","23.1:EP","Medium"],"23.1:EP|t2|5":["23.1","23.1:EP","Medium"],"23.1:EP|t2|10":["23.1","23.1:EP","Medium"],"23.1:EP|t2|12":["23.1","23.1:EP","Medium"],"23.1:EP|t2|17":["23.1","23.1:EP","Medium"],"23.1:EP|t2|13":["23.1","23.1:EP","Medium"],"23.1:EP|t2|7":["23.1","23.1:EP","Medium"],"23.1:EP|t2|2":["23.1","23.1:EP","Medium"],"23.1:ID|t0|1":["23.2","23.2:CM","Easy"],"IG-C-2024W-P1-V11-Q18#c":["23.1","23.1:EP","Hard"],"IG-E-2022S-P4-V43-Q02#b":["23.2","23.2:SA","Medium"],"23.1|23.4|7|d":["23.1","23.1:SL","Hard"],"23.1|23.4|8|a":["23.1","23.1:SL","Hard"],"IG-C-2022W-P3-V33-Q08#a.iv":["23.1","23.1:EP","Hard"],"IG-E-2017M-P2-V22-Q19#b":["23.2","23.2:SA","Medium"],"23.1:SC|t1|1":["23.2","23.2:SA","Medium"],"23.1:SC|t1|10":["23.2","23.2:SA","Medium"],"23.1:SC|t1|11":["23.2","23.2:SA","Hard"],"23.1:SC|t1|12":["23.2","23.2:SA","Hard"],"23.1:SC|t1|13":["23.2","23.2:SA","Hard"],"23.1:SC|t1|2":["23.2","23.2:SA","Hard"],"23.1:SC|t1|3":["23.2","23.2:SA","Hard"],"23.1:SC|t1|4":["23.2","23.2:SA","Hard"],"23.1:SC|t1|5":["23.2","23.2:SA","Hard"],"23.1:SC|t1|6":["23.2","23.2:SA","Hard"],"23.1:SC|t1|7":["23.2","23.2:SA","Hard"],"23.1:SC|t1|8":["23.2","23.2:SA","Hard"],"23.1:SC|t1|9":["23.2","23.2:SA","Hard"],"23.1|23.4|8|b":["23.2","23.2:SA","Hard"],"23.2|23.5|9|b":["23.2","23.2:CM","Hard"],"23.2:RH|t0|1":["23.1","23.1:RF","Medium"],"23.2:RH|t0|20":["23.1","23.1:RF","Medium"],"23.2:RH|t0|4":["23.1","23.1:RF","Medium"],"23.2:RH|t0|10":["23.1","23.1:RF","Medium"],"23.2:RH|t0|16":["23.1","23.1:RF","Medium"],"23.2:RH|t0|3":["23.1","23.1:RF","Medium"],"23.2:RH|t0|15":["23.1","23.1:RF","Medium"],"23.2:RH|t0|19":["23.1","23.1:RF","Medium"],"23.2:RH|t0|9":["23.1","23.1:RF","Medium"],"23.2:RH|t0|12":["23.1","23.1:RF","Medium"],"23.2:RH|t0|5":["23.1","23.1:RF","Medium"],"23.2:RH|t0|2":["23.1","23.1:RF","Medium"],"23.2:RH|t0|7":["23.1","23.1:RF","Medium"],"23.2:RD|t1|13":["23.2","23.2:RD","Easy"],"23.2:RD|t1|10":["23.2","23.2:RD","Easy"],"23.2:RD|t1|12":["23.2","23.2:RD","Easy"],"23.2:RD|t1|4":["23.2","23.2:RD","Easy"],"23.2:RD|t1|2":["23.2","23.2:RD","Easy"],"23.2:RD|t1|7":["23.2","23.2:RD","Easy"],"23.2:RD|t1|20":["23.2","23.2:RD","Easy"],"23.2:RD|t1|1":["23.2","23.2:RD","Easy"],"23.2:RD|t1|15":["23.2","23.2:RD","Easy"],"23.2:RD|t1|6":["23.2","23.2:RD","Easy"],"23.2:RD|t1|17":["23.2","23.2:RD","Easy"],"23.2:RD|t1|18":["23.2","23.2:RD","Easy"],"23.2:RO|t0|3":["23.1","23.1:RO","Medium"],"23.2:RO|t0|10":["23.1","23.1:RO","Medium"],"23.2:RO|t0|14":["23.1","23.1:RO","Medium"],"23.2:RO|t0|7":["23.1","23.1:RO","Medium"],"23.2:RO|t0|12":["23.1","23.1:RO","Medium"],"23.2:RO|t0|8":["23.1","23.1:RO","Medium"],"23.2:RO|t0|1":["23.1","23.1:RO","Medium"],"23.2:RO|t0|19":["23.1","23.1:RO","Medium"],"23.2:RO|t0|5":["23.1","23.1:RO","Medium"],"23.2:RO|t0|20":["23.1","23.1:RO","Medium"],"23.2:RO|t0|4":["23.1","23.1:RO","Medium"],"23.2:RO|t1|18":["23.1","23.1:RO","Medium"],"23.2:RO|t1|14":["23.1","23.1:RO","Medium"],"23.2:RO|t1|4":["23.1","23.1:RO","Medium"],"23.2:RO|t1|7":["23.1","23.1:RO","Medium"],"23.2:RO|t1|10":["23.1","23.1:RO","Medium"],"23.2:RO|t1|13":["23.1","23.1:RO","Medium"],"23.2:RO|t1|6":["23.1","23.1:RO","Medium"],"23.2:RO|t1|8":["23.1","23.1:RO","Medium"],"23.2:RO|t1|15":["23.1","23.1:RO","Medium"],"23.2:RO|t1|20":["23.1","23.1:RO","Medium"],"23.2:RO|t1|2":["23.1","23.1:RO","Medium"],"23.2:RO|t1|12":["23.1","23.1:RO","Medium"],"23.2:RO|t1|3":["23.1","23.1:RO","Medium"],"23.2:RO|t1|9":["23.1","23.1:RO","Medium"],"23.2:RO|t1|11":["23.1","23.1:RO","Medium"],"23.2:EP|t0|4":["23.1","23.1:EP","Easy"],"23.2:EP|t0|9":["23.1","23.1:EP","Easy"],"23.2:EP|t0|11":["23.1","23.1:EP","Easy"],"23.2:EP|t0|17":["23.1","23.1:EP","Easy"],"23.2:EP|t0|3":["23.1","23.1:EP","Easy"],"23.2:EP|t0|2":["23.1","23.1:EP","Easy"],"23.2:EP|t0|7":["23.1","23.1:EP","Easy"],"23.2:EP|t1|18":["23.1","23.1:EP","Medium"],"23.2:EP|t1|2":["23.1","23.1:EP","Medium"],"23.2:EP|t1|3":["23.1","23.1:EP","Medium"],"23.2:EP|t1|7":["23.1","23.1:EP","Medium"],"23.2:EP|t1|20":["23.1","23.1:EP","Medium"],"23.2:EP|t1|5":["23.1","23.1:EP","Medium"],"23.2:EP|t1|12":["23.1","23.1:EP","Medium"],"23.2:EP|t1|19":["23.1","23.1:EP","Medium"],"23.2:EP|t1|4":["23.1","23.1:EP","Medium"],"23.2:EP|t1|8":["23.1","23.1:EP","Medium"],"23.2:EP|t1|1":["23.1","23.1:EP","Medium"],"23.2:EP|t1|15":["23.1","23.1:EP","Medium"],"23.2:EP|t1|11":["23.1","23.1:EP","Medium"],"23.2:EP|t1|9":["23.1","23.1:EP","Medium"],"23.2:EN|t0|19":["23.2","23.2:EN","Easy"],"23.2:EN|t0|7":["23.2","23.2:EN","Easy"],"23.2:EN|t0|9":["23.2","23.2:EN","Easy"],"23.2:EN|t0|13":["23.2","23.2:EN","Easy"],"23.2:EN|t0|6":["23.2","23.2:EN","Easy"],"23.2:EN|t0|16":["23.2","23.2:EN","Easy"],"23.2:EN|t0|20":["23.2","23.2:EN","Easy"],"23.2:EN|t0|8":["23.2","23.2:EN","Easy"],"23.2:EN|t0|1":["23.2","23.2:EN","Easy"],"23.2:EN|t0|2":["23.2","23.2:EN","Easy"],"23.2:EN|t0|11":["23.2","23.2:EN","Easy"],"23.3:DR|t1|1":["23.3","23.3:DR","Medium"],"23.3:DR|t1|13":["23.3","23.3:DR","Medium"],"23.3:DR|t1|16":["23.3","23.3:DR","Medium"],"23.3:DR|t0|6":["23.3","23.3:DR","Easy"],"23.3:DR|t0|8":["23.3","23.3:DR","Easy"],"23.3:DR|t2|7":["23.3","23.3:DR","Hard"],"23.3:DR|t2|9":["23.3","23.3:DR","Hard"],"23.3:DR|t2|13":["23.3","23.3:DR","Hard"],"23.3:DR|t2|3":["23.3","23.3:DR","Hard"],"23.3:DR|t2|4":["23.3","23.3:DR","Hard"],"23.3:DR|t2|6":["23.3","23.3:DR","Hard"],"23.3|23.6|2|a":["23.3","23.3:DR","Easy"],"23.3|23.6|2|b":["23.3","23.3:DR","Easy"],"23.3|23.6|2|d":["23.3","23.3:DR","Easy"],"23.3|23.6|2|i":["23.3","23.3:DR","Medium"],"23.3|23.6|2|c":["23.3","23.3:DR","Easy"],"23.3|23.6|2|e":["23.3","23.3:DR","Easy"],"23.3|23.6|2|g":["23.3","23.3:DR","Medium"],"23.3|23.6|2|k":["23.3","23.3:DR","Medium"],"23.3|23.6|2|l":["23.3","23.3:DR","Medium"],"23.3|23.6|2|f":["23.3","23.3:DR","Easy"],"23.3|23.6|2|h":["23.3","23.3:DR","Medium"],"23.3|23.6|2|j":["23.3","23.3:DR","Medium"],"23.3:MG|t0|15":["23.3","23.3:MG","Easy"],"23.3:MG|t0|17":["23.3","23.3:MG","Easy"],"23.3:MG|t0|18":["23.3","23.3:MG","Easy"],"23.3:MG|t0|19":["23.3","23.3:MG","Easy"],"23.3:MG|t0|2":["23.3","23.3:MG","Easy"],"23.3:MG|t0|20":["23.3","23.3:MG","Easy"],"23.3:MG|t0|5":["23.3","23.3:MG","Easy"],"23.3:MG|t0|6":["23.3","23.3:MG","Easy"],"23.3:MG|t0|9":["23.3","23.3:MG","Easy"],"23.3:MG|t0|12":["23.3","23.3:MG","Easy"],"23.3:MG|t0|16":["23.3","23.3:MG","Easy"],"23.3:MG|t0|3":["23.3","23.3:MG","Easy"],"23.3:MG|t0|7":["23.3","23.3:MG","Easy"],"23.3:MG|t0|8":["23.3","23.3:MG","Easy"],"23.3:MG|t2|11":["23.3","23.3:MG","Medium"],"23.3:MG|t2|17":["23.3","23.3:MG","Medium"],"23.3:MG|t2|18":["23.3","23.3:MG","Medium"],"23.3:MG|t2|20":["23.3","23.3:MG","Medium"],"23.3:MG|t2|9":["23.3","23.3:MG","Medium"],"23.3:MG|t2|4":["23.3","23.3:MG","Medium"],"23.3:MG|t2|6":["23.3","23.3:MG","Medium"],"23.3:MG|t2|7":["23.3","23.3:MG","Medium"],"23.3:PF|t0|2":["23.4","23.4:PF","Easy"],"23.3:PF|t1|10":["23.4","23.4:PF","Hard"],"23.3:PF|t1|2":["23.4","23.4:PF","Hard"],"23.3:PF|t1|1":["23.4","23.4:PF","Hard"],"23.3:PF|t1|7":["23.4","23.4:PF","Hard"],"23.3:PF|t1|11":["23.4","23.4:PF","Hard"],"23.3:PF|t1|4":["23.4","23.4:PF","Hard"],"23.3:PF|t0|20":["23.4","23.4:PF","Easy"],"23.3:PF|t1|16":["23.4","23.4:PF","Hard"],"23.3:PF|t1|15":["23.4","23.4:PF","Hard"],"23.3:PF|t1|5":["23.4","23.4:PF","Hard"],"23.3:PF|t1|19":["23.4","23.4:PF","Hard"],"23.3:PF|t1|6":["23.4","23.4:PF","Hard"],"23.3:PF|t1|18":["23.4","23.4:PF","Hard"],"23.3:PF|t1|20":["23.4","23.4:PF","Hard"],"23.3:PF|t1|12":["23.4","23.4:PF","Hard"],"23.3:PF|t1|13":["23.4","23.4:PF","Hard"],"23.3:PF|t1|9":["23.4","23.4:PF","Hard"],"23.3:PF|t1|14":["23.4","23.4:PF","Hard"],"23.3:PF|t1|17":["23.4","23.4:PF","Hard"],"23.3:PF|t2|3":["23.4","23.4:PF","Medium"],"23.3:PF|t2|11":["23.4","23.4:PF","Medium"],"23.3:PF|t2|14":["23.4","23.4:PF","Medium"],"23.3:PF|t2|19":["23.4","23.4:PF","Medium"],"23.3:PF|t2|6":["23.4","23.4:PF","Medium"],"23.3:PF|t2|16":["23.4","23.4:PF","Medium"],"23.3:PF|t2|5":["23.4","23.4:PF","Medium"],"23.3:PF|t2|7":["23.4","23.4:PF","Medium"],"23.3:PF|t2|10":["23.4","23.4:PF","Medium"],"23.3:PF|t2|17":["23.4","23.4:PF","Medium"],"23.3:PF|t2|9":["23.4","23.4:PF","Medium"],"23.3:PF|t2|12":["23.4","23.4:PF","Medium"],"23.3:PF|t2|13":["23.4","23.4:PF","Medium"],"23.3:PF|t2|1":["23.4","23.4:PF","Medium"],"23.3:PF|t2|15":["23.4","23.4:PF","Medium"],"23.3:PF|t2|8":["23.4","23.4:PF","Medium"],"23.3:PF|t2|4":["23.4","23.4:PF","Medium"],"23.3:PF|t2|2":["23.4","23.4:PF","Medium"],"23.3:PF|t2|18":["23.4","23.4:PF","Medium"],"23.3|23.6|3|b":["23.3","23.3:EQ","Easy"],"23.3|23.9|14|a":["23.4","23.4:PP","Medium"],"23.3:PR|t2|5":["23.4","23.4:PP","Easy"],"23.3:PR|t2|6":["23.4","23.4:PP","Easy"],"23.3:PR|t2|9":["23.4","23.4:PP","Easy"],"23.3:PR|t1|6":["23.4","23.4:PP","Medium"],"23.3:PR|t0|13":["23.3","23.3:EQ","Medium"],"23.3:PR|t0|14":["23.3","23.3:EQ","Medium"],"23.3:PR|t0|11":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|8":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|10":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|17":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|19":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|1":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|2":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|20":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|3":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|12":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|15":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|16":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|18":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|6":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|7":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|4":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|5":["23.3","23.3:EQ","Hard"],"23.3:PR|t0|9":["23.3","23.3:EQ","Hard"],"24.1:TI|t1|20":["24.1","24.1:TO","Medium"],"24.1:TI|t1|17":["24.1","24.1:TO","Medium"],"24.1:TI|t0|3":["24.1","24.1:TO","Easy"],"24.1:TI|t0|13":["24.1","24.1:TO","Easy"],"24.1:TI|t0|18":["24.1","24.1:TO","Easy"],"24.1:TI|t0|9":["24.1","24.1:TO","Easy"],"24.1:TI|t0|20":["24.1","24.1:TO","Easy"],"24.1:TI|t0|7":["24.1","24.1:TO","Easy"],"24.1:TI|t0|8":["24.1","24.1:TO","Easy"],"24.1:TI|t1|6":["24.1","24.1:TO","Medium"],"24.1:TI|t1|10":["24.1","24.1:TO","Medium"],"24.1:TI|t1|9":["24.1","24.1:TO","Medium"],"24.3|24.3|1|e":["24.2","24.2:VR","Easy"],"24.3|24.3|1|b":["24.2","24.2:VR","Easy"],"24.3|24.3|1|d":["24.2","24.2:VR","Easy"],"24.3|24.3|4|a":["24.2","24.2:VB","Medium"],"24.3|24.3|1|c":["24.2","24.2:VR","Easy"],"24.3|24.3|4|b.iii":["24.2","24.2:VB","Medium"],"24.3|24.3|3|a":["24.2","24.2:VB","Medium"],"24.3|24.3|1|a":["24.2","24.2:VR","Easy"],"24.3|24.3|5|b.i":["24.2","24.2:VB","Medium"],"24.3|24.3|5|b.iii":["24.2","24.2:VB","Medium"],"24.3|24.3|5|b.iv":["24.2","24.2:VB","Medium"],"24.3|24.3|5|a":["24.2","24.2:VB","Medium"],"24.3|24.3|3|b":["24.2","24.2:VB","Medium"],"24.3|24.3|4|b.ii":["24.2","24.2:VB","Medium"],"24.3|24.3|4|b.i":["24.2","24.2:VB","Medium"],"24.3|24.3|6|c":["24.2","24.2:VR","Easy"],"24.3|24.3|6|d":["24.2","24.2:VR","Easy"],"24.3|24.3|6|b":["24.2","24.2:VR","Easy"],"24.3|24.3|6|a":["24.2","24.2:VR","Easy"],"24.3|24.3|5|b.ii":["24.2","24.2:VB","Medium"],"24.3|24.3|2|b":["24.2","24.2:VB","Medium"],"24.3:V2|t0|1":["24.2","24.2:VR","Medium"],"24.3:V2|t0|13":["24.2","24.2:VR","Medium"],"24.3:V2|t0|9":["24.2","24.2:VR","Medium"],"24.3:V2|t0|7":["24.2","24.2:VR","Medium"],"24.3:V2|t0|3":["24.2","24.2:VR","Medium"],"24.3:V2|t0|19":["24.2","24.2:VR","Medium"],"24.3:V2|t0|14":["24.2","24.2:VR","Medium"],"24.3:V2|t0|6":["24.2","24.2:VR","Medium"],"24.3:V2|t0|16":["24.2","24.2:VR","Medium"],"24.3:V2|t0|20":["24.2","24.2:VR","Medium"],"24.3:V2|t0|12":["24.2","24.2:VR","Medium"],"24.3:V2|t0|17":["24.2","24.2:VR","Medium"],"24.3:V2|t0|2":["24.2","24.2:VR","Medium"],"24.3|24.3|6|e":["24.2","24.2:VR","Medium"],"24.3:V2|t0|11":["24.2","24.2:VR","Medium"],"24.3:V2|t0|18":["24.2","24.2:VR","Medium"],"24.3:V2|t0|4":["24.2","24.2:VR","Medium"],"24.3:V2|t0|10":["24.2","24.2:VR","Medium"],"24.3:V2|t0|5":["24.2","24.2:VR","Medium"],"24.3:V2|t0|15":["24.2","24.2:VR","Medium"],"24.3:V2|t0|8":["24.2","24.2:VR","Medium"],"24.3:V3|t0|8":["24.2","24.2:V3","Medium"],"24.3:V3|t0|10":["24.2","24.2:V3","Medium"],"24.3:V3|t0|1":["24.2","24.2:V3","Medium"],"24.3:V3|t0|18":["24.2","24.2:V3","Medium"],"24.3:V3|t0|4":["24.2","24.2:V3","Medium"],"24.3:V3|t0|5":["24.2","24.2:V3","Medium"],"24.3:V3|t0|15":["24.2","24.2:V3","Medium"],"24.3:V3|t0|9":["24.2","24.2:V3","Medium"],"24.3:V3|t0|12":["24.2","24.2:V3","Medium"],"24.3:V3|t0|13":["24.2","24.2:V3","Medium"],"24.3:V3|t1|10":["24.2","24.2:V3","Easy"],"24.3:V3|t1|8":["24.2","24.2:V3","Easy"],"24.3:V3|t1|6":["24.2","24.2:V3","Easy"],"24.3:V3|t1|11":["24.2","24.2:V3","Easy"],"24.4|24.4|4|a":["24.2","24.2:VB","Medium"],"24.4|24.4|4|b.i":["24.2","24.2:VB","Medium"],"24.4|24.4|3|a":["24.2","24.2:VB","Medium"],"24.4:V2|t1|1":["24.2","24.2:VR","Hard"],"24.4:V2|t1|6":["24.2","24.2:VR","Hard"],"24.4:V2|t1|19":["24.2","24.2:VR","Hard"],"24.4:V2|t1|3":["24.2","24.2:VR","Hard"],"24.4:V2|t1|5":["24.2","24.2:VR","Hard"],"24.4:V2|t1|17":["24.2","24.2:VR","Hard"],"24.4:V2|t1|12":["24.2","24.2:VR","Hard"],"24.4:V2|t1|20":["24.2","24.2:VR","Hard"],"24.4:V2|t1|10":["24.2","24.2:VR","Hard"],"24.4:V2|t1|11":["24.2","24.2:VR","Hard"],"24.4:V2|t1|8":["24.2","24.2:VR","Hard"],"24.4:V2|t1|15":["24.2","24.2:VR","Hard"],"24.4:V2|t1|2":["24.2","24.2:VR","Hard"],"24.4:V2|t1|13":["24.2","24.2:VR","Hard"],"24.4:V2|t1|4":["24.2","24.2:VR","Hard"],"24.4:V2|t1|14":["24.2","24.2:VR","Hard"],"24.4:V2|t1|7":["24.2","24.2:VR","Hard"],"24.4:V2|t1|18":["24.2","24.2:VR","Hard"],"24.4:V2|t1|9":["24.2","24.2:VR","Hard"],"24.4:V2|t1|16":["24.2","24.2:VR","Hard"],"IG-E-2010W-P2-V22-Q17#b":["24.1","24.1:TT","Hard"],"24.4:TT|t0|1":["24.1","24.1:TT","Easy"],"24.4:TT|t0|14":["24.1","24.1:TT","Easy"],"24.4:TT|t0|8":["24.1","24.1:TT","Easy"],"24.4:TT|t0|12":["24.1","24.1:TT","Easy"],"24.4:TT|t0|13":["24.1","24.1:TT","Easy"],"24.4:TT|t0|15":["24.1","24.1:TT","Easy"],"24.4:TT|t0|17":["24.1","24.1:TT","Easy"],"24.4|24.4|1|b.iv":["24.4","24.4:CT","Easy"],"24.4:CP|t2|1":["24.4","24.4:CT","Medium"],"24.4:CP|t2|10":["24.4","24.4:CT","Medium"],"24.4:CP|t2|11":["24.4","24.4:CT","Medium"],"24.4:CP|t2|12":["24.4","24.4:CT","Medium"],"24.4:CP|t2|13":["24.4","24.4:CT","Medium"],"24.4:CP|t2|14":["24.4","24.4:CT","Medium"],"24.4:CP|t2|15":["24.4","24.4:CT","Medium"],"24.4:CP|t2|16":["24.4","24.4:CT","Medium"],"24.4:CP|t2|17":["24.4","24.4:CT","Medium"],"24.4:CP|t2|18":["24.4","24.4:CT","Medium"],"24.4:CP|t2|19":["24.4","24.4:CT","Medium"],"24.4:CP|t2|2":["24.4","24.4:CT","Medium"],"24.4:CP|t2|20":["24.4","24.4:CT","Medium"],"24.4:CP|t2|3":["24.4","24.4:CT","Medium"],"24.4:CP|t2|4":["24.4","24.4:CT","Medium"],"24.4:CP|t2|5":["24.4","24.4:CT","Medium"],"24.4:CP|t2|6":["24.4","24.4:CT","Medium"],"24.4:CP|t2|7":["24.4","24.4:CT","Medium"],"24.4:CP|t2|8":["24.4","24.4:CT","Medium"],"24.4:CP|t2|9":["24.4","24.4:CT","Medium"]};
  const isCh2124Code = (c) => /^2[1-4]\.[1-7]:/.test(String(c || ''));
  const isCh2124Sec = (s) => /^2[1-4]\.[1-7]$/.test(String(s || ''));
  function resolveCh2124Tier2(code, lvHint) {
    if (!code) return null;
    if (code === '21.4:DM') return lvHint === 'Hard' ? ['21.4', '21.4:DG'] : ['21.4', '21.4:DM'];
    if (code === '24.3:V2') return lvHint === 'Medium' ? ['24.2', '24.2:VR'] : ['24.2', '24.2:VB'];
    if (code === '24.4:V2') return lvHint === 'Hard' ? ['24.2', '24.2:VR'] : ['24.2', '24.2:VB'];
    if (code === '21.6:RC') return lvHint === 'Hard' ? ['21.7', '21.7:EF'] : ['21.6', '21.6:PR'];
    if (code === '21.6:IU') return (lvHint === 'Medium' || lvHint === 'Hard') ? ['21.7', '21.7:EF'] : ['21.6', '21.6:IP'];
    if (code === '23.3:PR') return lvHint === 'Hard' ? ['23.3', '23.3:EQ'] : ['23.4', '23.4:PP'];
    if (code === '24.4:CP') return lvHint === 'Hard' ? ['24.4', '24.4:CT'] : ['24.4', '24.4:CV'];
    if (code === '23.1:SC') return (lvHint === 'Medium' || lvHint === 'Hard') ? ['23.2', '23.2:SA'] : ['23.1', '23.1:SL'];
    if (CH21_24_OLD_TO_NEW[code]) return CH21_24_OLD_TO_NEW[code];
    if (TYPE[code]) return [TYPE[code].sec, code];
    return null;
  }
  function mapCh2124Code(code, id, lvHint) {
    if (id && CH21_24_ID_TO_NEW[id]) {
      const hit = CH21_24_ID_TO_NEW[id];
      return [hit[0], hit[1], hit[2] || null];
    }
    const m = resolveCh2124Tier2(code, lvHint);
    return m ? [m[0], m[1], null] : null;
  }
  function normalizeCh2124PlanOrder(arr) {
    if (!Array.isArray(arr) || !arr.length) return;
    const rank = {};
    SECS.filter((s) => ['21','22','23','24'].includes(String(s.chNum))).forEach((s) => (s.types || []).forEach((t, idx) => { rank[t.code] = idx; }));
    for (let i = 0; i < arr.length;) {
      if (arr[i] && isCh2124Sec(arr[i].sec)) {
        const s0 = arr[i].sec;
        let j = i;
        while (j < arr.length && arr[j] && arr[j].sec === s0) j++;
        const slice = arr.slice(i, j).sort((a, b) => (rank[a.code] ?? 999) - (rank[b.code] ?? 999));
        arr.splice(i, j - i, ...slice);
        i = j;
      } else i++;
    }
  }
  function migrateCh21_24(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.migr && obj.migr.ch21_24) return;
    const maxLv = (a, b) => ((CH14_16_LV_RANK[a] ?? -1) >= (CH14_16_LV_RANK[b] ?? -1) ? (a || b) : b);
    const lvMap = (obj.level && typeof obj.level === 'object') ? obj.level : {};
    // Tier 1: log, hw, calMeta
    if (Array.isArray(obj.log)) {
      obj.log = obj.log.map((e) => {
        if (!e || (!isCh2124Code(e.code) && !(e.id && CH21_24_ID_TO_NEW[e.id]))) return e;
        const m = mapCh2124Code(e.code, e.id, e.level);
        return m ? Object.assign({}, e, { sec: m[0], code: m[1], level: m[2] || e.level }) : e;
      });
    }
    if (Array.isArray(obj.hw)) {
      const seenH = new Set(), outH = [];
      obj.hw.forEach((h) => {
        if (!h || !h.code) return;
        const m = (isCh2124Code(h.code) || (h.id && CH21_24_ID_TO_NEW[h.id])) ? mapCh2124Code(h.code, h.id, h.level) : [h.sec, h.code, null];
        if (!m) return;
        const hid = h.id || (m[1] + '|' + (h.at || outH.length));
        if (seenH.has(hid)) return;
        seenH.add(hid);
        outH.push(Object.assign({}, h, { sec: m[0], code: m[1], level: m[2] || h.level }));
      });
      obj.hw = outH;
    }
    if (obj.calMeta && typeof obj.calMeta === 'object') {
      const outCM = {};
      Object.entries(obj.calMeta).forEach(([id, meta]) => {
        if (!meta || (!isCh2124Code(meta.code) && !CH21_24_ID_TO_NEW[id])) { outCM[id] = meta; return; }
        const m = mapCh2124Code(meta.code, id, meta.lv);
        outCM[id] = m ? Object.assign({}, meta, { sec: m[0], code: m[1], lv: m[2] || meta.lv }) : meta;
      });
      obj.calMeta = outCM;
    }
    // Tier 2: plan, upNext, prevHw, flags, level, adaptLv, adaptAt, manualDone, recent, fav, entranceTest, schedule, sec/code
    const remap2124List = (arr, dedupByNewCode) => {
      if (!Array.isArray(arr)) return arr;
      const seen = new Set(), out = [];
      arr.forEach((it) => {
        if (!it || !it.code) return;
        const m = isCh2124Code(it.code) ? mapCh2124Code(it.code, null, lvMap[it.code]) : [(TYPE[it.code] || {}).sec || it.sec, it.code];
        if (!m) return;
        if (dedupByNewCode && seen.has(m[1])) return;
        if (dedupByNewCode) seen.add(m[1]);
        out.push(Object.assign({}, it, { sec: m[0], code: m[1] }));
      });
      return out;
    };
    if (Array.isArray(obj.plan)) {
      obj.plan = remap2124List(obj.plan, true);
      normalizeCh2124PlanOrder(obj.plan);
    }
    if (Array.isArray(obj.upNext)) obj.upNext = remap2124List(obj.upNext, true);
    if (Array.isArray(obj.prevHw)) {
      obj.prevHw = obj.prevHw.map((p) => {
        if (!p || !Array.isArray(p.items)) return p;
        const byCode = {};
        p.items.forEach((it) => {
          if (!it || !it.code) return;
          const m = isCh2124Code(it.code) ? mapCh2124Code(it.code, null, lvMap[it.code]) : [it.sec, it.code];
          if (!m) return;
          const prev = byCode[m[1]];
          byCode[m[1]] = prev
            ? Object.assign({}, prev, { n: (+prev.n || 0) + (+it.n || 0), done: (+prev.done || 0) + (+it.done || 0), right: (+prev.right || 0) + (+it.right || 0) })
            : Object.assign({}, it, { sec: m[0], code: m[1] });
        });
        return Object.assign({}, p, { items: Object.values(byCode) });
      });
    }
    if (obj.flags && typeof obj.flags === 'object') {
      const outF = {};
      Object.entries(obj.flags).forEach(([k, v]) => {
        if (!isCh2124Code(k)) { outF[k] = v; return; }
        const m = mapCh2124Code(k, null, lvMap[k]);
        if (m) outF[m[1]] = mergeFlagEntry(outF[m[1]], v, m[0], m[1]);
      });
      obj.flags = outF;
    }
    if (obj.level && typeof obj.level === 'object') {
      const outL = {};
      Object.entries(obj.level).forEach(([k, v]) => {
        if (!isCh2124Code(k)) { outL[k] = v; return; }
        const m = mapCh2124Code(k, null, v);
        if (m) outL[m[1]] = outL[m[1]] ? maxLv(outL[m[1]], v) : v;
      });
      obj.level = outL;
    }
    if (obj.adaptLv && typeof obj.adaptLv === 'object') {
      const outAL = {};
      Object.entries(obj.adaptLv).forEach(([k, v]) => {
        if (!isCh2124Code(k)) { outAL[k] = v; return; }
        const m = mapCh2124Code(k, null, lvMap[k] || v);
        if (m) outAL[m[1]] = outAL[m[1]] ? maxLv(outAL[m[1]], v) : v;
      });
      obj.adaptLv = outAL;
    }
    if (obj.adaptAt && typeof obj.adaptAt === 'object') {
      const outAA = {};
      Object.entries(obj.adaptAt).forEach(([k, v]) => {
        if (!isCh2124Code(k)) { outAA[k] = v; return; }
        const m = mapCh2124Code(k, null, lvMap[k]);
        if (m) outAA[m[1]] = Math.max(+outAA[m[1]] || 0, +v || 0);
      });
      obj.adaptAt = outAA;
    }
    if (obj.manualDone && typeof obj.manualDone === 'object') {
      const outMD = {};
      Object.entries(obj.manualDone).forEach(([k, v]) => {
        if (!isCh2124Code(k)) { outMD[k] = v; return; }
        const m = mapCh2124Code(k, null, lvMap[k]);
        if (m) outMD[m[1]] = !!(outMD[m[1]] || v);
      });
      obj.manualDone = outMD;
    }
    if (Array.isArray(obj.recent)) obj.recent = [...new Set(obj.recent.map((c) => (isCh2124Code(c) ? (mapCh2124Code(c, null, lvMap[c]) || [])[1] : c)).filter(Boolean))];
    if (Array.isArray(obj.fav)) obj.fav = [...new Set(obj.fav.map((c) => (isCh2124Code(c) ? (mapCh2124Code(c, null, lvMap[c]) || [])[1] : c)).filter(Boolean))];
    if (obj.entranceTest && Array.isArray(obj.entranceTest.topics)) {
      obj.entranceTest.topics = obj.entranceTest.topics.map((t) => {
        if (!t || !isCh2124Code(t.code)) return t;
        const m = mapCh2124Code(t.code, null, lvMap[t.code]);
        return m ? Object.assign({}, t, { sec: m[0], code: m[1] }) : t;
      });
    }
    if (Array.isArray(obj.schedule)) {
      obj.schedule = obj.schedule.map((sch) => {
        if (!sch || typeof sch !== 'object') return sch;
        const s2 = Object.assign({}, sch);
        if (Array.isArray(s2.secs)) s2.secs = [...new Set(s2.secs.map((sc) => CH21_24_SEC_FALLBACK[sc] || sc))];
        if (Array.isArray(s2.classwork)) s2.classwork = remap2124List(s2.classwork, false);
        if (Array.isArray(s2.hwItems)) s2.hwItems = remap2124List(s2.hwItems, false);
        return s2;
      });
    }
    if (obj.code && isCh2124Code(obj.code)) {
      const m = mapCh2124Code(obj.code, obj.cur && obj.cur.q && obj.cur.q.id, lvMap[obj.code]);
      if (m) {
        if (m[1] !== obj.code) obj.cur = null;
        obj.sec = m[0]; obj.code = m[1];
      } else if (!TYPE[obj.code] && isCh2124Sec(obj.sec)) {
        const fb = CH21_24_SEC_FALLBACK[obj.sec] || '21.1';
        const sm = secMeta(fb) || firstSec();
        obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
      }
    } else if (obj.sec && isCh2124Sec(obj.sec) && !secMeta(obj.sec)) {
      const fb = CH21_24_SEC_FALLBACK[obj.sec] || '21.1';
      const sm = secMeta(fb) || firstSec();
      obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
    }
    ['learn', 'lp', 'wi', 'patFilter'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => { if (CH21_24_RESET_UI_CODES.has(k)) delete d[k]; });
    });
    ['ls', 'we', 'fmSel', 'fmVar'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => { if (CH21_24_RESET_UI_CODES.has(k.split('|')[0])) delete d[k]; });
    });
    if (obj.dis && typeof obj.dis === 'object') {
      Object.keys(obj.dis).forEach((k) => {
        for (const rc of CH21_24_RESET_UI_CODES) {
          if (k.startsWith(rc)) { delete obj.dis[k]; break; }
        }
      });
    }
    obj.migr = obj.migr || {};
    obj.migr.ch21_24 = 1;
  }

  function applyBatchMigration(obj, cfg) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.migr && obj.migr[cfg.flag]) return;
    const maxLv = (a, b) => ((CH14_16_LV_RANK[a] ?? -1) >= (CH14_16_LV_RANK[b] ?? -1) ? (a || b) : b);
    const lvMap = (obj.level && typeof obj.level === 'object') ? obj.level : {};
    const dropped = cfg.dropped || new Set();
    const resolveCode = (code, id) => {
      if (id && cfg.idMap[id]) {
        const hit = cfg.idMap[id];
        return [hit[0], hit[1], hit[2] || null];
      }
      if (code && cfg.oldToNew[code]) return [cfg.oldToNew[code][0], cfg.oldToNew[code][1], null];
      if (code && TYPE[code]) return [TYPE[code].sec, code, null];
      return null;
    };
    const isPlanAllowed = (code) => {
      if (!cfg.skipBlockedOptInPlan) return true;
      const meta = TYPE[code];
      return !(meta && (meta.rel === 'blocked' || meta.opt));
    };
    const expandPlanTargets = (code) => {
      const sp = cfg.splitTargets && cfg.splitTargets[code];
      if (sp && sp.length) return sp;
      const r = resolveCode(code, null);
      return r ? [[r[0], r[1]]] : [];
    };

    // Tier 1: log, hw, calMeta
    if (Array.isArray(obj.log)) {
      obj.log = obj.log.map((e) => {
        if (!e || (!cfg.isCode(e.code) && !(e.id && cfg.idMap[e.id]))) return e;
        if (e.id && dropped.has(e.id)) return e;
        const m = resolveCode(e.code, e.id);
        return m ? Object.assign({}, e, { sec: m[0], code: m[1], level: m[2] || e.level }) : e;
      });
    }
    if (Array.isArray(obj.hw)) {
      const seenH = new Set(), outH = [];
      obj.hw.forEach((h) => {
        if (!h || !h.code) return;
        if (h.id && dropped.has(h.id)) return;
        const isBatch = cfg.isCode(h.code) || (h.id && cfg.idMap[h.id]);
        const m = isBatch ? resolveCode(h.code, h.id) : [h.sec, h.code, null];
        if (!m) return;
        const hid = h.id || (m[1] + '|' + (h.at || outH.length));
        if (seenH.has(hid)) return;
        seenH.add(hid);
        outH.push(Object.assign({}, h, { sec: m[0], code: m[1], level: m[2] || h.level }));
      });
      obj.hw = outH;
    }
    if (obj.calMeta && typeof obj.calMeta === 'object') {
      const outCM = {};
      Object.entries(obj.calMeta).forEach(([id, meta]) => {
        if (dropped.has(id)) return;
        if (!meta || (!cfg.isCode(meta.code) && !cfg.idMap[id])) { outCM[id] = meta; return; }
        const m = resolveCode(meta.code, id);
        outCM[id] = m ? Object.assign({}, meta, { sec: m[0], code: m[1], lv: m[2] || meta.lv }) : meta;
      });
      obj.calMeta = outCM;
    }

    // Tier 2: plan (with SPLIT expansion), upNext, prevHw, flags, level, adaptLv, adaptAt, manualDone, recent, fav, entranceTest, schedule, chProgress, sec/code
    if (Array.isArray(obj.plan)) {
      const seenP = new Set(), outP = [];
      obj.plan.forEach((it) => {
        if (!it || !it.code) return;
        if (!cfg.isCode(it.code)) {
          if (!seenP.has(it.code)) { seenP.add(it.code); outP.push(it); }
          return;
        }
        expandPlanTargets(it.code).forEach(([ns, nc]) => {
          if (!isPlanAllowed(nc) || seenP.has(nc)) return;
          seenP.add(nc);
          outP.push(Object.assign({}, it, { sec: ns, code: nc }));
        });
      });
      obj.plan = outP;
    }
    const remapList = (arr, dedupByCode) => {
      if (!Array.isArray(arr)) return arr;
      const seen = new Set(), out = [];
      arr.forEach((it) => {
        if (!it || !it.code) return;
        const m = cfg.isCode(it.code) ? resolveCode(it.code, it.id) : [(TYPE[it.code] || {}).sec || it.sec, it.code];
        if (!m) return;
        if (dedupByCode && seen.has(m[1])) return;
        if (dedupByCode) seen.add(m[1]);
        out.push(Object.assign({}, it, { sec: m[0], code: m[1] }));
      });
      return out;
    };
    if (Array.isArray(obj.upNext)) obj.upNext = remapList(obj.upNext, true);
    if (Array.isArray(obj.prevHw)) {
      obj.prevHw = obj.prevHw.map((p) => {
        if (!p || !Array.isArray(p.items)) return p;
        const byCode = {};
        p.items.forEach((it) => {
          if (!it || !it.code) return;
          const m = cfg.isCode(it.code) ? resolveCode(it.code, it.id) : [it.sec, it.code];
          if (!m) return;
          const prev = byCode[m[1]];
          byCode[m[1]] = prev
            ? Object.assign({}, prev, { n: (+prev.n || 0) + (+it.n || 0), done: (+prev.done || 0) + (+it.done || 0), right: (+prev.right || 0) + (+it.right || 0) })
            : Object.assign({}, it, { sec: m[0], code: m[1] });
        });
        return Object.assign({}, p, { items: Object.values(byCode) });
      });
    }
    if (obj.flags && typeof obj.flags === 'object') {
      const outF = {};
      Object.entries(obj.flags).forEach(([k, v]) => {
        if (!cfg.isCode(k)) { outF[k] = v; return; }
        const m = resolveCode(k, null);
        if (m) outF[m[1]] = mergeFlagEntry(outF[m[1]], v, m[0], m[1]);
      });
      obj.flags = outF;
    }
    if (obj.level && typeof obj.level === 'object') {
      const outL = {};
      Object.entries(obj.level).forEach(([k, v]) => {
        if (!cfg.isCode(k)) { outL[k] = v; return; }
        if (cfg.retiredSplitLevel && cfg.retiredSplitLevel.has(k)) return; // derived below from log
        const m = resolveCode(k, null);
        if (m) outL[m[1]] = outL[m[1]] ? maxLv(outL[m[1]], v) : v;
      });
      if (cfg.retiredSplitLevel && Array.isArray(obj.log)) {
        cfg.retiredSplitLevel.forEach((rc) => {
          const targets = (cfg.splitTargets && cfg.splitTargets[rc]) || [];
          const tCodes = new Set(targets.map((x) => x[1]));
          obj.log.forEach((e) => {
            if (e && tCodes.has(e.code) && e.level) outL[e.code] = outL[e.code] ? maxLv(outL[e.code], e.level) : e.level;
          });
        });
      }
      obj.level = outL;
    }
    if (obj.adaptLv && typeof obj.adaptLv === 'object') {
      const outAL = {};
      Object.entries(obj.adaptLv).forEach(([k, v]) => {
        if (!cfg.isCode(k)) { outAL[k] = v; return; }
        const m = resolveCode(k, null);
        if (m) outAL[m[1]] = outAL[m[1]] ? maxLv(outAL[m[1]], v) : v;
      });
      obj.adaptLv = outAL;
    }
    if (obj.adaptAt && typeof obj.adaptAt === 'object') {
      const outAA = {};
      Object.entries(obj.adaptAt).forEach(([k, v]) => {
        if (!cfg.isCode(k)) { outAA[k] = v; return; }
        const m = resolveCode(k, null);
        if (m) outAA[m[1]] = Math.max(+outAA[m[1]] || 0, +v || 0);
      });
      obj.adaptAt = outAA;
    }
    if (obj.manualDone && typeof obj.manualDone === 'object') {
      const outMD = {};
      Object.entries(obj.manualDone).forEach(([k, v]) => {
        if (!cfg.isCode(k)) { outMD[k] = v; return; }
        const m = resolveCode(k, null);
        if (m) outMD[m[1]] = !!(outMD[m[1]] || v);
      });
      obj.manualDone = outMD;
    }
    if (Array.isArray(obj.recent)) obj.recent = [...new Set(obj.recent.map((c) => (cfg.isCode(c) ? (resolveCode(c, null) || [])[1] : c)).filter(Boolean))];
    if (Array.isArray(obj.fav)) obj.fav = [...new Set(obj.fav.map((c) => (cfg.isCode(c) ? (resolveCode(c, null) || [])[1] : c)).filter(Boolean))];
    if (obj.entranceTest && Array.isArray(obj.entranceTest.topics)) {
      obj.entranceTest.topics = obj.entranceTest.topics.map((t) => {
        if (!t || !cfg.isCode(t.code)) return t;
        const m = resolveCode(t.code, null);
        return m ? Object.assign({}, t, { sec: m[0], code: m[1] }) : t;
      });
    }
    const splitSecsSnapshot = (secs) => {
      if (!Array.isArray(secs) || !cfg.secSplit) return secs;
      const snap = secs.slice();
      const out = [];
      snap.forEach((sc) => {
        const rep = cfg.secSplit[sc];
        if (Array.isArray(rep)) rep.forEach((x) => { if (!out.includes(x)) out.push(x); });
        else if (!out.includes(sc)) out.push(sc);
      });
      return out;
    };
    if (obj.chProgress && typeof obj.chProgress === 'object' && cfg.secSplit) {
      const rev = Array.isArray(obj.chProgress.reviewSecs) ? splitSecsSnapshot(obj.chProgress.reviewSecs) : [];
      const revSet = new Set(rev);
      const done = Array.isArray(obj.chProgress.doneSecs) ? splitSecsSnapshot(obj.chProgress.doneSecs).filter((s) => !revSet.has(s)) : [];
      obj.chProgress = Object.assign({}, obj.chProgress, { doneSecs: done, reviewSecs: rev });
    }
    if (Array.isArray(obj.schedule)) {
      obj.schedule = obj.schedule.map((sch) => {
        if (!sch || typeof sch !== 'object') return sch;
        const s2 = Object.assign({}, sch);
        if (Array.isArray(s2.secs)) {
          s2.secs = cfg.secSplit
            ? splitSecsSnapshot(s2.secs)
            : [...new Set(s2.secs.map((sc) => cfg.secFallback[sc] || sc))];
        }
        if (Array.isArray(s2.classwork)) s2.classwork = remapList(s2.classwork, false);
        if (Array.isArray(s2.hwItems)) s2.hwItems = remapList(s2.hwItems, false);
        return s2;
      });
    }
    if (obj.code && cfg.isCode(obj.code)) {
      const qid = obj.cur && obj.cur.q && obj.cur.q.id;
      const m = resolveCode(obj.code, qid);
      if (m) {
        if (m[1] !== obj.code || (qid && dropped.has(qid))) obj.cur = null;
        obj.sec = m[0]; obj.code = m[1];
      } else if (!TYPE[obj.code] && cfg.isSec(obj.sec)) {
        const fb = cfg.secFallback[obj.sec] || cfg.defaultSec;
        const sm = secMeta(fb) || firstSec();
        obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
      }
    } else if (obj.sec && cfg.isSec(obj.sec) && !secMeta(obj.sec)) {
      const fb = cfg.secFallback[obj.sec] || cfg.defaultSec;
      const sm = secMeta(fb) || firstSec();
      obj.sec = sm.sec; obj.code = sm.types[0].code; obj.cur = null;
    }
    ['learn', 'lp', 'wi', 'patFilter'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => { if (cfg.resetUiCodes.has(k)) delete d[k]; });
    });
    ['ls', 'we', 'fmSel', 'fmVar'].forEach((dk) => {
      const d = obj[dk];
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach((k) => { if (cfg.resetUiCodes.has(k.split('|')[0])) delete d[k]; });
    });
    if (obj.dis && typeof obj.dis === 'object') {
      Object.keys(obj.dis).forEach((k) => {
        for (const rc of cfg.resetUiCodes) {
          if (k.startsWith(rc)) { delete obj.dis[k]; break; }
        }
      });
    }
    obj.migr = obj.migr || {};
    obj.migr[cfg.flag] = 1;
  }

  const CH17_20_OLD_TO_NEW = {"17.1:HW":["17.1","17.1:HW"],"17.1:HR":["17.1","17.1:HR"],"17.1:PW":["17.1","17.1:PW"],"17.1:CM":["17.1","17.1:CM"],"17.1:OT":["17.1","17.1:OT"],"17.1:ND":["17.2","17.2:ND"],"17.1:PG":["17.2","17.2:PG"],"17.1:TX":["17.2","17.2:TX"],"17.2:BU":["17.2","17.2:BU"],"17.1:AV":["17.2","17.2:AV"],"17.3:SP":["17.3","17.3:SP"],"17.3:DS":["17.3","17.3:DS"],"17.3:PC":["17.3","17.3:PC"],"17.3:PD":["17.3","17.3:PD"],"17.3:VT":["17.3","17.3:VT"],"17.2:SI":["17.4","17.4:SI"],"17.2:SA":["17.4","17.4:SA"],"17.2:SR":["17.4","17.4:SR"],"17.2:HP":["17.4","17.4:HP"],"17.2:CI":["17.5","17.5:CI"],"17.2:GD":["17.5","17.5:GD"],"17.2:NP":["17.5","17.5:NP"],"17.2:EG":["17.5","17.5:EG"],"18.1:QS":["18.1","18.1:QS"],"18.1:QG":["18.1","18.1:QG"],"18.2:RC":["18.2","18.2:RC"],"18.2:IS":["18.2","18.2:IS"],"18.5:CU":["18.2","18.2:CU"],"18.5:RT":["18.2","18.2:RT"],"18.5:EX":["18.2","18.2:EX"],"18.5:PR":["18.2","18.2:PR"],"18.3:QG":["18.3","18.3:RX"],"18.3:QS":["18.3","18.3:HL"],"18.4:QS":["18.3","18.3:GI"],"18.4:QG":["18.4","18.4:LQ"],"18.4:RC":["18.4","18.4:RC"],"18.6:TG":["18.5","18.5:GR"],"18.7:DL":["18.6","18.6:DL"],"18.7:DP":["18.6","18.6:DP"],"18.7:DS":["18.6","18.6:DS"],"18.7:DB":["18.6","18.6:DB"],"18.7:GP":["18.7","18.7:GP"],"18.7:FP":["18.7","18.7:FP"],"18.7:TE":["18.7","18.7:TE"],"18.7:SP":["18.7","18.7:SP"],"18.7:OP":["18.7","18.7:OP"],"19.1:RG":["19.1","19.1:LS"],"19.1:QT":["19.1","19.1:LS"],"19.1:IP":["19.1","19.1:LS"],"19.1:CV":["19.1","19.1:LS"],"19.1:LT":["19.1","19.1:LS"],"19.1:DS":["19.1","19.1:RS"],"19.2:PR":["19.2","19.2:PL"],"19.2:PY":["19.2","19.2:PL"],"19.2:RS":["19.2","19.2:PL"],"19.2:DS":["19.2","19.2:AX"],"19.3:TR":["19.3","19.3:TA"],"19.4:TR":["19.3","19.3:TA"],"19.4:IR":["19.3","19.3:IR"],"19.4:SC":["19.3","19.3:SC"],"19.3:CH":["19.4","19.4:CH"],"19.4:ET":["19.4","19.4:ET"],"19.4:CE":["19.5","19.5:CE"],"19.4:SS":["19.5","19.5:SS"],"19.4:CQ":["19.5","19.5:CQ"],"19.4:AS":["19.5","19.5:AS"],"19.4:PL":["19.5","19.5:PX"],"20.1:DC":["20.1","20.1:DC"],"20.2:AV":["20.1","20.1:EM"],"20.1:IH":["20.2","20.2:FD"],"20.1:DH":["20.2","20.2:DH"],"20.1:RH":["20.2","20.2:RF"],"20.1:AV":["20.2","20.2:RF"],"20.2:CT":["20.3","20.3:CT"],"20.2:CC":["20.3","20.3:CP"],"20.2:MQ":["20.3","20.3:MQ"],"20.2:RC":["20.3","20.3:RC"]};
  const CH17_20_ID_TO_NEW = {"17.2|17.4|6|a":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x58":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x31":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x22":["17.2","17.2:BU","Hard"],"17.2:BU|t0|18":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x24":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x41":["17.2","17.2:BU","Hard"],"17.2:BU|t0|10":["17.2","17.2:BU","Hard"],"17.2:BU|t0|15":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x34":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x47":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x51":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x60":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x50":["17.2","17.2:BU","Hard"],"17.2:BU|t0|2":["17.2","17.2:BU","Hard"],"17.2:BU|t0|11":["17.2","17.2:BU","Hard"],"17.2:BU|t0|14":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x43":["17.2","17.2:BU","Hard"],"17.2:BU|t0|20":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x52":["17.2","17.2:BU","Hard"],"17.2:BU|t0|13":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x53":["17.2","17.2:BU","Hard"],"17.2:BU|t0|4":["17.2","17.2:BU","Hard"],"17.2:BU|t0|6":["17.2","17.2:BU","Hard"],"17.2:BU|t0|8":["17.2","17.2:BU","Hard"],"17.2:BU|t0|17":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x21":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x23":["17.2","17.2:BU","Hard"],"17.2:BU|t0|9":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x36":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x40":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x56":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x44":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x54":["17.2","17.2:BU","Hard"],"17.2:BU|t0|12":["17.2","17.2:BU","Hard"],"17.2:BU|t0|16":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x35":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x59":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x30":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x49":["17.2","17.2:BU","Hard"],"17.2:BU|t0|1":["17.2","17.2:BU","Hard"],"17.2:BU|t0|7":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x55":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x26":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x38":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x37":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x25":["17.2","17.2:BU","Hard"],"17.2:BU|t0|5":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x46":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x27":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x45":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x57":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x28":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x32":["17.2","17.2:BU","Hard"],"17.2:BU|t0|19":["17.2","17.2:BU","Hard"],"17.2:BU|t0|3":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x33":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x48":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x42":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x39":["17.2","17.2:BU","Hard"],"17.2:BU|t0|x29":["17.2","17.2:BU","Hard"],"17.2:BU|t1|x35":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x33":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x26":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x30":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x34":["17.2","17.2:BU","Easy"],"17.2:BU|t1|9":["17.2","17.2:BU","Easy"],"17.2:BU|t1|14":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x42":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x57":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x48":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x51":["17.2","17.2:BU","Easy"],"17.2:BU|t1|2":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x27":["17.2","17.2:BU","Easy"],"17.2:BU|t1|8":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x53":["17.2","17.2:BU","Easy"],"17.2:BU|t1|18":["17.2","17.2:BU","Easy"],"17.2:BU|t1|7":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x38":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x31":["17.2","17.2:BU","Easy"],"17.2:BU|t1|x41":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x45":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x47":["17.2","17.2:BU","Medium"],"17.2:BU|t1|19":["17.2","17.2:BU","Medium"],"17.2:BU|t1|5":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x22":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x29":["17.2","17.2:BU","Medium"],"17.2:BU|t1|12":["17.2","17.2:BU","Medium"],"17.2:BU|t1|17":["17.2","17.2:BU","Medium"],"17.2:BU|t1|10":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x43":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x24":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x52":["17.2","17.2:BU","Medium"],"17.2:BU|t1|13":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x54":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x56":["17.2","17.2:BU","Medium"],"17.2:BU|t1|1":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x21":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x46":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x59":["17.2","17.2:BU","Medium"],"17.2:BU|t1|6":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x23":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x58":["17.2","17.2:BU","Medium"],"17.2:BU|t1|11":["17.2","17.2:BU","Medium"],"17.2:BU|t1|15":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x32":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x36":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x44":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x39":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x37":["17.2","17.2:BU","Medium"],"17.2:BU|t1|4":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x28":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x49":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x60":["17.2","17.2:BU","Medium"],"17.2:BU|t1|20":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x55":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x50":["17.2","17.2:BU","Medium"],"17.2:BU|t1|16":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x25":["17.2","17.2:BU","Medium"],"17.2:BU|t1|3":["17.2","17.2:BU","Medium"],"17.2:BU|t1|x40":["17.2","17.2:BU","Medium"],"17.2:GD|t2|18":["18.2","18.2:EX","Medium"],"17.2:GD|t2|19":["18.2","18.2:EX","Medium"],"17.2:GD|t2|2":["18.2","18.2:EX","Medium"],"17.2:GD|t2|20":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x35":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x28":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x31":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x32":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x41":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x46":["18.2","18.2:EX","Medium"],"17.2:GD|t2|5":["18.2","18.2:EX","Medium"],"17.2:GD|t2|6":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x36":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x42":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x48":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x29":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x34":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x37":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x43":["18.2","18.2:EX","Medium"],"17.2:GD|t2|x47":["18.2","18.2:EX","Medium"],"17.2:GD|t2|10":["18.2","18.2:EX","Easy"],"17.2:GD|t2|16":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x23":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x33":["18.2","18.2:EX","Easy"],"17.2:GD|t2|15":["18.2","18.2:EX","Easy"],"17.2:GD|t2|17":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x24":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x26":["18.2","18.2:EX","Easy"],"17.2:GD|t2|8":["18.2","18.2:EX","Easy"],"17.2:GD|t2|9":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x22":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x25":["18.2","18.2:EX","Easy"],"17.2:GD|t2|13":["18.2","18.2:EX","Easy"],"17.2:GD|t2|3":["18.2","18.2:EX","Easy"],"17.2:GD|t2|4":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x21":["18.2","18.2:EX","Easy"],"17.2:GD|t2|x30":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x45":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x38":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x39":["18.2","18.2:EX","Hard"],"17.2:GD|t2|1":["18.2","18.2:EX","Hard"],"17.2:GD|t2|11":["18.2","18.2:EX","Hard"],"17.2:GD|t2|7":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x44":["18.2","18.2:EX","Hard"],"17.2:GD|t2|14":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x40":["18.2","18.2:EX","Hard"],"17.2:GD|t2|12":["18.2","18.2:EX","Hard"],"17.2:GD|t2|x27":["18.2","18.2:EX","Hard"],"17.3|17.9|8|b":["17.3","17.3:VT","Hard"],"18.1|18.3|2|c":["18.1","18.1:TP","Easy"],"IG-E-2025W-P2-V22-Q22#-":["18.1","18.1:EQ","Easy"],"IG-E-2026S-P2-V22-Q21#b":["18.1","18.1:TP","Easy"],"IG-E-2026S-P2-V23-Q26#b":["18.1","18.1:TP","Easy"],"18.1|18.3|2|d":["18.1","18.1:TP","Easy"],"18.1|18.3|2|h":["18.1","18.1:TP","Easy"],"18.1|18.3|2|b":["18.1","18.1:TP","Easy"],"18.1|18.3|2|a":["18.1","18.1:TP","Easy"],"18.1|18.3|2|e":["18.1","18.1:TP","Easy"],"18.1|18.3|2|f":["18.1","18.1:TP","Easy"],"18.1|18.3|2|g":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x28":["18.1","18.1:TP","Hard"],"18.1:QG|t1|3":["18.1","18.1:TP","Easy"],"18.1:QG|t1|8":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x24":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x31":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x54":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x60":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x27":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x39":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x52":["18.1","18.1:TP","Hard"],"18.1:QG|t1|12":["18.1","18.1:TP","Easy"],"18.1:QG|t1|17":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x25":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x26":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x55":["18.1","18.1:TP","Easy"],"18.1:QG|t1|1":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x29":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x37":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x46":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x51":["18.1","18.1:TP","Medium"],"18.1:QG|t1|10":["18.1","18.1:TP","Hard"],"18.1:QG|t1|13":["18.1","18.1:TP","Hard"],"18.1:QG|t1|4":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x21":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x33":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x40":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x48":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x30":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x42":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x56":["18.1","18.1:TP","Medium"],"18.1:QG|t1|18":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x47":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x53":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x57":["18.1","18.1:TP","Hard"],"18.1:QG|t1|20":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x32":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x34":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x35":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x43":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x59":["18.1","18.1:TP","Easy"],"18.1:QG|t1|2":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x36":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x38":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x45":["18.1","18.1:TP","Medium"],"18.1:QG|t1|9":["18.1","18.1:TP","Easy"],"18.1:QG|t1|x23":["18.1","18.1:TP","Hard"],"18.1:QG|t1|7":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x41":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x44":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x49":["18.1","18.1:TP","Hard"],"18.1:QG|t1|11":["18.1","18.1:TP","Hard"],"18.1:QG|t1|16":["18.1","18.1:TP","Hard"],"18.1:QG|t1|5":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x22":["18.1","18.1:TP","Hard"],"18.1:QG|t1|x58":["18.1","18.1:TP","Hard"],"18.1:QG|t1|14":["18.1","18.1:TP","Hard"],"18.1:QG|t1|19":["18.1","18.1:TP","Hard"],"18.1:QG|t1|6":["18.1","18.1:TP","Hard"],"18.1:QG|t1|15":["18.1","18.1:TP","Medium"],"18.1:QG|t1|x50":["18.1","18.1:TP","Hard"],"18.1|18.3|3|a":["18.1","18.1:EQ","Medium"],"18.1|18.3|3|c":["18.1","18.1:EQ","Medium"],"18.1|18.3|3|d":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|1":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|10":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|11":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|12":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|13":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|14":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|15":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|16":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|17":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|18":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|19":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|2":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|20":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|3":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|4":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|5":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|6":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|7":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|8":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|9":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x21":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x22":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x23":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x24":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x25":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x26":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x27":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x28":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x29":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x30":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x31":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x32":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x33":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x34":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x35":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x36":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x37":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x38":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x39":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x40":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x41":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x42":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x43":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x44":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x45":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x46":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x47":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x48":["18.1","18.1:EQ","Easy"],"18.1:QG|t2|x49":["18.1","18.1:EQ","Medium"],"18.1:QG|t2|x50":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x51":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x52":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x53":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x54":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x55":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x56":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x57":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x58":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x59":["18.1","18.1:EQ","Hard"],"18.1:QG|t2|x60":["18.1","18.1:EQ","Hard"],"18.1:QG|t0|4":["18.1","18.1:QG","Easy"],"18.1:QG|t0|9":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x47":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x24":["18.1","18.1:QG","Medium"],"18.1:QG|t0|5":["18.1","18.1:QG","Easy"],"18.1:QG|t0|8":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x33":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x34":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x36":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x49":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x22":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x28":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x32":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x48":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x52":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x23":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x38":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x59":["18.1","18.1:QG","Medium"],"18.1:QG|t0|3":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x26":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x30":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x43":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x46":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x37":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x42":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x60":["18.1","18.1:QG","Easy"],"18.1:QG|t0|2":["18.1","18.1:QG","Easy"],"18.1:QG|t0|6":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x45":["18.1","18.1:QG","Easy"],"18.1:QG|t0|20":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x56":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x53":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x21":["18.1","18.1:QG","Medium"],"18.1:QG|t0|10":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x25":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x29":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x55":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x57":["18.1","18.1:QG","Easy"],"18.1:QG|t0|17":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x50":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x27":["18.1","18.1:QG","Easy"],"18.1:QG|t0|x39":["18.1","18.1:QG","Easy"],"18.1:QG|t0|12":["18.1","18.1:QG","Medium"],"18.1:QG|t0|15":["18.1","18.1:QG","Medium"],"18.1:QG|t0|x44":["18.1","18.1:QG","Medium"],"18.3|18.5|5|b.iii":["18.3","18.3:HL","Easy"],"18.3|18.5|4|b.ii":["18.3","18.3:HL","Easy"],"IG-C-2025S-P1-V12-Q14#c":["18.1","18.1:QG","Easy"],"18.3|18.5|5|b.ii":["18.3","18.3:HL","Easy"],"18.3|18.5|1|c":["18.3","18.3:HL","Easy"],"18.3|18.5|1|b":["18.3","18.3:HL","Easy"],"18.3:QG|t1|x25":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x45":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x51":["18.3","18.3:HL","Medium"],"18.3:QG|t1|4":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x27":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x33":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x34":["18.3","18.3:HL","Medium"],"18.3:QG|t0|x56":["18.3","18.3:RX","Hard"],"18.3:QG|t1|11":["18.3","18.3:HL","Medium"],"18.3:QG|t1|2":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x23":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x48":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x49":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x53":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x55":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x59":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x35":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x36":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x37":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x54":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x32":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x44":["18.3","18.3:HL","Medium"],"18.3:QG|t0|16":["18.3","18.3:RX","Hard"],"18.3:QG|t0|x21":["18.3","18.3:RX","Hard"],"18.3:QG|t0|x52":["18.3","18.3:RX","Hard"],"18.3:QG|t1|x28":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x38":["18.3","18.3:HL","Medium"],"18.3:QG|t1|x57":["18.3","18.3:HL","Hard"],"18.3:QG|t1|1":["18.3","18.3:HL","Hard"],"18.3:QG|t1|10":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x21":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x40":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x39":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x43":["18.3","18.3:HL","Hard"],"18.3:QG|t1|14":["18.3","18.3:HL","Hard"],"18.3:QG|t1|15":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x50":["18.3","18.3:HL","Hard"],"18.3:QG|t1|6":["18.3","18.3:HL","Hard"],"18.3:QG|t1|8":["18.3","18.3:HL","Hard"],"18.3:QG|t1|9":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x30":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x46":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x47":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x58":["18.3","18.3:HL","Hard"],"18.3:QG|t1|12":["18.3","18.3:HL","Hard"],"18.3:QG|t1|18":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x24":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x42":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x52":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x56":["18.3","18.3:HL","Hard"],"18.3:QG|t1|16":["18.3","18.3:HL","Hard"],"18.3:QG|t1|17":["18.3","18.3:HL","Hard"],"18.3:QG|t1|3":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x22":["18.3","18.3:HL","Hard"],"18.3:QG|t1|13":["18.3","18.3:HL","Hard"],"18.3:QG|t1|19":["18.3","18.3:HL","Hard"],"18.3:QG|t1|20":["18.3","18.3:HL","Hard"],"18.3:QG|t1|5":["18.3","18.3:HL","Hard"],"18.3:QG|t1|7":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x26":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x29":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x60":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x31":["18.3","18.3:HL","Hard"],"18.3:QG|t1|x41":["18.3","18.3:HL","Hard"],"IG-E-2020S-P2-V21-Q20#-":["18.3","18.3:SL","Easy"],"18.4|18.6|4|-":["18.3","18.3:GI","Easy"],"18.4|18.6|2|c":["18.3","18.3:GI","Easy"],"18.4|18.6|3|a":["18.3","18.3:GI","Easy"],"18.4|18.6|3|c":["18.3","18.3:GI","Easy"],"18.4|18.6|3|b":["18.3","18.3:GI","Easy"],"IG-E-2018W-P4-V41-Q03#d.i":["18.3","18.3:SL","Easy"],"18.4|18.6|2|b":["18.3","18.3:GI","Easy"],"18.5|18.7|2|c.ii":["18.3","18.3:HL","Medium"],"IG-C-2025W-P3-V32-Q27#c":["18.3","18.3:HL","Medium"],"IG-E-2024S-P4-V43-Q05#a.iii":["18.3","18.3:HL","Medium"],"18.5|18.7|3|b":["18.3","18.3:GI","Medium"],"18.5|18.7|2|c.i":["18.3","18.3:RX","Medium"],"18.5:PR|t1|10":["18.3","18.3:HL","Medium"],"18.5:PR|t1|13":["18.3","18.3:HL","Medium"],"18.5:PR|t1|19":["18.3","18.3:HL","Medium"],"18.5:PR|t1|20":["18.3","18.3:HL","Medium"],"18.5:PR|t1|3":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x21":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x39":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x44":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x45":["18.3","18.3:HL","Medium"],"18.5:PR|t1|1":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x22":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x27":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x32":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x41":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x43":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x48":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x50":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x52":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x53":["18.3","18.3:HL","Medium"],"18.5:PR|t1|11":["18.3","18.3:HL","Medium"],"18.5:PR|t1|12":["18.3","18.3:HL","Medium"],"18.5:PR|t1|16":["18.3","18.3:HL","Medium"],"18.5:PR|t1|17":["18.3","18.3:HL","Medium"],"18.5:PR|t1|6":["18.3","18.3:HL","Medium"],"18.5:PR|t1|8":["18.3","18.3:HL","Medium"],"18.5:PR|t1|9":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x24":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x30":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x34":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x38":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x40":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x47":["18.3","18.3:HL","Medium"],"18.5:PR|t1|x54":["18.3","18.3:HL","Medium"],"18.5:PR|t1|14":["18.3","18.3:HL","Medium"],"18.5:PR|t1|15":["18.3","18.3:HL","Medium"],"18.5:PR|t1|4":["18.3","18.3:HL","Medium"],"18.5:PR|t1|5":["18.3","18.3:HL","Medium"],"18.5:PR|t1|7":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x28":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x29":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x49":["18.3","18.3:HL","Hard"],"18.5:PR|t1|18":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x26":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x31":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x33":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x35":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x36":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x55":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x58":["18.3","18.3:HL","Hard"],"18.5:PR|t1|2":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x23":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x25":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x37":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x42":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x46":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x51":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x56":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x57":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x59":["18.3","18.3:HL","Hard"],"18.5:PR|t1|x60":["18.3","18.3:HL","Hard"],"18.5:PR|t0|2":["18.2","18.2:PR","Easy"],"18.5:PR|t0|12":["18.2","18.2:PR","Easy"],"18.5:PR|t0|18":["18.2","18.2:PR","Easy"],"18.5:PR|t0|3":["18.2","18.2:PR","Easy"],"18.5:PR|t0|8":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x27":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x34":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x54":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x55":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x56":["18.2","18.2:PR","Easy"],"18.5:PR|t0|5":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x26":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x28":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x38":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x47":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x50":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x51":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x59":["18.2","18.2:PR","Easy"],"18.5:PR|t0|x43":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x53":["18.2","18.2:PR","Medium"],"18.5:PR|t0|11":["18.2","18.2:PR","Medium"],"18.5:PR|t0|4":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x42":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x46":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x48":["18.2","18.2:PR","Medium"],"18.5:PR|t0|1":["18.2","18.2:PR","Medium"],"18.5:PR|t0|16":["18.2","18.2:PR","Medium"],"18.5:PR|t0|20":["18.2","18.2:PR","Medium"],"18.5:PR|t0|6":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x21":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x22":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x29":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x35":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x37":["18.2","18.2:PR","Medium"],"18.5:PR|t0|x49":["18.2","18.2:PR","Medium"],"18.6|18.10|2|b":["18.5","18.5:RO","Easy"],"18.6|18.10|3|b":["18.5","18.5:DT","Easy"],"18.6|18.10|1|a.ii":["18.5","18.5:DT","Easy"],"18.6|18.10|2|a":["18.5","18.5:RO","Easy"],"18.6|18.10|1|a.i":["18.5","18.5:DT","Easy"],"18.6:TG|t0|x36":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x52":["18.5","18.5:GR","Medium"],"18.6:TG|t0|9":["18.5","18.5:GR","Medium"],"18.6:TG|t0|16":["18.5","18.5:GR","Hard"],"18.6:TG|t0|8":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x43":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x22":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x40":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x41":["18.5","18.5:GR","Medium"],"18.6:TG|t0|19":["18.5","18.5:GR","Medium"],"18.6:TG|t0|10":["18.5","18.5:GR","Medium"],"18.6:TG|t0|20":["18.5","18.5:GR","Medium"],"18.6:TG|t0|5":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x35":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x26":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x29":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x44":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x31":["18.5","18.5:GR","Medium"],"18.6:TG|t0|4":["18.5","18.5:GR","Hard"],"18.6:TG|t0|7":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x33":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x39":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x51":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x38":["18.5","18.5:GR","Medium"],"18.6:TG|t0|11":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x58":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x56":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x37":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x57":["18.5","18.5:GR","Medium"],"18.6:TG|t0|1":["18.5","18.5:GR","Medium"],"18.6:TG|t0|3":["18.5","18.5:GR","Medium"],"18.6:TG|t0|x30":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x47":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x48":["18.5","18.5:GR","Hard"],"18.6:TG|t0|6":["18.5","18.5:GR","Hard"],"18.6:TG|t0|x23":["18.5","18.5:GR","Hard"],"18.6:TG|t0|15":["18.5","18.5:GR","Hard"],"18.6:TG|t0|12":["18.5","18.5:GR","Hard"],"18.6:TG|t1|10":["18.5","18.5:RO","Medium"],"18.6:TG|t1|9":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x21":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x25":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x26":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x27":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x33":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x34":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x41":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x45":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x48":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x57":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x60":["18.5","18.5:RO","Medium"],"18.6:TG|t1|11":["18.5","18.5:RO","Medium"],"18.6:TG|t1|14":["18.5","18.5:RO","Medium"],"18.6:TG|t1|17":["18.5","18.5:RO","Medium"],"18.6:TG|t1|19":["18.5","18.5:RO","Medium"],"18.6:TG|t1|6":["18.5","18.5:RO","Medium"],"18.6:TG|t1|7":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x22":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x24":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x31":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x35":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x37":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x44":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x49":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x51":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x58":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x59":["18.5","18.5:RO","Medium"],"18.6:TG|t1|12":["18.5","18.5:RO","Medium"],"18.6:TG|t1|16":["18.5","18.5:RO","Medium"],"18.6:TG|t1|18":["18.5","18.5:RO","Medium"],"18.6:TG|t1|8":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x43":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x50":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x52":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x54":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x55":["18.5","18.5:RO","Medium"],"18.6|18.10|1|b":["18.5","18.5:GR","Easy"],"18.6:TG|t1|1":["18.5","18.5:RO","Medium"],"18.6:TG|t1|13":["18.5","18.5:RO","Medium"],"18.6:TG|t1|15":["18.5","18.5:RO","Medium"],"18.6:TG|t1|2":["18.5","18.5:RO","Medium"],"18.6:TG|t1|3":["18.5","18.5:RO","Medium"],"18.6:TG|t1|4":["18.5","18.5:RO","Medium"],"18.6:TG|t1|5":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x2":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x23":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x28":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x29":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x40":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x42":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x47":["18.5","18.5:RO","Medium"],"18.6:TG|t1|x53":["18.5","18.5:RO","Medium"],"IG-E-2024S-P2-V22-Q18#b":["18.5","18.5:DT","Medium"],"18.6:TG|t2|15":["18.5","18.5:DT","Easy"],"18.6:TG|t2|11":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x30":["18.5","18.5:DT","Easy"],"18.6:TG|t2|20":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x42":["18.5","18.5:DT","Easy"],"18.6:TG|t2|10":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x50":["18.5","18.5:DT","Easy"],"18.6:TG|t2|13":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x21":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x39":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x53":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x59":["18.5","18.5:DT","Easy"],"18.6:TG|t2|2":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x48":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x60":["18.5","18.5:DT","Medium"],"18.6:TG|t2|4":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x55":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x28":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x36":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x47":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x24":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x54":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x35":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x49":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x27":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x44":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x31":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x38":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x25":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x23":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x29":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x51":["18.5","18.5:DT","Hard"],"18.6:TG|t2|18":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x46":["18.5","18.5:DT","Hard"],"18.6:TG|t2|7":["18.5","18.5:DT","Hard"],"18.6:TG|t2|17":["18.5","18.5:DT","Hard"],"18.6:TG|t2|6":["18.5","18.5:DT","Hard"],"18.6:TG|t2|3":["18.5","18.5:DT","Hard"],"18.6:TG|t2|8":["18.5","18.5:DT","Medium"],"18.6:TG|t2|9":["18.5","18.5:DT","Easy"],"18.6:TG|t2|x37":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x45":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x56":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x40":["18.5","18.5:DT","Medium"],"18.6:TG|t2|19":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x34":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x58":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x43":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x26":["18.5","18.5:DT","Medium"],"18.6:TG|t2|12":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x22":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x32":["18.5","18.5:DT","Medium"],"18.6:TG|t2|16":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x33":["18.5","18.5:DT","Hard"],"18.6:TG|t2|x52":["18.5","18.5:DT","Medium"],"18.6:TG|t2|1":["18.5","18.5:DT","Medium"],"18.6:TG|t2|14":["18.5","18.5:DT","Medium"],"18.6:TG|t2|5":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x41":["18.5","18.5:DT","Medium"],"18.6:TG|t2|x57":["18.5","18.5:DT","Medium"],"18.7:SP|t2|7":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x33":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x26":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x41":["18.7","18.7:NT","Easy"],"18.7:SP|t2|19":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x55":["18.7","18.7:NT","Medium"],"18.7:SP|t2|4":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x39":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x57":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x31":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x25":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x45":["18.7","18.7:NT","Easy"],"18.7:SP|t2|16":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x21":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x46":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x59":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x60":["18.7","18.7:NT","Medium"],"18.7:SP|t2|3":["18.7","18.7:NT","Medium"],"18.7:SP|t2|9":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x47":["18.7","18.7:NT","Easy"],"18.7:SP|t2|18":["18.7","18.7:NT","Medium"],"18.7:SP|t2|1":["18.7","18.7:NT","Medium"],"18.7:SP|t2|10":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x58":["18.7","18.7:NT","Easy"],"18.7:SP|t2|12":["18.7","18.7:NT","Easy"],"18.7:SP|t2|15":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x23":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x24":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x27":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x35":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x28":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x29":["18.7","18.7:NT","Easy"],"18.7:SP|t2|14":["18.7","18.7:NT","Medium"],"18.7:SP|t2|5":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x34":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x49":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x48":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x32":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x43":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x56":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x40":["18.7","18.7:NT","Medium"],"18.7:SP|t2|11":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x30":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x51":["18.7","18.7:NT","Easy"],"18.7:SP|t2|13":["18.7","18.7:NT","Medium"],"18.7:SP|t2|6":["18.7","18.7:NT","Medium"],"18.7:SP|t2|8":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x36":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x38":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x54":["18.7","18.7:NT","Easy"],"18.7:SP|t2|17":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x37":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x44":["18.7","18.7:NT","Medium"],"18.7:SP|t2|20":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x42":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x52":["18.7","18.7:NT","Easy"],"18.7:SP|t2|2":["18.7","18.7:NT","Medium"],"18.7:SP|t2|x22":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x50":["18.7","18.7:NT","Easy"],"18.7:SP|t2|x53":["18.7","18.7:NT","Easy"],"18.7|18.15|1|n":["18.7","18.7:NT","Medium"],"18.7|18.15|1|j":["18.7","18.7:NT","Medium"],"18.7|18.15|1|i":["18.7","18.7:NT","Medium"],"18.7|18.15|1|l":["18.7","18.7:NT","Medium"],"18.7|18.15|1|k":["18.7","18.7:NT","Medium"],"18.7|18.15|1|a":["18.7","18.7:NT","Medium"],"18.7|18.15|1|b":["18.7","18.7:NT","Medium"],"18.7|18.15|1|f":["18.7","18.7:NT","Medium"],"18.7|18.15|1|g":["18.7","18.7:NT","Medium"],"18.7|18.15|1|m":["18.7","18.7:NT","Medium"],"18.7|18.15|1|h":["18.7","18.7:NT","Hard"],"18.7|18.15|1|d":["18.7","18.7:NT","Hard"],"18.7|18.15|1|c":["18.7","18.7:NT","Hard"],"18.7|18.15|1|e":["18.7","18.7:NT","Hard"],"19.1|19.2|2|b":["19.1","19.1:RS","Easy"],"19.1|19.2|1|b":["19.1","19.1:RS","Easy"],"19.1|19.2|1|d":["19.1","19.1:RS","Easy"],"19.1|19.2|2|c":["19.1","19.1:RS","Easy"],"19.1|19.2|2|a":["19.1","19.1:RS","Easy"],"IG-C-2024S-P1-V12-Q05#b":["19.1","19.1:RS","Medium"],"IG-E-2025W-P4-V42-Q03#-":["19.1","19.1:RS","Medium"],"19.1:RG|t1|15":["19.1","19.1:RS","Easy"],"19.1:RG|t1|11":["19.1","19.1:RS","Easy"],"19.1:RG|t1|14":["19.1","19.1:RS","Easy"],"19.1:RG|t1|6":["19.1","19.1:RS","Easy"],"19.1:RG|t1|16":["19.1","19.1:RS","Easy"],"19.1:RG|t1|1":["19.1","19.1:RS","Easy"],"IG-C-2019W-P1-V12-Q14#b":["19.1","19.1:RS","Hard"],"19.1:RG|t1|17":["19.1","19.1:RS","Easy"],"19.1:RG|t1|7":["19.1","19.1:RS","Easy"],"19.1:RG|t1|9":["19.1","19.1:RS","Easy"],"19.1:RG|t1|x21":["19.1","19.1:RS","Easy"],"19.1:RG|t1|10":["19.1","19.1:RS","Easy"],"19.1:RG|t1|18":["19.1","19.1:RS","Easy"],"19.1:RG|t1|2":["19.1","19.1:RS","Easy"],"19.1:RG|t1|4":["19.1","19.1:RS","Easy"],"19.1:RG|t1|5":["19.1","19.1:RS","Easy"],"19.1:RG|t1|x25":["19.1","19.1:RS","Easy"],"19.1|19.2|2|d":["19.1","19.1:RS","Hard"],"19.1|19.2|1|a":["19.1","19.1:RS","Easy"],"19.1|19.2|1|f":["19.1","19.1:RS","Easy"],"19.1:QT|t0|2":["19.1","19.1:LS","Hard"],"19.1:QT|t0|5":["19.1","19.1:LS","Hard"],"19.1:QT|t0|8":["19.1","19.1:LS","Hard"],"19.1:QT|t0|20":["19.1","19.1:LS","Hard"],"19.1:QT|t0|1":["19.1","19.1:LS","Hard"],"19.1:QT|t1|x14":["19.1","19.1:RS","Medium"],"19.1:QT|t0|11":["19.1","19.1:LS","Hard"],"19.1:QT|t1|3":["19.1","19.1:RS","Medium"],"19.1:QT|t1|12":["19.1","19.1:RS","Medium"],"19.1:QT|t1|2":["19.1","19.1:RS","Medium"],"19.1:QT|t1|4":["19.1","19.1:RS","Medium"],"19.1:QT|t1|8":["19.1","19.1:RS","Medium"],"19.1:QT|t1|x28":["19.1","19.1:RS","Medium"],"19.1:QT|t1|7":["19.1","19.1:RS","Medium"],"19.1:QT|t1|x23":["19.1","19.1:RS","Medium"],"19.1:QT|t1|13":["19.1","19.1:RS","Medium"],"19.1:QT|t1|1":["19.1","19.1:RS","Medium"],"19.1:QT|t1|9":["19.1","19.1:RS","Medium"],"19.1:QT|t2|1":["19.1","19.1:SH","Hard"],"19.1|19.2|1|g":["19.1","19.1:RS","Easy"],"19.1:IP|t1|1":["19.1","19.1:RS","Medium"],"19.1:IP|t1|2":["19.1","19.1:RS","Medium"],"19.1|19.1|3|a":["19.1","19.1:LS","Easy"],"19.1|19.1|3|c":["19.1","19.1:LS","Easy"],"19.1:DS|t0|1":["19.1","19.1:LS","Easy"],"19.1:DS|t0|10":["19.1","19.1:LS","Easy"],"19.1:DS|t0|12":["19.1","19.1:LS","Easy"],"19.1:DS|t0|14":["19.1","19.1:LS","Easy"],"19.1:DS|t0|2":["19.1","19.1:LS","Easy"],"19.1:DS|t0|7":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x22":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x23":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x26":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x14":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x21":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x24":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x28":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x3":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x4":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x5":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x6":["19.1","19.1:LS","Easy"],"19.1:DS|t0|x7":["19.1","19.1:LS","Easy"],"19.1:DS|t0|11":["19.1","19.1:LS","Easy"],"19.1:DS|t0|13":["19.1","19.1:LS","Easy"],"19.1:DS|t0|3":["19.1","19.1:LS","Easy"],"19.1:DS|t0|4":["19.1","19.1:LS","Easy"],"19.1:DS|t0|5":["19.1","19.1:LS","Easy"],"19.1:DS|t0|6":["19.1","19.1:LS","Hard"],"19.1:DS|t0|8":["19.1","19.1:LS","Hard"],"19.1:DS|t0|9":["19.1","19.1:LS","Hard"],"19.1:DS|t0|x25":["19.1","19.1:LS","Hard"],"19.1:DS|t0|x27":["19.1","19.1:LS","Hard"],"19.1|19.1|3|b":["19.1","19.1:LS","Medium"],"IG-C-2023S-P1-V12-Q03#-":["19.1","19.1:SH","Hard"],"19.1|19.1|4|a":["19.1","19.1:LS","Hard"],"19.1:DS|t2|1":["19.1","19.1:SH","Hard"],"19.1:DS|t2|x7":["19.1","19.1:SH","Hard"],"19.1|19.1|4|b":["19.1","19.1:LS","Hard"],"IG-C-2025M-P1-V12-Q05#b":["19.1","19.1:SH","Hard"],"IG-E-2025S-P2-V22-Q01#b":["19.1","19.1:SH","Hard"],"IG-C-2026S-P3-V31-Q09#b":["19.1","19.1:SH","Hard"],"19.1|19.2|4|c":["19.1","19.1:RS","Easy"],"19.1:LT|t1|1":["19.1","19.1:RS","Medium"],"19.1:LT|t1|10":["19.1","19.1:RS","Medium"],"19.1:LT|t1|11":["19.1","19.1:RS","Medium"],"19.1:LT|t1|13":["19.1","19.1:RS","Medium"],"19.1:LT|t1|14":["19.1","19.1:RS","Medium"],"19.1:LT|t1|15":["19.1","19.1:RS","Medium"],"19.1:LT|t1|16":["19.1","19.1:RS","Medium"],"19.1:LT|t1|17":["19.1","19.1:RS","Medium"],"19.1:LT|t1|18":["19.1","19.1:RS","Medium"],"19.1:LT|t1|19":["19.1","19.1:RS","Medium"],"19.1:LT|t1|2":["19.1","19.1:RS","Medium"],"19.1:LT|t1|20":["19.1","19.1:RS","Medium"],"19.1:LT|t1|3":["19.1","19.1:RS","Medium"],"19.1:LT|t1|4":["19.1","19.1:RS","Hard"],"19.1:LT|t1|5":["19.1","19.1:RS","Hard"],"19.1:LT|t1|6":["19.1","19.1:RS","Hard"],"19.1:LT|t1|7":["19.1","19.1:RS","Hard"],"19.1:LT|t1|8":["19.1","19.1:RS","Hard"],"19.1:LT|t1|9":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x21":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x22":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x23":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x26":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x27":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x28":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x29":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x31":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x32":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x33":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x35":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x36":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x37":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x39":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x42":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x43":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x44":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x45":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x47":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x48":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x49":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x50":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x52":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x54":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x55":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x56":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x57":["19.1","19.1:RS","Hard"],"19.1:LT|t1|x59":["19.1","19.1:RS","Hard"],"19.2|19.4|2|b":["19.2","19.2:AX","Easy"],"19.2|19.4|2|d":["19.2","19.2:AX","Easy"],"19.2|19.4|1|-":["19.2","19.2:AX","Easy"],"19.2|19.4|2|c":["19.2","19.2:AX","Easy"],"19.2:PY|t1|x22":["19.2","19.2:AX","Medium"],"19.2:PY|t1|10":["19.2","19.2:AX","Medium"],"19.2:PY|t1|x28":["19.2","19.2:AX","Hard"],"19.2:PY|t1|x36":["19.2","19.2:AX","Hard"],"19.2:PY|t1|2":["19.2","19.2:AX","Hard"],"19.2:PY|t1|3":["19.2","19.2:AX","Hard"],"19.2:PY|t1|12":["19.2","19.2:AX","Hard"],"19.2:PY|t1|4":["19.2","19.2:AX","Medium"],"19.2:PY|t1|x1":["19.2","19.2:AX","Medium"],"19.2:PY|t1|1":["19.2","19.2:AX","Medium"],"19.2|19.4|2|a":["19.2","19.2:AX","Easy"],"19.2:RS|t1|2":["19.2","19.2:AX","Medium"],"19.2:RS|t1|4":["19.2","19.2:AX","Hard"],"19.2:RS|t1|3":["19.2","19.2:AX","Hard"],"19.2:RS|t1|x5":["19.2","19.2:AX","Hard"],"19.2:RS|t1|1":["19.2","19.2:AX","Hard"],"19.3|19.5|5|-":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x54":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x42":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x58":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x41":["19.3","19.3:TL","Easy"],"19.3:TR|t1|16":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x48":["19.3","19.3:TL","Easy"],"19.3:TR|t1|6":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x57":["19.3","19.3:TL","Easy"],"19.3:TR|t1|1":["19.3","19.3:TL","Easy"],"19.3:TR|t1|20":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x21":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x29":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x55":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x33":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x35":["19.3","19.3:TL","Easy"],"19.3:TR|t1|15":["19.3","19.3:TL","Medium"],"19.3:TR|t1|7":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x60":["19.3","19.3:TL","Medium"],"19.3:TR|t1|13":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x22":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x36":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x34":["19.3","19.3:TL","Medium"],"19.3:TR|t1|19":["19.3","19.3:TL","Hard"],"19.3:TR|t2|1":["19.4","19.4:ET","Easy"],"19.3:TR|t2|11":["19.4","19.4:ET","Easy"],"19.3:TR|t2|12":["19.4","19.4:ET","Easy"],"19.3:TR|t2|13":["19.4","19.4:ET","Easy"],"19.3:TR|t2|14":["19.4","19.4:ET","Easy"],"19.3:TR|t2|16":["19.4","19.4:ET","Easy"],"19.3:TR|t2|17":["19.4","19.4:ET","Easy"],"19.3:TR|t2|18":["19.4","19.4:ET","Easy"],"19.3:TR|t2|19":["19.4","19.4:ET","Easy"],"19.3:TR|t2|2":["19.4","19.4:ET","Easy"],"19.3:TR|t2|20":["19.4","19.4:ET","Easy"],"19.3:TR|t2|3":["19.4","19.4:ET","Easy"],"19.3:TR|t2|4":["19.4","19.4:ET","Easy"],"19.3:TR|t2|6":["19.4","19.4:ET","Easy"],"19.3:TR|t2|7":["19.4","19.4:ET","Easy"],"19.3:TR|t2|9":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x1":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x11":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x12":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x13":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x14":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x16":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x17":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x18":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x19":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x2":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x20":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x22":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x26":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x29":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x3":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x31":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x32":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x33":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x35":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x36":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x37":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x39":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x4":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x42":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x43":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x46":["19.4","19.4:ET","Easy"],"19.3:TR|t2|x47":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x48":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x49":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x50":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x54":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x55":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x56":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x58":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x59":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x6":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x7":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x9":["19.4","19.4:ET","Medium"],"19.3:TR|t1|11":["19.3","19.3:TL","Medium"],"19.3:TR|t2|10":["19.4","19.4:ET","Medium"],"19.3:TR|t2|15":["19.4","19.4:ET","Medium"],"19.3:TR|t2|5":["19.4","19.4:ET","Medium"],"19.3:TR|t2|8":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x10":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x15":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x21":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x23":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x24":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x25":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x27":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x28":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x30":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x34":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x38":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x40":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x41":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x44":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x45":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x5":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x51":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x52":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x53":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x57":["19.4","19.4:ET","Medium"],"19.3:TR|t2|x8":["19.4","19.4:ET","Medium"],"19.3:TR|t1|x56":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x38":["19.3","19.3:TL","Easy"],"19.3:TR|t1|x46":["19.3","19.3:TL","Hard"],"19.3:TR|t1|4":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x26":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x44":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x50":["19.3","19.3:TL","Hard"],"19.3:TR|t1|10":["19.3","19.3:TL","Medium"],"19.3:TR|t1|14":["19.3","19.3:TL","Medium"],"19.3:TR|t1|9":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x24":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x25":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x45":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x47":["19.3","19.3:TL","Medium"],"19.3:TR|t1|3":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x28":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x39":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x40":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x53":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x37":["19.3","19.3:TL","Hard"],"19.3:TR|t1|18":["19.3","19.3:TL","Medium"],"19.3:TR|t1|5":["19.3","19.3:TL","Medium"],"19.3:TR|t1|x30":["19.3","19.3:TL","Hard"],"19.3:TR|t1|17":["19.3","19.3:TL","Hard"],"19.3:TR|t1|2":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x23":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x31":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x32":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x43":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x51":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x52":["19.3","19.3:TL","Hard"],"19.3:TR|t1|8":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x27":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x49":["19.3","19.3:TL","Hard"],"19.3:TR|t1|x59":["19.3","19.3:TL","Hard"],"19.3:TR|t1|12":["19.3","19.3:TL","Hard"],"20.1:DH|t1|14":["20.2","20.2:DH","Medium"],"20.1:DH|t1|3":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x28":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x33":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x36":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x42":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x50":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x25":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x27":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x34":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x54":["20.2","20.2:DH","Medium"],"20.1:DH|t1|4":["20.2","20.2:DH","Medium"],"20.1:DH|t1|6":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x23":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x58":["20.2","20.2:DH","Medium"],"20.1:DH|t1|10":["20.2","20.2:DH","Medium"],"20.1:DH|t1|5":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x49":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x53":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x29":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x37":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x21":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x39":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x40":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x46":["20.2","20.2:DH","Medium"],"20.1:DH|t1|x55":["20.2","20.2:DH","Medium"],"20.1:DH|t0|12":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x24":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x29":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x43":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x47":["20.2","20.2:FD","Easy"],"20.1:DH|t0|19":["20.2","20.2:FD","Easy"],"20.1:DH|t0|6":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x30":["20.2","20.2:FD","Easy"],"20.1:DH|t0|15":["20.2","20.2:FD","Easy"],"20.1:DH|t0|18":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x25":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x32":["20.2","20.2:FD","Easy"],"20.1:DH|t0|x44":["20.2","20.2:FD","Easy"],"20.1:DH|t0|11":["20.2","20.2:FD","Medium"],"20.1:DH|t0|13":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x48":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x53":["20.2","20.2:FD","Medium"],"20.1:DH|t0|10":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x31":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x51":["20.2","20.2:FD","Medium"],"20.1:DH|t0|20":["20.2","20.2:FD","Medium"],"20.1:DH|t0|8":["20.2","20.2:FD","Medium"],"20.1:DH|t0|9":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x26":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x36":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x42":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x45":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x46":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x49":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x55":["20.2","20.2:FD","Medium"],"20.1:DH|t0|17":["20.2","20.2:FD","Medium"],"20.1:DH|t0|3":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x34":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x59":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x22":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x23":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x50":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x52":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x27":["20.2","20.2:FD","Medium"],"20.1:DH|t0|14":["20.2","20.2:FD","Medium"],"20.1:DH|t0|5":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x21":["20.2","20.2:FD","Medium"],"20.1:DH|t0|x35":["20.2","20.2:FD","Medium"],"20.1:DH|t0|2":["20.2","20.2:FD","Hard"],"20.1:DH|t0|4":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x28":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x39":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x41":["20.2","20.2:FD","Hard"],"20.1:DH|t0|7":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x33":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x38":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x54":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x58":["20.2","20.2:FD","Hard"],"20.1:DH|t0|1":["20.2","20.2:FD","Hard"],"20.1:DH|t0|16":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x37":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x40":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x56":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x57":["20.2","20.2:FD","Hard"],"20.1:DH|t0|x60":["20.2","20.2:FD","Hard"],"20.1|20.1|1|a":["20.2","20.2:FD","Hard"],"20.1:RH|t0|x29":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x34":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x36":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x33":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x44":["20.2","20.2:RF","Medium"],"20.1:RH|t0|18":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x53":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x56":["20.2","20.2:RF","Medium"],"20.1:RH|t0|9":["20.2","20.2:RF","Medium"],"20.1:RH|t0|1":["20.2","20.2:RF","Medium"],"20.1:RH|t0|13":["20.2","20.2:RF","Medium"],"20.1:RH|t0|17":["20.2","20.2:RF","Medium"],"20.1:RH|t0|3":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x23":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x30":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x49":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x35":["20.2","20.2:RF","Medium"],"20.1:RH|t0|11":["20.2","20.2:RF","Medium"],"20.1:RH|t0|12":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x31":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x41":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x55":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x57":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x60":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x37":["20.2","20.2:RF","Medium"],"20.1:RH|t0|x58":["20.2","20.2:RF","Medium"],"IG-E-2025S-P4-V43-Q24#b":["20.2","20.2:RP","Easy"],"20.1:RH|t0|x21":["20.2","20.2:RF","Easy"],"20.1:RH|t0|x22":["20.2","20.2:RF","Easy"],"20.1:RH|t0|x50":["20.2","20.2:RF","Easy"],"20.1|20.1|8|d":["20.2","20.2:RP","Medium"],"20.1|20.1|7|d":["20.2","20.2:RP","Medium"],"20.1:RH|t2|12":["20.2","20.2:RP","Medium"],"20.1:RH|t2|7":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x34":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x27":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x30":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x38":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x53":["20.2","20.2:RP","Easy"],"20.1:RH|t2|10":["20.2","20.2:RP","Medium"],"20.1:RH|t2|11":["20.2","20.2:RP","Easy"],"20.1:RH|t2|20":["20.2","20.2:RP","Medium"],"20.1:RH|t2|6":["20.2","20.2:RP","Medium"],"20.1:RH|t2|8":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x39":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x40":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x44":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x52":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x41":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x31":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x45":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x46":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x54":["20.2","20.2:RP","Easy"],"20.1:RH|t2|3":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x36":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x48":["20.2","20.2:RP","Medium"],"20.1:RH|t2|15":["20.2","20.2:RP","Medium"],"20.1:RH|t2|2":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x28":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x23":["20.2","20.2:RP","Medium"],"20.1:RH|t2|14":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x37":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x49":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x57":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x42":["20.2","20.2:RP","Easy"],"20.1:RH|t2|19":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x25":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x60":["20.2","20.2:RP","Medium"],"20.1:RH|t2|5":["20.2","20.2:RP","Easy"],"20.1:RH|t2|x26":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x50":["20.2","20.2:RP","Easy"],"20.1:RH|t2|13":["20.2","20.2:RP","Easy"],"20.1:RH|t1|4":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x24":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x30":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x35":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x43":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x45":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x47":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x54":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x55":["20.2","20.2:RP","Medium"],"20.1:RH|t2|x55":["20.2","20.2:RP","Easy"],"20.1:RH|t1|1":["20.2","20.2:RP","Medium"],"20.1:RH|t1|15":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x28":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x32":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x40":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x60":["20.2","20.2:RP","Medium"],"20.1:RH|t1|2":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x44":["20.2","20.2:RP","Medium"],"20.1:RH|t1|3":["20.2","20.2:RP","Medium"],"20.1:RH|t1|7":["20.2","20.2:RP","Medium"],"20.1:RH|t1|x26":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x33":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x42":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x50":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x56":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x59":["20.2","20.2:RP","Hard"],"20.1:RH|t2|16":["20.2","20.2:RP","Hard"],"20.1:RH|t2|17":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x33":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x43":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x47":["20.2","20.2:RP","Hard"],"20.1:RH|t1|12":["20.2","20.2:RP","Hard"],"20.1:RH|t1|16":["20.2","20.2:RP","Hard"],"20.1:RH|t1|17":["20.2","20.2:RP","Hard"],"20.1:RH|t1|18":["20.2","20.2:RP","Hard"],"20.1:RH|t1|20":["20.2","20.2:RP","Hard"],"20.1:RH|t1|6":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x27":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x31":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x53":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x56":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x57":["20.2","20.2:RP","Hard"],"20.1:RH|t2|4":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x51":["20.2","20.2:RP","Hard"],"20.1:RH|t2|1":["20.2","20.2:RP","Hard"],"20.1:RH|t1|5":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x23":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x38":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x51":["20.2","20.2:RP","Hard"],"20.1:RH|t1|14":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x21":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x22":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x49":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x3":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x58":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x29":["20.2","20.2:RP","Hard"],"20.1:RH|t2|18":["20.2","20.2:RP","Hard"],"20.1:RH|t1|8":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x29":["20.2","20.2:RP","Hard"],"20.1:RH|t1|10":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x46":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x25":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x36":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x37":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x58":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x24":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x35":["20.2","20.2:RP","Hard"],"20.1:RH|t1|11":["20.2","20.2:RP","Hard"],"20.1:RH|t1|13":["20.2","20.2:RP","Hard"],"20.1:RH|t1|19":["20.2","20.2:RP","Hard"],"20.1:RH|t1|9":["20.2","20.2:RP","Hard"],"20.1:RH|t2|9":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x21":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x34":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x39":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x13":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x22":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x52":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x7":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x1":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x41":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x59":["20.2","20.2:RP","Hard"],"20.1:RH|t1|x48":["20.2","20.2:RP","Hard"],"20.1:RH|t2|x32":["20.2","20.2:RP","Hard"],"20.1:IH|t0|2":["20.2","20.2:FD","Easy"],"20.1:IH|t0|16":["20.2","20.2:FD","Easy"],"20.1|20.1|4|a":["20.2","20.2:RP","Medium"],"20.1|20.1|4|b":["20.2","20.2:RP","Medium"],"20.1|20.1|5|d":["20.2","20.2:RP","Medium"],"20.1|20.1|5|e":["20.2","20.2:RP","Hard"],"20.1|20.1|7|a":["20.2","20.2:RP","Hard"],"20.1|20.1|7|b":["20.2","20.2:RP","Hard"],"20.1|20.1|4|c":["20.2","20.2:RP","Hard"],"20.1:AV|t0|1":["20.2","20.2:RF","Medium"],"20.1:AV|t0|20":["20.2","20.2:RF","Medium"],"20.1:AV|t0|11":["20.2","20.2:RF","Medium"],"20.2:CC|t1|14":["20.3","20.3:CP","Hard"],"20.2:CC|t1|18":["20.3","20.3:CP","Hard"],"20.2:CC|t1|20":["20.3","20.3:CP","Hard"],"20.2:CC|t1|8":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x22":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x29":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x37":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x51":["20.3","20.3:CP","Hard"],"20.2:CC|t1|11":["20.3","20.3:CP","Hard"],"20.2:CC|t1|4":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x28":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x30":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x42":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x43":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x44":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x46":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x53":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x54":["20.3","20.3:CP","Hard"],"20.2:CC|t1|1":["20.3","20.3:CP","Hard"],"20.2:CC|t1|2":["20.3","20.3:CP","Hard"],"20.2:CC|t1|3":["20.3","20.3:CP","Hard"],"20.2:CC|t1|6":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x24":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x39":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x56":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x60":["20.3","20.3:CP","Hard"],"20.2:CC|t1|16":["20.3","20.3:CP","Hard"],"20.2:CC|t1|19":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x27":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x31":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x48":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x55":["20.3","20.3:CP","Hard"],"20.2:CC|t1|12":["20.3","20.3:CP","Hard"],"20.2:CC|t1|13":["20.3","20.3:CP","Hard"],"20.2:CC|t1|9":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x21":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x34":["20.3","20.3:CP","Hard"],"20.2:CC|t1|10":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x35":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x36":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x40":["20.3","20.3:CP","Hard"],"20.2:CC|t1|5":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x26":["20.3","20.3:CP","Hard"],"20.2:CC|t1|x45":["20.3","20.3:CP","Hard"],"20.2|20.2|1|c":["20.3","20.3:CC","Hard"],"IG-E-2021S-P4-V41-Q08#a.ii":["20.3","20.3:CC","Hard"],"20.2|20.2|2|c":["20.3","20.3:CC","Hard"],"20.2|20.2|3|a":["20.3","20.3:CC","Hard"],"20.2:CC|t2|13":["20.3","20.3:CC","Easy"],"20.2:CC|t2|2":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x24":["20.3","20.3:CC","Easy"],"20.2:CC|t2|16":["20.3","20.3:CC","Easy"],"20.2:CC|t2|4":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x29":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x53":["20.3","20.3:CC","Easy"],"20.2:CC|t2|15":["20.3","20.3:CC","Easy"],"20.2:CC|t2|7":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x23":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x42":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x50":["20.3","20.3:CC","Easy"],"20.2:CC|t2|x48":["20.3","20.3:CC","Easy"],"20.2|20.3|4|a":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x59":["20.3","20.3:CC","Medium"],"20.2:CC|t2|12":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x32":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x38":["20.3","20.3:CC","Medium"],"20.2:CC|t2|10":["20.3","20.3:CC","Medium"],"20.2:CC|t2|5":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x21":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x31":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x54":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x56":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x37":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x39":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x25":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x33":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x36":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x55":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x28":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x41":["20.3","20.3:CC","Medium"],"20.2:CC|t2|x57":["20.3","20.3:CC","Medium"],"20.2:CC|t2|18":["20.3","20.3:CC","Hard"],"20.2:CC|t2|20":["20.3","20.3:CC","Hard"],"20.2:CC|t2|3":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x47":["20.3","20.3:CC","Hard"],"20.2:CC|t2|11":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x22":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x34":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x52":["20.3","20.3:CC","Hard"],"20.2:CC|t2|1":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x45":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x44":["20.3","20.3:CC","Hard"],"20.2:CC|t2|17":["20.3","20.3:CC","Hard"],"20.2:CC|t2|6":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x40":["20.3","20.3:CC","Hard"],"20.2:CC|t2|19":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x30":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x49":["20.3","20.3:CC","Hard"],"20.2:CC|t2|9":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x26":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x27":["20.3","20.3:CC","Hard"],"20.2:CC|t2|x58":["20.3","20.3:CC","Hard"],"20.2|20.3|2|a.iii":["20.3","20.3:PC","Easy"],"20.2|20.3|2|b":["20.3","20.3:PC","Easy"],"20.2|20.3|1|e":["20.3","20.3:PC","Easy"],"IG-E-2020W-P4-V42-Q04#a.iii":["20.3","20.3:PC","Medium"],"IG-E-2021W-P4-V41-Q03#b.i":["20.3","20.3:PC","Medium"],"IG-E-2025S-P2-V21-Q12#b":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|2":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x21":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x36":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x44":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x46":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x55":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|7":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x35":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x42":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x58":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|11":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|17":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|18":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|6":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|8":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x37":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x25":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x52":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|10":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|12":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x28":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x40":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x41":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x43":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x51":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x59":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|1":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|13":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|16":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x27":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x45":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x60":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|9":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x31":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x39":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x48":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x49":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|19":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|4":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x22":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x54":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|20":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|5":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x24":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x30":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x34":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x50":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x56":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x32":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x38":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|15":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x23":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|14":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x26":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x29":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|x33":["20.3","20.3:PC","Easy"],"20.2:MQ|t2|x53":["20.3","20.3:PC","Medium"],"20.2:MQ|t2|3":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x47":["20.3","20.3:PC","Hard"],"20.2:MQ|t2|x57":["20.3","20.3:PC","Medium"]};
  const CH17_20_CFG = {
    flag: 'ch17_20',
    isCode: (c) => /^(1[7-9]|20)\.[1-9]:/.test(String(c || '')),
    isSec: (s) => /^(1[7-9]|20)\.[1-9]$/.test(String(s || '')),
    defaultSec: '17.1',
    skipBlockedOptInPlan: true,
    oldToNew: CH17_20_OLD_TO_NEW,
    idMap: CH17_20_ID_TO_NEW,
    dropped: new Set(["18.5:PR::IG-C-2025S-P1-V12-Q14#c","18.3:QS::IG-C-2025W-P3-V32-Q27#c","19.1|19.1|5|-","19.1|19.2|3|-","19.1|19.2|5|-","20.1|20.1|9|a","20.1|20.1|9|b","20.1|20.1|9|c","20.1|20.1|9|d"]),
    secFallback: {"17.4":"17.4","17.5":"17.5","19.5":"19.5","20.3":"20.3","17.1":"17.1","17.2":"17.4","17.3":"17.3","18.1":"18.1","18.2":"18.2","18.5":"18.2","18.3":"18.3","18.4":"18.4","18.6":"18.5","18.7":"18.7","19.1":"19.1","19.2":"19.2","19.3":"19.3","19.4":"19.5","20.1":"20.2","20.2":"20.3"},
    splitTargets: {"17.2:GD":[["17.5","17.5:GD"],["18.2","18.2:EX"]],"18.1:QG":[["18.1","18.1:QG"],["18.1","18.1:TP"],["18.1","18.1:EQ"]],"18.5:PR":[["18.2","18.2:PR"],["18.3","18.3:HL"]],"18.3:QG":[["18.3","18.3:RX"],["18.3","18.3:HL"]],"18.6:TG":[["18.5","18.5:GR"],["18.5","18.5:RO"],["18.5","18.5:DT"]],"18.7:SP":[["18.7","18.7:SP"],["18.7","18.7:NT"]],"19.1:RG":[["19.1","19.1:LS"],["19.1","19.1:RS"]],"19.1:QT":[["19.1","19.1:LS"],["19.1","19.1:RS"],["19.1","19.1:SH"]],"19.1:IP":[["19.1","19.1:LS"],["19.1","19.1:RS"]],"19.1:LT":[["19.1","19.1:LS"],["19.1","19.1:RS"]],"19.1:DS":[["19.1","19.1:RS"],["19.1","19.1:LS"],["19.1","19.1:SH"]],"19.2:PY":[["19.2","19.2:PL"],["19.2","19.2:AX"]],"19.2:RS":[["19.2","19.2:PL"],["19.2","19.2:AX"]],"19.3:TR":[["19.3","19.3:TA"],["19.3","19.3:TL"],["19.4","19.4:ET"]],"20.1:DH":[["20.2","20.2:DH"],["20.2","20.2:FD"]],"20.1:RH":[["20.2","20.2:RF"],["20.2","20.2:RP"]],"20.2:CC":[["20.3","20.3:CP"],["20.3","20.3:CC"]],"20.2:MQ":[["20.3","20.3:MQ"],["20.3","20.3:PC"]]},
    resetUiCodes: new Set(["17.1:OT","17.2:GD","17.3:VT","17.5:GD","19.3:TL","20.3:PC","17.1:ND","17.1:PG","17.1:TX","17.1:AV","17.2:SI","17.2:SA","17.2:SR","17.2:HP","17.2:CI","17.2:NP","17.2:EG","18.5:CU","18.5:RT","18.5:EX","18.5:PR","18.3:QG","18.3:QS","18.4:QS","18.4:QG","18.6:TG","18.7:DL","18.7:DP","18.7:DS","18.7:DB","19.1:RG","19.1:QT","19.1:IP","19.1:CV","19.1:LT","19.1:DS","19.2:PR","19.2:PY","19.2:RS","19.2:DS","19.3:TR","19.4:TR","19.4:IR","19.4:SC","19.3:CH","19.4:CE","19.4:SS","19.4:CQ","19.4:AS","19.4:PL","20.2:AV","20.1:IH","20.1:DH","20.1:RH","20.1:AV","20.2:CT","20.2:CC","20.2:MQ","20.2:RC"]),
  };
  function migrateCh17_20(obj) { return applyBatchMigration(obj, CH17_20_CFG); }

  const CH01_04_OLD_TO_NEW = {"1.1:NI":["1.1","1.1:NT"],"1.1:FD":["1.1","1.1:NT"],"1.1:PA":["1.1","1.1:NT"],"1.1:SQ":["1.1","1.1:SP"],"1.1:PR":["1.2","1.2:PR"],"1.1:SN":["1.1","1.1:SP"],"1.1:EQ":["1.1","1.1:EQ"],"1.1:IQ":["1.1","1.1:IQ"],"1.1:AP":["1.1","1.1:IQ"],"1.1:KY":["1.6","1.6:ES"],"1.2:MU":["1.2","1.2:MU"],"1.2:LC":["1.2","1.2:LC"],"1.2:FA":["1.2","1.2:FA"],"1.2:HC":["1.2","1.2:HC"],"1.3:PR":["1.2","1.2:PR"],"1.3:CP":["1.2","1.2:PR"],"1.3:PF":["1.2","1.2:PF"],"1.3:HC":["1.2","1.2:HC"],"1.3:LC":["1.2","1.2:LC"],"1.3:HL":["1.2","1.2:LC"],"1.4:RP":["1.3","1.3:DC"],"1.4:IQ":["1.3","1.3:DC"],"1.4:OL":["1.3","1.3:DC"],"1.4:AS":["1.3","1.3:OP"],"1.4:MD":["1.3","1.3:OP"],"1.4:SC":["1.3","1.3:AP"],"1.4:MO":["1.3","1.3:AP"],"1.4:TZ":["1.3","1.3:AP"],"1.5:SQ":["1.4","1.4:PW"],"1.5:CU":["1.4","1.4:PW"],"1.5:SR":["1.4","1.4:RT"],"1.5:CR":["1.4","1.4:RT"],"1.5:RO":["1.4","1.4:RT"],"1.5:EP":["1.4","1.4:PW"],"1.5:DO":["1.4","1.4:PW"],"1.5:PF":["1.2","1.2:PF"],"1.5:IM":["1.4","1.4:LI"],"1.5:ID":["1.4","1.4:LI"],"1.5:IP":["1.4","1.4:LI"],"1.5:IZ":["1.4","1.4:LI"],"1.5:NI":["1.4","1.4:NI"],"1.5:BA":["1.4","1.4:NI"],"1.5:FU":["1.4","1.4:FI"],"1.5:FM":["1.4","1.4:FI"],"1.6:NB":["1.5","1.5:OB"],"1.6:CK":["1.5","1.5:OB"],"1.6:BR":["1.5","1.5:BK"],"1.6:TB":["1.5","1.5:BK"],"1.6:NE":["1.5","1.5:BK"],"1.6:FB":["1.5","1.5:FR"],"1.6:RB":["1.5","1.5:FR"],"1.6:PW":["1.5","1.5:FR"],"1.6:IB":["1.5","1.5:PU"],"1.6:PN":["1.5","1.5:PU"],"1.6:MO":["1.5","1.5:PU"],"1.6:CM":["1.5","1.5:PU"],"1.7:PV":["1.6","1.6:RD"],"1.7:DP":["1.6","1.6:RD"],"1.7:SF":["1.6","1.6:SF"],"1.7:ES":["1.6","1.6:ES"],"1.7:SE":["1.6","1.6:ES"],"1.7:FB":["1.6","1.6:ES"],"1.7:TB":["1.6","1.6:ES"],"1.7:PW":["1.6","1.6:ES"],"1.7:RB":["1.6","1.6:ES"],"2.1:NO":["2.1","2.1:NO"],"2.1:WD":["2.1","2.1:EX"],"2.1:CX":["2.1","2.1:EX"],"2.2:SL":["2.2","2.2:LB"],"2.2:SP":["2.2","2.2:SP"],"2.2:SF":["2.2","2.2:SF"],"2.2:CX":["2.1","2.1:EX"],"2.2:SC":["2.2","2.2:FM"],"2.2:PA":["2.2","2.2:FM"],"2.2:SB":["2.2","2.2:LB"],"2.3:LT":["2.3","2.3:CL"],"2.3:CL":["2.3","2.3:CL"],"2.3:CM":["2.3","2.3:CM"],"2.3:PE":["2.3","2.3:CM"],"2.3:MT":["2.3","2.3:MT"],"2.3:DT":["2.3","2.3:DF"],"2.3:MF":["2.3","2.3:DF"],"2.4:E1":["2.4","2.4:EB"],"2.4:ET":["2.4","2.4:EB"],"2.4:AR":["2.4","2.4:EB"],"2.4:EC":["2.4","2.4:EC"],"2.4:TB":["2.4","2.4:EC"],"2.4:NG":["2.4","2.4:NB"],"2.4:SB":["2.4","2.4:NB"],"2.5:MU":["2.5","2.5:BL"],"2.5:DV":["2.5","2.5:BL"],"2.5:PW":["2.5","2.5:BL"],"2.5:ML":["2.5","2.5:ML"],"2.5:EB":["2.5","2.5:ML"],"2.5:NI":["2.5","2.5:NI"],"2.5:XI":["2.5","2.5:XI"],"2.5:XF":["2.5","2.5:FI"],"2.5:XB":["2.5","2.5:FI"],"3.1:AC":["3.1","3.1:AT"],"3.1:OB":["3.1","3.1:AT"],"3.1:RT":["3.1","3.1:AT"],"3.1:RX":["3.1","3.1:AT"],"3.1:PR":["3.1","3.1:AT"],"3.1:AR":["3.1","3.1:AL"],"3.1:LS":["3.1","3.1:AL"],"3.1:VO":["3.1","3.1:AL"],"3.1:PL":["3.2","3.2:PL"],"3.2:TS":["3.2","3.2:TA"],"3.2:IS":["3.2","3.2:TA"],"3.2:TE":["3.2","3.2:TA"],"3.2:PL":["3.2","3.2:PL"],"3.3:QD":["3.3","3.3:QP"],"3.3:QP":["3.3","3.3:QP"],"3.3:QS":["3.3","3.3:QP"],"3.3:IS":["3.2","3.2:TA"],"3.4:PS":["3.3","3.3:PS"],"3.4:RP":["3.3","3.3:RP"],"3.5:CL":["3.4","3.4:CI"],"3.5:CA":["3.4","3.4:CI"],"3.5:CR":["3.4","3.4:CI"],"3.6:LN":["3.4","3.4:CT"],"3.6:TR":["3.4","3.4:CT"],"3.6:CF":["3.4","3.4:CT"],"4.1:CL":["4.1","4.1:CL"],"4.1:CM":["4.1","4.1:CM"],"4.2:TT":["4.2","4.2:TB"],"4.2:FT":["4.2","4.2:TB"],"4.2:GF":["4.2","4.2:TB"],"4.3:GF":["4.2","4.2:TB"],"4.2:SL":["4.2","4.2:SL"],"4.2:TW":["4.2","4.2:TD"],"4.2:DT":["4.2","4.2:TD"],"4.3:PG":["4.3","4.3:PB"],"4.3:BC":["4.3","4.3:PB"],"4.3:PC":["4.3","4.3:PC"],"4.3:LG":["4.3","4.3:LG"]};
  const CH01_04_ID_TO_NEW = {"1.1|1.1|1|i":["1.2","1.2:PR","Hard"],"try:1.1:SN:2":["1.2","1.2:PR","Easy"],"1.1|1.2|1|j":["1.1","1.1:EQ","Medium"],"1.1|1.2|2|k":["1.1","1.1:EQ","Medium"],"1.1|1.2|2|m":["1.1","1.1:EQ","Hard"],"1.1|1.2|2|i":["1.1","1.1:IQ","Medium"],"1.1|1.2|3|a":["1.6","1.6:ES","Easy"],"1.2|1.5|1|i":["1.2","1.2:FA","Medium"],"1.2|1.5|1|j":["1.2","1.2:FA","Medium"],"1.2|1.5|1|k":["1.2","1.2:FA","Hard"],"1.2|1.5|1|l":["1.2","1.2:FA","Hard"],"1.3|1.8|1|i":["1.2","1.2:PF","Hard"],"1.3|1.8|1|j":["1.2","1.2:PF","Hard"],"1.4|1.11|1|i":["1.3","1.3:DC","Medium"],"1.4|1.11|1|j":["1.3","1.3:DC","Hard"],"1.4|1.11|1|k":["1.3","1.3:DC","Hard"],"1.4|1.11|1|l":["1.3","1.3:DC","Hard"],"1.4|1.11|3|i":["1.3","1.3:OP","Medium"],"1.4|1.11|3|j":["1.3","1.3:OP","Hard"],"1.4|1.11|3|k":["1.3","1.3:OP","Hard"],"1.4|1.11|3|l":["1.3","1.3:OP","Hard"],"1.5|1.12|2|a":["1.4","1.4:PW","Hard"],"1.5|1.12|2|b":["1.4","1.4:PW","Hard"],"1.5|1.12|2|c":["1.4","1.4:PW","Hard"],"1.5|1.12|2|d":["1.4","1.4:PW","Hard"],"1.5|1.12|1|e":["1.4","1.4:PW","Easy"],"1.5|1.12|2|e":["1.4","1.4:PW","Medium"],"1.5|1.12|2|f":["1.4","1.4:PW","Medium"],"1.5|1.12|2|h":["1.4","1.4:PW","Hard"],"1.5|1.12|2|i":["1.4","1.4:PW","Hard"],"1.5|1.12|1|i":["1.4","1.4:PW","Hard"],"1.5|1.12|2|g":["1.4","1.4:PW","Hard"],"1.5|1.12|2|j":["1.4","1.4:PW","Hard"],"1.5|1.12|1|j":["1.4","1.4:PW","Hard"],"1.5|1.12|3|j":["1.4","1.4:RT","Hard"],"1.5|1.12|3|k":["1.4","1.4:RT","Hard"],"1.5|1.12|3|l":["1.4","1.4:RT","Hard"],"1.5|1.12|7|c":["1.4","1.4:RT","Medium"],"1.5|1.12|7|d":["1.4","1.4:RT","Medium"],"1.5|1.12|7|a":["1.4","1.4:RT","Medium"],"1.5|1.12|7|b":["1.4","1.4:RT","Medium"],"1.5|1.12|7|f":["1.4","1.4:RT","Medium"],"1.5|1.12|7|l":["1.4","1.4:RT","Medium"],"1.5|1.12|7|h":["1.4","1.4:RT","Hard"],"1.5|1.12|7|i":["1.4","1.4:RT","Hard"],"1.5|1.12|7|e":["1.4","1.4:RT","Hard"],"1.5|1.12|7|k":["1.4","1.4:RT","Hard"],"1.5|1.12|7|g":["1.4","1.4:RT","Hard"],"1.5|1.12|7|j":["1.4","1.4:RT","Hard"],"1.5|1.13|1|a":["1.4","1.4:PW","Medium"],"1.5|1.13|1|b":["1.4","1.4:RT","Medium"],"1.5|1.13|1|c":["1.4","1.4:RT","Medium"],"1.5|1.13|1|e":["1.4","1.4:RT","Hard"],"1.5|1.13|1|f":["1.4","1.4:RT","Hard"],"1.5|1.14|6|g":["1.4","1.4:PW","Hard"],"1.5|1.13|1|d":["1.4","1.4:RT","Hard"],"1.5|1.14|6|f":["1.4","1.4:PW","Hard"],"1.5|1.13|2|b":["1.4","1.4:RT","Hard"],"1.5|1.14|2|b":["1.4","1.4:NI","Easy"],"1.5|1.14|2|c":["1.4","1.4:NI","Medium"],"1.5|1.14|2|d":["1.4","1.4:NI","Medium"],"1.5|1.14|2|h":["1.4","1.4:NI","Easy"],"1.5|1.14|2|g":["1.4","1.4:NI","Medium"],"1.5|1.14|1|k":["1.4","1.4:NI","Hard"],"1.5|1.14|6|d":["1.4","1.4:NI","Easy"],"1.5|1.14|2|l":["1.4","1.4:LI","Medium"],"1.5|1.14|2|j":["1.4","1.4:NI","Medium"],"1.5|1.14|2|k":["1.4","1.4:NI","Hard"],"1.5|1.14|1|i":["1.4","1.4:NI","Hard"],"1.5|1.14|6|b":["1.4","1.4:LI","Medium"],"1.5|1.15|3|l":["1.4","1.4:FI","Medium"],"1.5|1.15|3|j":["1.4","1.4:FI","Medium"],"1.6|1.16|6|a":["1.5","1.5:OB","Medium"],"1.6|1.16|4|e":["1.5","1.5:OB","Medium"],"1.6|1.16|3|j":["1.5","1.5:OB","Medium"],"1.6|1.16|3|m":["1.5","1.5:OB","Medium"],"1.6|1.16|4|a":["1.5","1.5:OB","Hard"],"1.6|1.16|4|d":["1.5","1.5:OB","Hard"],"1.6|1.16|3|l":["1.5","1.5:OB","Hard"],"1.6|1.16|3|n":["1.5","1.5:OB","Hard"],"1.6|1.16|3|o":["1.5","1.5:OB","Hard"],"1.6|1.16|1|j":["1.5","1.5:BK","Hard"],"1.6|1.16|1|k":["1.5","1.5:BK","Hard"],"1.6|1.16|1|i":["1.5","1.5:BK","Hard"],"1.6|1.16|1|l":["1.5","1.5:BK","Hard"],"1.6|1.16|2|f":["1.5","1.5:BK","Hard"],"1.6|1.16|2|i":["1.5","1.5:BK","Hard"],"1.6|1.17|1|m":["1.5","1.5:BK","Medium"],"1.6|1.17|1|n":["1.5","1.5:BK","Medium"],"1.6|1.17|1|o":["1.5","1.5:BK","Hard"],"1.6|1.17|4|d":["1.5","1.5:FR","Medium"],"1.6|1.16|6|b":["1.5","1.5:FR","Medium"],"1.6|1.16|3|i":["1.5","1.5:FR","Medium"],"1.6|1.17|4|e":["1.5","1.5:FR","Medium"],"1.6|1.17|4|f":["1.5","1.5:FR","Medium"],"1.6|1.17|4|a":["1.5","1.5:FR","Medium"],"1.6|1.17|4|b":["1.5","1.5:FR","Hard"],"1.6|1.17|4|c":["1.5","1.5:FR","Hard"],"1.6|1.17|4|g":["1.5","1.5:FR","Hard"],"1.6|1.17|4|h":["1.5","1.5:FR","Hard"],"1.6|1.16|6|f":["1.5","1.5:FR","Medium"],"1.6|1.16|6|d":["1.5","1.5:FR","Hard"],"1.7|1.18|4|i":["1.6","1.6:SF","Hard"],"1.7|1.18|4|j":["1.6","1.6:SF","Hard"],"1.7|1.18|4|k":["1.6","1.6:SF","Hard"],"1.7|1.19|2|l":["1.6","1.6:ES","Medium"],"1.7|1.19|2|a":["1.6","1.6:ES","Medium"],"1.7|1.19|2|j":["1.6","1.6:ES","Medium"],"1.7|1.19|2|i":["1.6","1.6:ES","Medium"],"1.7|1.19|2|b":["1.6","1.6:ES","Hard"],"1.7|1.19|2|c":["1.6","1.6:ES","Hard"],"1.7|1.19|2|k":["1.6","1.6:ES","Hard"],"1.7|1.19|2|f":["1.6","1.6:ES","Hard"],"1.7|1.19|2|e":["1.6","1.6:ES","Hard"],"1.7|1.19|2|g":["1.6","1.6:ES","Hard"],"1.7|1.19|2|d":["1.6","1.6:ES","Hard"],"1.7|1.19|2|h":["1.6","1.6:ES","Hard"],"1.7|1.19|3|j":["1.6","1.6:ES","Hard"],"2.1|2.1|1|i":["2.1","2.1:NO","Medium"],"2.1|2.1|1|k":["2.1","2.1:NO","Hard"],"2.2|2.2|3|a.i":["2.2","2.2:LB","Medium"],"2.2|2.2|3|a.ii":["2.2","2.2:LB","Medium"],"2.2|2.2|3|a.iii":["2.2","2.2:LB","Medium"],"2.2|2.2|2|l":["2.2","2.2:SF","Medium"],"2.2|2.2|2|q":["2.2","2.2:SF","Hard"],"2.2|2.2|3|g.iv":["2.2","2.2:LB","Hard"],"2.2|2.2|3|g.v":["2.2","2.2:LB","Hard"],"2.3|2.3|3|g":["2.3","2.3:CM","Medium"],"2.3|2.4|1|g":["2.3","2.3:MT","Medium"],"2.3|2.4|1|j":["2.3","2.3:MT","Medium"],"2.3|2.4|1|k":["2.3","2.3:MT","Medium"],"2.3|2.4|1|i":["2.3","2.3:MT","Medium"],"2.3|2.4|1|h":["2.3","2.3:MT","Hard"],"2.3|2.4|1|l":["2.3","2.3:MT","Hard"],"2.3|2.4|3|l":["2.3","2.3:DF","Medium"],"2.3|2.4|3|j":["2.3","2.3:DF","Medium"],"2.3|2.4|3|i":["2.3","2.3:DF","Hard"],"2.3|2.4|5|k":["2.3","2.3:DF","Hard"],"2.4|2.5|1|l":["2.4","2.4:EB","Medium"],"2.4|2.5|1|d":["2.4","2.4:EB","Hard"],"2.4|2.5|1|f":["2.4","2.4:EB","Hard"],"2.4|2.5|2|j":["2.4","2.4:EB","Hard"],"2.4|2.6|2|l":["2.4","2.4:EC","Medium"],"2.4|2.6|2|j":["2.4","2.4:EC","Hard"],"2.4|2.7|2|i":["2.4","2.4:NB","Medium"],"2.5|2.8|1|c":["2.5","2.5:BL","Medium"],"2.5|2.8|1|d":["2.5","2.5:BL","Medium"],"2.5|2.8|1|e":["2.5","2.5:BL","Medium"],"2.5|2.8|1|f":["2.5","2.5:BL","Medium"],"2.5|2.8|1|k":["2.5","2.5:BL","Medium"],"2.5|2.8|1|i":["2.5","2.5:BL","Hard"],"2.5|2.8|1|j":["2.5","2.5:BL","Hard"],"2.5|2.8|1|l":["2.5","2.5:BL","Hard"],"2.5|2.9|3|a":["2.5","2.5:NI","Hard"],"2.5|2.10|1|o":["2.5","2.5:FI","Hard"],"2.5|2.9|3|b":["2.5","2.5:NI","Hard"],"2.5|2.9|3|i":["2.5","2.5:NI","Hard"],"2.5|2.10|1|a":["2.5","2.5:FI","Easy"],"2.5|2.10|1|b":["2.5","2.5:FI","Medium"],"2.5|2.8|2|g":["2.5","2.5:BL","Medium"],"2.5|2.9|3|g":["2.5","2.5:NI","Hard"],"2.5|2.9|3|d":["2.5","2.5:NI","Hard"],"2.5|2.9|3|h":["2.5","2.5:NI","Hard"],"2.5|2.10|1|e":["2.5","2.5:FI","Easy"],"2.5|2.10|1|j":["2.5","2.5:FI","Hard"],"2.5|2.10|1|n":["2.5","2.5:FI","Hard"],"2.5|2.10|1|g":["2.5","2.5:FI","Medium"],"2.5|2.10|1|h":["2.5","2.5:FI","Hard"],"2.5|2.10|1|k":["2.5","2.5:FI","Hard"],"2.5|2.10|1|m":["2.5","2.5:FI","Hard"],"2.5|2.10|1|f":["2.5","2.5:FI","Hard"],"2.5|2.10|1|l":["2.5","2.5:FI","Hard"],"2.5|2.8|3|j":["2.5","2.5:BL","Hard"],"2.5|2.8|3|l":["2.5","2.5:BL","Hard"],"2.5|2.9|3|f":["2.5","2.5:NI","Hard"],"2.5|2.9|3|e":["2.5","2.5:NI","Hard"],"2.5|2.10|1|i":["2.5","2.5:FI","Hard"],"2.5|2.10|1|d":["2.5","2.5:FI","Hard"],"2.5|2.9|3|j":["2.5","2.5:ML","Medium"],"2.5|2.10|1|p":["2.5","2.5:FI","Medium"],"2.5|2.8|4|l":["2.5","2.5:ML","Hard"],"2.5|2.10|1|c":["2.5","2.5:FI","Hard"],"2.5|2.9|1|c":["2.5","2.5:NI","Easy"],"2.5|2.9|1|d":["2.5","2.5:NI","Easy"],"2.5|2.9|1|a":["2.5","2.5:NI","Easy"],"2.5|2.9|1|b":["2.5","2.5:NI","Easy"],"2.5|2.10|2|l":["2.5","2.5:FI","Medium"],"try:3.1:PR:2":["3.1","3.1:AT","Easy"],"3.4|3.7|5|a":["3.3","3.3:PS","Hard"],"3.4|3.7|5|b":["3.3","3.3:PS","Hard"],"3.4|3.7|5|c":["3.3","3.3:PS","Hard"],"3.4|3.7|1|a":["3.3","3.3:PS","Easy"],"3.4|3.7|1|b":["3.3","3.3:PS","Easy"],"3.4|3.7|1|e":["3.3","3.3:PS","Medium"],"3.4|3.7|1|f":["3.3","3.3:PS","Medium"],"3.6|3.9|4|b.ii":["3.4","3.4:CT","Medium"],"4.2|4.6|1|a.iii":["4.2","4.2:TD","Medium"],"4.3|4.9|4|d.ii":["4.3","4.3:PC","Medium"],"4.3|4.9|4|d.iv":["4.3","4.3:PC","Hard"],"4.3|4.9|4|d.iii":["4.3","4.3:PC","Hard"]};
  const CH01_04_CFG = {
    flag: 'ch01_04',
    isCode: (c) => /^[1-4]\.[1-9]:/.test(String(c || '')),
    isSec: (s) => /^[1-4]\.[1-9]$/.test(String(s || '')),
    defaultSec: '1.1',
    oldToNew: CH01_04_OLD_TO_NEW,
    idMap: CH01_04_ID_TO_NEW,
    dropped: new Set([]),
    secFallback: {"1.1":"1.1","1.2":"1.2","1.3":"1.2","1.4":"1.3","1.5":"1.4","1.6":"1.5","1.7":"1.6","2.1":"2.1","2.2":"2.2","2.3":"2.3","2.4":"2.4","2.5":"2.5","3.1":"3.1","3.2":"3.2","3.3":"3.3","3.4":"3.3","3.5":"3.4","3.6":"3.4","4.1":"4.1","4.2":"4.2","4.3":"4.3"},
    splitTargets: {"1.1:SN":[["1.1","1.1:SP"],["1.2","1.2:PR"]],"1.4:LI":[["1.4","1.4:LI"],["1.4","1.4:NI"]],"1.4:PW":[["1.4","1.4:PW"],["1.4","1.4:RT"]],"2.5:BL":[["2.5","2.5:BL"],["2.5","2.5:NI"],["2.5","2.5:FI"]],"2.5:ML":[["2.5","2.5:ML"],["2.5","2.5:FI"]]},
    resetUiCodes: new Set(["1.1:NI","1.1:FD","1.1:PA","1.1:SQ","1.1:PR","1.1:SN","1.1:AP","1.1:KY","1.3:PR","1.3:CP","1.3:PF","1.3:HC","1.3:LC","1.3:HL","1.4:RP","1.4:IQ","1.4:OL","1.4:AS","1.4:MD","1.4:SC","1.4:MO","1.4:TZ","1.5:SQ","1.5:CU","1.5:SR","1.5:CR","1.5:RO","1.5:EP","1.5:DO","1.5:PF","1.5:IM","1.5:ID","1.5:IP","1.5:IZ","1.5:NI","1.5:BA","1.5:FU","1.5:FM","1.6:NB","1.6:CK","1.6:BR","1.6:TB","1.6:NE","1.6:FB","1.6:RB","1.6:PW","1.6:IB","1.6:PN","1.6:MO","1.6:CM","1.7:PV","1.7:DP","1.7:SF","1.7:ES","1.7:SE","1.7:FB","1.7:TB","1.7:PW","1.7:RB","2.1:WD","2.1:CX","2.2:SL","2.2:CX","2.2:SC","2.2:PA","2.2:SB","2.3:LT","2.3:PE","2.3:DT","2.3:MF","2.4:E1","2.4:ET","2.4:AR","2.4:TB","2.4:NG","2.4:SB","2.5:MU","2.5:DV","2.5:PW","2.5:EB","2.5:XF","2.5:XB","3.1:AC","3.1:OB","3.1:RT","3.1:RX","3.1:PR","3.1:AR","3.1:LS","3.1:VO","3.1:PL","3.2:TS","3.2:IS","3.2:TE","3.3:QD","3.3:QS","3.3:IS","3.4:PS","3.4:RP","3.5:CL","3.5:CA","3.5:CR","3.6:LN","3.6:TR","3.6:CF","4.2:TT","4.2:FT","4.2:GF","4.3:GF","4.2:TW","4.2:DT","4.3:PG","4.3:BC","1.1:IQ","1.2:LC","1.2:HC","2.3:CL","2.3:CM","2.4:EC","2.5:ML","3.2:PL","3.3:QP"]),
  };
  function migrateCh01_04(obj) { return applyBatchMigration(obj, CH01_04_CFG); }

  const CH05_09_OLD_TO_NEW = {"5.1:EQ":["5.1","5.1:EQ"],"5.1:SF":["5.1","5.1:SF"],"5.2:SF":["5.1","5.1:SF"],"5.2:AS":["5.2","5.2:FA"],"5.2:AD":["5.2","5.2:FA"],"5.2:WF":["5.2","5.2:FA"],"5.2:MU":["5.2","5.2:MD"],"5.2:DV":["5.2","5.2:MD"],"5.2:WH":["5.2","5.2:MD"],"5.2:PR":["5.2","5.2:MD"],"5.2:DD":["5.2","5.2:DD"],"5.2:OO":["5.2","5.2:OW"],"5.3:PF":["5.3","5.3:CV"],"5.3:FP":["5.3","5.3:CV"],"5.3:PA":["5.3","5.3:PQ"],"5.3:PO":["5.3","5.3:PQ"],"5.3:PC":["5.3","5.3:PC"],"5.3:IN":["5.3","5.3:IN"],"5.3:RP":["5.3","5.3:RP"],"5.3:RV":["5.3","5.3:RV"],"5.4:WS":["5.4","5.4:CV"],"5.4:WO":["5.4","5.4:CV"],"5.4:MD":["5.4","5.4:MD"],"5.4:PW":["5.4","5.4:MD"],"5.4:AS":["5.4","5.4:AS"],"5.4:CD":["5.4","5.4:CL"],"5.4:CA":["5.4","5.4:CL"],"6.1:TS":["6.1","6.1:LN"],"6.1:UB":["6.1","6.1:LN"],"6.1:BR":["6.1","6.1:BR"],"6.1:FN":["6.1","6.1:FR"],"6.1:FX":["6.1","6.1:FR"],"6.1:EX":["6.1","6.1:EX"],"6.2:NC":["6.2","6.2:CF"],"6.2:AC":["6.2","6.2:CF"],"6.2:FC":["6.2","6.2:CB"],"6.2:BC":["6.2","6.2:CB"],"6.2:CK":["6.2","6.2:CB"],"6.2:GR":["6.2","6.2:GR"],"6.2:DS":["6.2","6.2:GR"],"6.2:CX":["6.2","6.2:AP"],"6.2:SF":["6.2","6.2:AP"],"6.3:ON":["6.3","6.3:LI"],"6.3:TW":["6.3","6.3:LI"],"6.3:BK":["6.3","6.3:BD"],"6.3:DN":["6.3","6.3:BD"],"6.3:SB":["6.3","6.3:SB"],"6.3:RP":["6.3","6.3:RP"],"7.1:PP":["7.1","7.1:PG"],"7.1:RE":["7.1","7.1:PG"],"7.1:PA":["7.1","7.1:PG"],"7.1:TR":["7.1","7.1:TT"],"7.1:TZ":["7.1","7.1:TT"],"7.1:SP":["7.1","7.1:CP"],"7.1:CP":["7.1","7.1:CP"],"7.1:CI":["7.1","7.1:CR"],"7.1:SE":["7.1","7.1:CR"],"7.1:CC":["7.1","7.1:CC"],"7.2:NT":["7.2","7.2:NT"],"7.2:CB":["7.2","7.2:CB"],"7.3:CB":["7.3","7.3:CB"],"7.3:PK":["7.3","7.3:CB"],"7.3:PR":["7.3","7.3:PR"],"7.3:CY":["7.3","7.3:PR"],"7.3:PY":["7.3","7.3:PS"],"7.3:SH":["7.3","7.3:PS"],"7.3:OC":["7.3","7.3:CS"],"7.3:CS":["7.3","7.3:CS"],"7.3:FR":["7.3","7.3:CS"],"8.1:IC":["8.1","8.1:IC"],"8.2:IC":["8.1","8.1:IC"],"8.1:EL":["8.1","8.1:EL"],"8.3:EL":["8.1","8.1:EL"],"8.1:CP":["8.1","8.1:CP"],"8.2:CP":["8.1","8.1:CP"],"8.1:RF":["8.1","8.1:RF"],"8.2:RF":["8.1","8.1:RF"],"8.1:EF":["8.1","8.1:EF"],"8.2:SS":["8.2","8.2:SS"],"8.3:SS":["8.2","8.2:SS"],"8.2:SP":["8.2","8.2:SP"],"8.3:IP":["8.3","8.3:IP"],"8.3:ME":["8.3","8.3:ME"],"8.3:CP":["8.3","8.3:AT"],"9.1:AR":["9.1","9.1:AR"],"9.1:QU":["9.1","9.1:QU"],"9.1:CU":["9.1","9.1:CE"],"9.1:GE":["9.1","9.1:CE"],"9.1:RA":["9.1","9.1:CM"],"9.1:NN":["9.1","9.1:CM"],"9.2:IN":["9.2","9.2:RI"],"9.2:FR":["9.2","9.2:RI"],"9.2:TD":["9.2","9.2:RI"],"9.2:SU":["9.2","9.2:RI"],"9.2:PI":["9.2","9.2:RI"],"9.2:CH":["9.2","9.2:CD"],"9.2:DI":["9.2","9.2:CD"],"9.2:RD":["9.2","9.2:RD"],"9.3:SI":["9.3","9.3:SI"],"9.3:IN":["9.3","9.3:SI"],"9.3:OR":["9.3","9.3:SI"],"9.3:LI":["9.3","9.3:AS"],"9.3:SL":["9.3","9.3:AS"],"9.3:ER":["9.3","9.3:AS"],"9.3:MU":["9.3","9.3:MD"],"9.3:DV":["9.3","9.3:MD"],"9.3:MD":["9.3","9.3:MD"],"9.3:NB":["9.3","9.3:BR"],"9.3:SB":["9.3","9.3:BR"],"9.3:BR":["9.3","9.3:BR"],"9.3:R1":["9.3","9.3:RN"],"9.3:R2":["9.3","9.3:RN"],"9.3:GM":["9.3","9.3:GM"],"9.4:LW":["9.4","9.4:LD"],"9.4:AD":["9.4","9.4:LD"],"9.4:DW":["9.4","9.4:LD"],"9.4:IF":["9.4","9.4:LD"],"9.4:IU":["9.4","9.4:OP"],"9.4:CO":["9.4","9.4:OP"],"9.4:RL":["9.4","9.4:OP"],"9.4:MB":["9.4","9.4:SN"],"9.4:BN":["9.4","9.4:SN"],"9.4:DR":["9.4","9.4:VN"],"9.4:RV":["9.4","9.4:VN"],"9.4:SH":["9.4","9.4:SC"],"9.4:CT":["9.4","9.4:SC"]};
  const CH05_09_ID_TO_NEW = {"8.2:IC|t0|1":["8.1","8.1:IC",null],"8.2:IC|t0|5":["8.1","8.1:IC",null],"8.2:IC|t0|6":["8.1","8.1:IC",null],"8.2:IC|t0|7":["8.1","8.1:IC",null],"5.2|5.2|2|b":["5.2","5.2:MD","Medium"],"5.2|5.2|2|f":["5.2","5.2:MD","Hard"],"5.2|5.3|2|k":["5.2","5.2:FA","Hard"],"5.2|5.3|2|l":["5.2","5.2:FA","Hard"],"5.2|5.4|9|b":["5.2","5.2:OW","Hard"],"5.2|5.4|9|a":["5.2","5.2:OW","Hard"],"5.2|5.6|6|-":["5.2","5.2:MD","Hard"],"5.3|5.7|1|i":["5.3","5.3:CV","Hard"],"5.3|5.10|12|-":["5.3","5.3:RP","Hard"],"5.4|5.12|1|c":["5.4","5.4:CV","Hard"],"5.4|5.12|1|j":["5.4","5.4:CV","Hard"],"5.4|5.13|3|i":["5.4","5.4:MD","Hard"],"6.1|6.1|4|f":["6.1","6.1:BR","Hard"],"6.1|6.1|5|a":["6.1","6.1:FR","Medium"],"6.1|6.1|5|f":["6.1","6.1:FR","Medium"],"6.1|6.1|7|e":["6.1","6.1:EX","Hard"],"6.2|6.2|1|l":["6.2","6.2:CF","Medium"],"6.2|6.2|1|d":["6.2","6.2:CF","Medium"],"6.2|6.2|1|c":["6.2","6.2:CF","Hard"],"6.2|6.2|1|j":["6.2","6.2:CF","Hard"],"6.2|6.2|3|j":["6.2","6.2:CB","Medium"],"6.2|6.2|4|d":["6.2","6.2:CB","Medium"],"6.2|6.2|5|h":["6.2","6.2:GR","Medium"],"6.2|6.2|5|b":["6.2","6.2:GR","Easy"],"6.2|6.2|5|f":["6.2","6.2:GR","Hard"],"6.2|6.2|8|c":["6.2","6.2:AP","Medium"],"7.3|7.6|2|b.i":["7.3","7.3:CB","Hard"],"7.3|7.7|11|-":["7.3","7.3:CS","Hard"],"8.2|8.2|4|b.iv":["8.2","8.2:SP","Hard"],"8.2|8.2|5|b":["8.2","8.2:SP","Hard"],"9.1|9.1|1|a":["9.1","9.1:TT","Easy"],"9.1|9.1|1|f":["9.1","9.1:TT","Medium"],"9.1|9.1|1|b":["9.1","9.1:TT","Easy"],"9.1|9.1|1|e":["9.1","9.1:TT","Medium"],"9.1|9.1|1|d":["9.1","9.1:TT","Medium"],"9.1|9.1|3|c":["9.1","9.1:TT","Medium"],"9.1|9.1|3|a":["9.1","9.1:TT","Medium"],"9.1|9.1|3|b":["9.1","9.1:TT","Hard"],"9.1|9.1|1|g":["9.1","9.1:TT","Medium"],"9.1|9.1|1|h":["9.1","9.1:TT","Medium"],"9.1|9.2|3|c.i":["9.1","9.1:CE","Medium"],"9.1|9.2|3|c.ii":["9.1","9.1:CE","Medium"],"9.1|9.1|2|b":["9.1","9.1:TT","Easy"],"9.2|9.5|1|c":["9.2","9.2:RI","Easy"],"9.2|9.5|1|k":["9.2","9.2:RI","Easy"],"9.2|9.6|2|j":["9.2","9.2:RD","Medium"],"9.2|9.6|2|k":["9.2","9.2:RD","Medium"],"9.2|9.6|2|i":["9.2","9.2:RD","Hard"],"9.2|9.6|2|l":["9.2","9.2:RD","Hard"],"9.3|9.7|1|c":["9.3","9.3:SI","Medium"],"9.3|9.7|1|g":["9.3","9.3:SI","Medium"],"9.3|9.7|1|h":["9.3","9.3:SI","Medium"],"9.3|9.7|1|l":["9.3","9.3:SI","Hard"],"9.3|9.7|8|a":["9.3","9.3:AS","Medium"],"9.3|9.7|8|e":["9.3","9.3:BR","Medium"],"9.3|9.7|8|d":["9.3","9.3:BR","Hard"],"9.3|9.8|1|b":["9.3","9.3:MD","Medium"],"9.3|9.8|1|h":["9.3","9.3:MD","Medium"],"9.3|9.8|1|d":["9.3","9.3:MD","Hard"],"9.3|9.8|1|g":["9.3","9.3:MD","Hard"],"9.3|9.8|2|f":["9.3","9.3:MD","Medium"],"9.3|9.8|2|g":["9.3","9.3:MD","Hard"],"9.3|9.8|3|j":["9.3","9.3:BR","Medium"],"9.3|9.8|3|k":["9.3","9.3:BR","Hard"],"9.3|9.8|5|l":["9.3","9.3:RN","Medium"],"9.3|9.8|5|k":["9.3","9.3:RN","Hard"],"9.4|9.10|4|d":["9.4","9.4:SN","Medium"],"9.4|9.10|4|c":["9.4","9.4:SN","Medium"],"9.4|9.13|5|a.ii":["9.4","9.4:SN","Medium"],"9.4|9.13|5|a.i":["9.4","9.4:SN","Medium"],"9.4|9.13|5|a.iii":["9.4","9.4:SN","Medium"],"9.4|9.13|5|a.iv":["9.4","9.4:SN","Medium"],"9.4|9.13|5|a.v":["9.4","9.4:SN","Medium"],"9.4|9.11|4|a.i":["9.4","9.4:OP","Medium"],"9.4|9.11|1|b.ii":["9.4","9.4:OP","Hard"]};
  const CH05_09_CFG = {
    flag: 'ch05_09',
    isCode: (c) => /^[5-9]\.[1-9]:/.test(String(c || '')),
    isSec: (s) => /^[5-9]\.[1-9]$/.test(String(s || '')),
    defaultSec: '5.1',
    oldToNew: CH05_09_OLD_TO_NEW,
    idMap: CH05_09_ID_TO_NEW,
    dropped: new Set(["try:5.1:EQ:1","try:5.4:CD:1","try:7.1:TZ:1","try:7.1:SP:1","try:7.2:NT:1","try:7.3:PR:1","try:9.2:TD:1","try:9.2:SU:1","try:9.2:PI:1","try:9.2:DI:1","try:9.3:OR:1","try:9.3:ER:1","try:9.4:DW:1","try:9.4:MB:1","try:9.4:IF:1","try:9.4:CO:1","try:9.4:RL:1","try:9.4:DR:1","try:9.4:SH:1"]),
    secFallback: {"5.1":"5.1","5.2":"5.2","5.3":"5.3","5.4":"5.4","6.1":"6.1","6.2":"6.2","6.3":"6.3","7.1":"7.1","7.2":"7.2","7.3":"7.3","8.1":"8.1","8.2":"8.2","8.3":"8.3","9.1":"9.1","9.2":"9.2","9.3":"9.3","9.4":"9.4"},
    splitTargets: {"8.2:CP":[["8.1","8.1:CP"],["8.2","8.2:SP"]],"8.2:RF":[["8.1","8.1:RF"],["8.2","8.2:SP"]],"9.1:AR":[["9.1","9.1:TT"],["9.1","9.1:AR"]],"9.1:NN":[["9.1","9.1:TT"],["9.1","9.1:CM"]]},
    resetUiCodes: new Set(["5.2:SF","5.2:AS","5.2:AD","5.2:WF","5.2:MU","5.2:DV","5.2:WH","5.2:PR","5.2:OO","5.3:PF","5.3:FP","5.3:PA","5.3:PO","5.4:WS","5.4:WO","5.4:PW","5.4:CD","5.4:CA","6.1:TS","6.1:UB","6.1:FN","6.1:FX","6.2:NC","6.2:AC","6.2:FC","6.2:BC","6.2:CK","6.2:DS","6.2:CX","6.2:SF","6.3:ON","6.3:TW","6.3:BK","6.3:DN","7.1:PP","7.1:RE","7.1:PA","7.1:TR","7.1:TZ","7.1:SP","7.1:CI","7.1:SE","7.3:PK","7.3:CY","7.3:PY","7.3:SH","7.3:OC","7.3:FR","8.2:IC","8.3:EL","8.2:CP","8.2:RF","8.3:SS","8.3:CP","9.1:CU","9.1:GE","9.1:RA","9.1:NN","9.2:IN","9.2:FR","9.2:TD","9.2:SU","9.2:PI","9.2:CH","9.2:DI","9.3:IN","9.3:OR","9.3:LI","9.3:SL","9.3:ER","9.3:MU","9.3:DV","9.3:NB","9.3:SB","9.3:R1","9.3:R2","9.4:LW","9.4:AD","9.4:DW","9.4:IF","9.4:IU","9.4:CO","9.4:RL","9.4:MB","9.4:BN","9.4:DR","9.4:RV","9.4:SH","9.4:CT","5.1:SF","5.4:MD","6.2:GR","7.1:CP","7.3:CB","7.3:PR","7.3:CS","8.1:IC","8.1:EL","8.1:CP","8.1:RF","8.2:SS","9.3:SI","9.3:MD","9.3:BR"]),
  };
  function migrateCh05_09(obj) { return applyBatchMigration(obj, CH05_09_CFG); }

  const CH10_13_OLD_TO_NEW = {"10.1:MC":["10.1","10.1:PL"],"10.1:HV":["10.1","10.1:HV"],"10.1:GR":["10.1","10.1:GG"],"10.1:CX":["10.1","10.1:GG"],"10.1:RE":["10.1","10.1:RE"],"10.1:GI":["10.2","10.2:LF"],"10.1:GP":["10.2","10.2:LF"],"10.1:TP":["10.2","10.2:TP"],"10.1:PA":["10.2","10.2:PA"],"10.1:LM":["10.2","10.2:LM"],"10.1:LG":["10.2","10.2:LM"],"10.1:CD":["10.2","10.2:LM"],"10.1:ME":["10.2","10.2:LM"],"10.1:PE":["10.2","10.2:PE"],"10.1:PB":["10.2","10.2:PE"],"10.2:XB":["10.3","10.3:XB"],"10.2:DP":["10.3","10.3:XB"],"10.2:SQ":["10.3","10.3:SQ"],"10.2:XA":["10.3","10.3:XA"],"10.2:SC":["10.3","10.3:XA"],"10.2:EV":["10.3","10.3:XA"],"10.2:X3":["10.3","10.3:X3"],"10.2:XH":["10.3","10.3:X3"],"10.2:TR":["10.4","10.4:TR"],"10.2:PS":["10.4","10.4:PS"],"10.2:DS":["10.4","10.4:DS"],"10.2:CF":["10.5","10.5:QF"],"10.2:FE":["10.5","10.5:FE"],"11.1:HY":["11.1","11.1:HY"],"11.1:SH":["11.1","11.1:SH"],"11.1:IH":["11.1","11.1:AP"],"11.1:TT":["11.1","11.1:AP"],"11.1:EQ":["11.1","11.1:AP"],"11.1:CV":["11.1","11.1:CV"],"11.1:CO":["11.1","11.1:CV"],"11.2:TA":["11.2","11.2:TM"],"11.2:TS":["11.2","11.2:TM"],"11.3:TA":["11.2","11.2:TM"],"11.3:TS":["11.2","11.2:TM"],"11.3:AS":["11.2","11.2:TM"],"11.2:SL":["11.2","11.2:SL"],"11.3:SL":["11.2","11.2:SL"],"11.2:NT":["11.2","11.2:NT"],"11.2:XT":["11.2","11.2:NT"],"11.3:NT":["11.2","11.2:NT"],"11.4:CP":["11.3","11.3:CG"],"11.4:ID":["11.3","11.3:CG"],"11.4:SP":["11.3","11.3:CF"],"11.4:PR":["11.3","11.3:CF"],"11.3:AR":["11.4","11.4:AR"],"11.3:VO":["11.4","11.4:VO"],"11.3:KK":["11.4","11.4:KK"],"12.1:RL":["12.1","12.1:RL"],"12.1:MT":["12.1","12.1:MT"],"12.1:CS":["12.1","12.1:CS"],"12.2:RL":["12.2","12.2:CD"],"12.2:SS":["12.2","12.2:SS"],"12.3:FT":["12.3","12.3:FT"],"12.3:SL":["12.3","12.3:SL"],"12.4:GR":["12.4","12.4:GR"],"12.5:RL":["12.5","12.5:QR"],"12.5:SL":["12.5","12.5:QS"],"13.1:LM":["13.1","13.1:LM"],"13.1:PF":["13.1","13.1:LM"],"13.1:OR":["13.1","13.1:UC"],"13.1:MS":["13.1","13.1:UC"],"13.1:LI":["13.1","13.1:UC"],"13.1:AU":["13.1","13.1:AV"],"13.1:VU":["13.1","13.1:AV"],"13.2:CL":["13.2","13.2:CZ"],"13.2:TZ":["13.2","13.2:CZ"],"13.2:DU":["13.2","13.2:TM"],"13.2:AD":["13.2","13.2:TM"],"13.2:ER":["13.2","13.2:TM"],"13.2:WG":["13.2","13.2:TM"],"13.2:TT":["13.2","13.2:TT"],"13.3:WN":["13.3","13.3:BW"],"13.3:NU":["13.3","13.3:BW"],"13.3:DP":["13.3","13.3:BD"],"13.3:SF":["13.3","13.3:BD"],"13.3:UP":["13.3","13.3:UP"],"13.3:DI":["13.3","13.3:DI"],"13.3:QU":["13.3","13.3:QU"],"13.4:PO":["13.4","13.4:RC"],"13.4:SC":["13.4","13.4:RC"],"13.4:IC":["13.4","13.4:RC"],"13.4:DR":["13.4","13.4:DR"],"13.5:BL":["13.5","13.5:BL"],"13.5:MR":["13.5","13.5:FX"],"13.5:DR":["13.5","13.5:FX"]};
  const CH10_13_ID_TO_NEW = {"10.1|10.6|1|d":["10.1","10.1:MI","Easy"],"10.1|10.6|1|e":["10.1","10.1:MI","Easy"],"10.1|10.6|1|f":["10.1","10.1:MI","Easy"],"10.1|10.1|4|b":["10.1","10.1:PL","Medium"],"10.1|10.6|1|g":["10.1","10.1:MI","Easy"],"10.1|10.1|4|c":["10.1","10.1:PL","Medium"],"10.1|10.6|1|c":["10.1","10.1:MI","Easy"],"10.1|10.6|1|a":["10.1","10.1:MI","Easy"],"10.1|10.1|4|a":["10.1","10.1:PL","Medium"],"10.1|10.1|3|a":["10.1","10.1:PL","Easy"],"10.1|10.1|4|f":["10.1","10.1:PL","Medium"],"10.1|10.4|1|b":["10.1","10.1:MI","Easy"],"10.1|10.1|4|d":["10.1","10.1:PL","Medium"],"10.1|10.1|3|c":["10.1","10.1:PL","Medium"],"10.1|10.4|1|d":["10.1","10.1:MI","Medium"],"10.1|10.1|3|b":["10.1","10.1:PL","Medium"],"10.1|10.4|1|a":["10.1","10.1:MI","Medium"],"10.1|10.1|4|e":["10.1","10.1:PL","Medium"],"10.1|10.6|1|b":["10.1","10.1:MI","Medium"],"10.1|10.6|1|i":["10.1","10.1:MI","Medium"],"10.1|10.6|1|h":["10.1","10.1:MI","Medium"],"10.1|10.1|3|d":["10.1","10.1:PL","Medium"],"10.1|10.4|1|c":["10.1","10.1:MI","Medium"],"10.1|10.1|1|o":["10.1","10.1:PL","Easy"],"10.1|10.1|1|b":["10.1","10.1:PL","Easy"],"10.1|10.1|1|j":["10.1","10.1:PL","Easy"],"10.1|10.4|1|e":["10.1","10.1:MI","Hard"],"10.1|10.1|1|a":["10.1","10.1:PL","Easy"],"10.1|10.1|1|p":["10.1","10.1:PL","Easy"],"10.1|10.1|1|g":["10.1","10.1:PL","Easy"],"10.1|10.4|1|f":["10.1","10.1:MI","Hard"],"10.1|10.1|1|c":["10.1","10.1:PL","Easy"],"10.1|10.1|1|d":["10.1","10.1:PL","Easy"],"10.1|10.1|1|e":["10.1","10.1:PL","Easy"],"10.1|10.1|1|f":["10.1","10.1:PL","Easy"],"10.1|10.1|1|l":["10.1","10.1:PL","Easy"],"10.1|10.1|1|h":["10.1","10.1:PL","Medium"],"10.1|10.1|1|i":["10.1","10.1:PL","Medium"],"10.1|10.4|11|c":["10.1","10.1:RE","Hard"],"10.1|10.6|1|k":["10.1","10.1:MI","Medium"],"10.1|10.6|1|j":["10.1","10.1:MI","Medium"],"10.1|10.6|1|l":["10.1","10.1:MI","Hard"],"10.1|10.1|1|m":["10.1","10.1:PL","Hard"],"10.1|10.1|1|n":["10.1","10.1:PL","Hard"],"10.1|10.4|10|b":["10.2","10.2:PA","Easy"],"10.1|10.4|10|c":["10.2","10.2:PA","Easy"],"10.1|10.4|10|a":["10.2","10.2:PA","Easy"],"10.1|10.4|8|e":["10.2","10.2:PA","Easy"],"10.1|10.4|8|f":["10.2","10.2:PA","Easy"],"10.1|10.4|8|a":["10.2","10.2:PA","Easy"],"10.1|10.4|8|b":["10.2","10.2:PA","Medium"],"10.1|10.1|4|g":["10.2","10.2:PA","Medium"],"10.1|10.4|10|d":["10.2","10.2:PA","Medium"],"10.1|10.4|8|d":["10.2","10.2:PA","Medium"],"10.1|10.4|8|c":["10.2","10.2:PA","Medium"],"10.1|10.4|9|b":["10.2","10.2:PA","Medium"],"10.1|10.4|11|a":["10.2","10.2:PA","Medium"],"10.1|10.1|4|h":["10.2","10.2:PA","Hard"],"10.1|10.4|9|e":["10.2","10.2:PA","Hard"],"10.1|10.4|9|d":["10.2","10.2:PA","Hard"],"10.1|10.4|9|a":["10.2","10.2:PA","Hard"],"10.1|10.4|9|c":["10.2","10.2:PA","Hard"],"10.1|10.1|2|-":["10.2","10.2:PA","Hard"],"10.1|10.4|6|a":["10.1","10.1:MI","Medium"],"10.1|10.4|6|b":["10.1","10.1:MI","Medium"],"10.1|10.4|6|c":["10.1","10.1:MI","Medium"],"10.1|10.4|6|d":["10.1","10.1:MI","Hard"],"10.1|10.4|6|e":["10.1","10.1:MI","Hard"],"10.1|10.4|6|f":["10.1","10.1:MI","Hard"],"10.1|10.4|6|g":["10.1","10.1:MI","Hard"],"10.1|10.4|6|h":["10.1","10.1:MI","Hard"],"10.1|10.4|6|i":["10.1","10.1:MI","Hard"],"10.1|10.3|1|a":["10.1","10.1:GG","Easy"],"10.1|10.3|1|b":["10.1","10.1:GG","Easy"],"10.1|10.3|1|c":["10.1","10.1:GG","Easy"],"10.1|10.3|1|d":["10.1","10.1:GG","Easy"],"10.1|10.3|1|e":["10.1","10.1:GG","Easy"],"10.1|10.3|1|f":["10.1","10.1:GG","Easy"],"10.1|10.3|1|g":["10.1","10.1:GG","Medium"],"10.1|10.3|1|h":["10.1","10.1:GG","Medium"],"10.1|10.3|1|i":["10.1","10.1:GG","Medium"],"10.1|10.4|7|a":["10.2","10.2:TP","Medium"],"10.1|10.4|7|b":["10.2","10.2:TP","Hard"],"10.1|10.4|7|d":["10.2","10.2:TP","Hard"],"10.1|10.4|7|c":["10.2","10.2:TP","Hard"],"10.1|10.3|2|a":["10.2","10.2:TP","Easy"],"10.1|10.3|2|b":["10.2","10.2:TP","Easy"],"10.1|10.3|2|c":["10.2","10.2:TP","Easy"],"10.1|10.3|2|d":["10.2","10.2:TP","Medium"],"10.1|10.3|2|f":["10.2","10.2:TP","Medium"],"10.1|10.3|2|e":["10.2","10.2:TP","Medium"],"10.1|10.3|3|-":["10.1","10.1:GG","Easy"],"10.1|10.4|4|a":["10.2","10.2:LF","Easy"],"10.1|10.4|4|f":["10.2","10.2:LF","Easy"],"10.1|10.4|4|c":["10.2","10.2:LF","Easy"],"10.1|10.4|4|e":["10.2","10.2:LF","Medium"],"10.1|10.4|4|b":["10.2","10.2:LF","Medium"],"10.1|10.4|5|b":["10.2","10.2:LF","Medium"],"10.1|10.4|5|c":["10.2","10.2:LF","Medium"],"10.1|10.4|4|d":["10.2","10.2:LF","Hard"],"10.1|10.4|11|b":["10.2","10.2:LF","Hard"],"10.1|10.4|5|a":["10.2","10.2:LF","Hard"],"10.1|10.5|4|b":["10.2","10.2:PE","Easy"],"10.1|10.5|3|-":["10.2","10.2:PE","Easy"],"10.1|10.5|1|-":["10.2","10.2:PE","Easy"],"10.1|10.5|2|a":["10.2","10.2:PE","Medium"],"10.1|10.5|4|a":["10.2","10.2:PE","Medium"],"10.1|10.5|5|-":["10.2","10.2:PE","Hard"],"10.1|10.5|6|-":["10.2","10.2:PE","Hard"],"10.1|10.5|2|b":["10.2","10.2:PE","Hard"],"10.1|10.5|7|a":["10.2","10.2:PE","Easy"],"10.1|10.5|7|c":["10.2","10.2:PE","Medium"],"10.1|10.5|7|b":["10.2","10.2:PE","Medium"],"10.1|10.5|8|-":["10.2","10.2:PE","Hard"],"10.1|10.6|2|a":["10.2","10.2:LF","Easy"],"10.1|10.6|2|b":["10.2","10.2:LF","Easy"],"10.1|10.6|2|g":["10.2","10.2:LF","Easy"],"10.1|10.6|2|h":["10.2","10.2:LF","Medium"],"10.1|10.6|2|c":["10.2","10.2:LF","Medium"],"10.1|10.6|2|d":["10.2","10.2:LF","Hard"],"10.1|10.6|2|e":["10.2","10.2:LF","Hard"],"10.1|10.6|2|f":["10.2","10.2:LF","Hard"],"10.1|10.7|3|-":["10.2","10.2:LM","Easy"],"10.1|10.7|1|c":["10.2","10.2:LM","Easy"],"10.1|10.7|1|e":["10.2","10.2:LM","Easy"],"10.1|10.7|1|a":["10.2","10.2:LM","Easy"],"10.1|10.7|1|b":["10.2","10.2:LM","Easy"],"10.1|10.7|1|d":["10.2","10.2:LM","Medium"],"10.1|10.7|1|f":["10.2","10.2:LM","Medium"],"10.1|10.7|1|g":["10.2","10.2:LM","Medium"],"10.1|10.7|1|h":["10.2","10.2:LM","Medium"],"10.1|10.7|6|a":["10.2","10.2:LM","Hard"],"10.1|10.7|6|b":["10.2","10.2:LM","Hard"],"10.1|10.7|6|c":["10.2","10.2:LM","Hard"],"10.1|10.7|1|i":["10.2","10.2:LM","Hard"],"10.1|10.7|2|a":["10.2","10.2:LM","Easy"],"10.1|10.7|2|b":["10.2","10.2:LM","Easy"],"10.1|10.7|2|c":["10.2","10.2:LM","Easy"],"10.1|10.7|2|d":["10.2","10.2:LM","Medium"],"10.1|10.7|2|e":["10.2","10.2:LM","Medium"],"10.1|10.7|2|f":["10.2","10.2:LM","Hard"],"10.1|10.7|2|g":["10.2","10.2:LM","Hard"],"10.1|10.7|2|h":["10.2","10.2:LM","Hard"],"10.1|10.7|4|-":["10.2","10.2:LM","Medium"],"10.1|10.7|5|-":["10.2","10.2:LM","Hard"],"10.1|10.7|7|-":["10.2","10.2:LM","Easy"],"10.1|10.7|8|-":["10.2","10.2:LM","Hard"],"10.2|10.8|1|a":["10.3","10.3:XB","Easy"],"10.2|10.8|1|f":["10.3","10.3:XB","Easy"],"10.2|10.8|1|b":["10.3","10.3:XB","Easy"],"10.2|10.8|1|c":["10.3","10.3:XB","Easy"],"10.2|10.8|1|d":["10.3","10.3:XB","Easy"],"10.2|10.8|1|g":["10.3","10.3:XB","Medium"],"10.2|10.8|1|h":["10.3","10.3:XB","Medium"],"10.2|10.8|1|j":["10.3","10.3:XB","Medium"],"10.2|10.8|1|l":["10.3","10.3:XB","Medium"],"10.2|10.8|1|m":["10.3","10.3:XB","Medium"],"10.2|10.8|1|o":["10.3","10.3:XB","Medium"],"10.2|10.8|2|a":["10.3","10.3:XB","Hard"],"10.2|10.8|1|k":["10.3","10.3:XB","Hard"],"10.2|10.8|1|q":["10.3","10.3:XB","Hard"],"10.2|10.8|2|g":["10.3","10.3:XB","Hard"],"10.2|10.8|1|e":["10.3","10.3:SQ","Easy"],"10.2|10.9|1|b":["10.3","10.3:SQ","Easy"],"10.2|10.9|1|e":["10.3","10.3:SQ","Easy"],"10.2|10.9|1|h":["10.3","10.3:SQ","Easy"],"10.2|10.8|1|p":["10.3","10.3:SQ","Easy"],"10.2|10.9|1|c":["10.3","10.3:SQ","Easy"],"10.2|10.9|1|a":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|d":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|f":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|g":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|n":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|m":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|p":["10.3","10.3:SQ","Medium"],"10.2|10.9|1|i":["10.3","10.3:SQ","Hard"],"10.2|10.9|1|l":["10.3","10.3:SQ","Hard"],"10.2|10.9|1|o":["10.3","10.3:SQ","Hard"],"10.2|10.9|1|k":["10.3","10.3:SQ","Hard"],"10.2|10.9|1|j":["10.3","10.3:SQ","Hard"],"10.2|10.8|1|i":["10.3","10.3:XB","Easy"],"10.2|10.8|1|n":["10.3","10.3:XB","Medium"],"10.2|10.8|3|f":["10.3","10.3:XB","Medium"],"10.2|10.8|1|r":["10.3","10.3:XB","Hard"],"10.2|10.8|3|a":["10.3","10.3:XA","Easy"],"10.2|10.8|3|b":["10.3","10.3:XA","Easy"],"10.2|10.8|3|c":["10.3","10.3:XA","Easy"],"10.2|10.8|2|e":["10.3","10.3:XA","Easy"],"10.2|10.8|3|d":["10.3","10.3:XA","Easy"],"10.2|10.8|2|b":["10.3","10.3:XA","Medium"],"10.2|10.8|2|d":["10.3","10.3:XA","Medium"],"10.2|10.8|2|i":["10.3","10.3:XA","Medium"],"10.2|10.8|2|j":["10.3","10.3:XA","Medium"],"10.2|10.9|2|e":["10.3","10.3:XA","Medium"],"10.2|10.8|3|g":["10.3","10.3:XA","Hard"],"10.2|10.8|2|c":["10.3","10.3:XA","Hard"],"10.2|10.8|3|e":["10.3","10.3:XA","Hard"],"10.2|10.8|3|i":["10.3","10.3:XA","Hard"],"10.2|10.8|2|f":["10.3","10.3:XA","Hard"],"10.2|10.8|3|h":["10.3","10.3:XA","Hard"],"10.2|10.9|2|d":["10.3","10.3:XA","Hard"],"10.2|10.8|2|h":["10.3","10.3:XA","Hard"],"10.2|10.8|2|k":["10.3","10.3:X3","Easy"],"10.2|10.8|4|b":["10.3","10.3:X3","Easy"],"10.2|10.8|4|c":["10.3","10.3:X3","Medium"],"10.2|10.8|4|a":["10.3","10.3:X3","Hard"],"10.2|10.8|2|l":["10.3","10.3:X3","Hard"],"10.2|10.8|5|g":["10.3","10.3:X3","Easy"],"10.2|10.8|5|h":["10.3","10.3:X3","Easy"],"10.2|10.8|5|d":["10.3","10.3:X3","Easy"],"10.2|10.8|5|i":["10.3","10.3:X3","Easy"],"10.2|10.8|5|a":["10.3","10.3:X3","Medium"],"10.2|10.8|5|b":["10.3","10.3:X3","Medium"],"10.2|10.8|5|f":["10.3","10.3:X3","Medium"],"10.2|10.8|5|c":["10.3","10.3:X3","Medium"],"10.2|10.8|5|e":["10.3","10.3:X3","Hard"],"10.2|10.8|6|b":["10.3","10.3:X3","Hard"],"10.2|10.8|6|a":["10.3","10.3:X3","Hard"],"10.2|10.8|5|j":["10.3","10.3:X3","Hard"],"10.2|10.9|3|d":["10.3","10.3:XA","Easy"],"10.2|10.9|3|e":["10.3","10.3:XA","Easy"],"10.2|10.9|3|a":["10.3","10.3:XA","Medium"],"10.2|10.9|3|b":["10.3","10.3:XA","Medium"],"10.2|10.9|3|c":["10.3","10.3:XA","Medium"],"10.2|10.9|3|f":["10.3","10.3:XA","Hard"],"10.2|10.8|6|c":["10.3","10.3:XA","Hard"],"10.2|10.9|2|j":["10.3","10.3:XA","Easy"],"10.2|10.9|2|c":["10.3","10.3:XA","Easy"],"10.2|10.9|2|a":["10.3","10.3:XA","Easy"],"10.2|10.9|2|g":["10.3","10.3:XA","Medium"],"10.2|10.9|2|b":["10.3","10.3:XA","Medium"],"10.2|10.9|2|h":["10.3","10.3:XA","Medium"],"10.2|10.9|2|i":["10.3","10.3:XA","Hard"],"10.2|10.9|2|f":["10.3","10.3:XA","Hard"],"10.2|10.10|1|f":["10.4","10.4:TR","Easy"],"10.2|10.10|1|j":["10.4","10.4:TR","Easy"],"10.2|10.10|1|b":["10.4","10.4:TR","Easy"],"10.2|10.10|1|c":["10.4","10.4:TR","Easy"],"10.2|10.10|1|a":["10.4","10.4:TR","Easy"],"10.2|10.10|1|d":["10.4","10.4:TR","Easy"],"10.2|10.10|1|e":["10.4","10.4:TR","Easy"],"10.2|10.10|1|g":["10.4","10.4:TR","Easy"],"10.2|10.10|1|h":["10.4","10.4:TR","Easy"],"10.2|10.10|1|i":["10.4","10.4:TR","Easy"],"10.2|10.10|1|k":["10.4","10.4:TR","Easy"],"10.2|10.10|1|l":["10.4","10.4:TR","Easy"],"10.2|10.10|3|e":["10.4","10.4:TR","Medium"],"10.2|10.10|2|j":["10.4","10.4:TR","Medium"],"10.2|10.10|3|f":["10.4","10.4:TR","Medium"],"10.2|10.12|1|e":["10.5","10.5:QF","Easy"],"10.2|10.12|1|g":["10.5","10.5:QF","Easy"],"10.2|10.10|2|d":["10.4","10.4:TR","Medium"],"10.2|10.10|2|a":["10.4","10.4:TR","Medium"],"10.2|10.10|2|b":["10.4","10.4:TR","Medium"],"10.2|10.10|2|c":["10.4","10.4:TR","Medium"],"10.2|10.10|3|b":["10.4","10.4:TR","Medium"],"10.2|10.10|2|k":["10.4","10.4:TR","Medium"],"10.2|10.12|1|h":["10.5","10.5:QF","Medium"],"10.2|10.10|2|e":["10.4","10.4:TR","Hard"],"10.2|10.10|3|a":["10.4","10.4:TR","Hard"],"10.2|10.10|3|d":["10.4","10.4:TR","Hard"],"10.2|10.12|1|f":["10.5","10.5:QF","Medium"],"10.2|10.10|2|l":["10.4","10.4:TR","Hard"],"10.2|10.12|1|d":["10.5","10.5:QF","Medium"],"10.2|10.10|2|g":["10.4","10.4:TR","Hard"],"10.2|10.10|2|h":["10.4","10.4:TR","Hard"],"10.2|10.12|1|i":["10.5","10.5:QF","Medium"],"10.2|10.12|1|j":["10.5","10.5:QF","Medium"],"10.2|10.12|1|n":["10.5","10.5:QF","Hard"],"10.2|10.10|2|i":["10.4","10.4:TR","Hard"],"10.2|10.10|3|g":["10.4","10.4:TR","Hard"],"10.2|10.10|3|h":["10.4","10.4:TR","Hard"],"10.2|10.12|1|l":["10.5","10.5:QF","Hard"],"10.2|10.12|1|m":["10.5","10.5:QF","Hard"],"10.2|10.10|3|j":["10.4","10.4:TR","Hard"],"10.2|10.10|3|k":["10.4","10.4:TR","Hard"],"10.2|10.11|2|a":["10.4","10.4:PS","Easy"],"10.2|10.11|2|b":["10.4","10.4:PS","Easy"],"10.2|10.11|2|e":["10.4","10.4:PS","Easy"],"10.2|10.11|2|f":["10.4","10.4:PS","Easy"],"10.2|10.11|2|i":["10.4","10.4:PS","Easy"],"10.2|10.11|2|g":["10.4","10.4:PS","Medium"],"10.2|10.10|3|i":["10.4","10.4:PS","Medium"],"10.2|10.10|2|f":["10.4","10.4:PS","Medium"],"10.2|10.11|2|c":["10.4","10.4:PS","Medium"],"10.2|10.11|2|d":["10.4","10.4:PS","Medium"],"10.2|10.11|2|h":["10.4","10.4:PS","Hard"],"10.2|10.10|3|c":["10.4","10.4:PS","Hard"],"10.2|10.12|1|o":["10.5","10.5:QF","Hard"],"10.2|10.11|1|d":["10.4","10.4:DS","Easy"],"10.2|10.11|1|g":["10.4","10.4:DS","Easy"],"10.2|10.11|1|b":["10.4","10.4:DS","Easy"],"10.2|10.11|1|c":["10.4","10.4:DS","Easy"],"10.2|10.11|1|o":["10.4","10.4:DS","Easy"],"10.2|10.11|1|p":["10.4","10.4:DS","Easy"],"10.2|10.11|1|a":["10.4","10.4:DS","Easy"],"10.2|10.10|3|l":["10.4","10.4:DS","Medium"],"10.2|10.11|1|e":["10.4","10.4:DS","Medium"],"10.2|10.11|1|f":["10.4","10.4:DS","Medium"],"10.2|10.11|1|j":["10.4","10.4:DS","Medium"],"10.2|10.11|1|h":["10.4","10.4:DS","Medium"],"10.2|10.11|1|i":["10.4","10.4:DS","Medium"],"10.2|10.11|1|k":["10.4","10.4:DS","Medium"],"10.2|10.11|1|l":["10.4","10.4:DS","Hard"],"10.2|10.11|1|m":["10.4","10.4:DS","Hard"],"10.2|10.11|1|n":["10.4","10.4:DS","Hard"],"10.2|10.12|1|k":["10.5","10.5:QF","Easy"],"10.2|10.11|3|-":["10.4","10.4:DS","Hard"],"10.2|10.11|4|-":["10.4","10.4:DS","Hard"],"10.2|10.12|1|b":["10.5","10.5:QF","Easy"],"10.2|10.12|1|a":["10.5","10.5:QF","Easy"],"10.2|10.12|1|c":["10.5","10.5:QF","Medium"],"10.2|10.12|2|a":["10.5","10.5:FE","Easy"],"10.2|10.12|2|e":["10.5","10.5:FE","Easy"],"10.2|10.12|2|b":["10.5","10.5:FE","Easy"],"10.2|10.12|2|f":["10.5","10.5:FE","Medium"],"10.2|10.12|2|d":["10.5","10.5:FE","Medium"],"10.2|10.12|2|c":["10.5","10.5:FE","Medium"],"10.2|10.12|2|g":["10.5","10.5:FE","Medium"],"10.2|10.12|2|h":["10.5","10.5:FE","Hard"],"10.2|10.12|2|i":["10.5","10.5:FE","Hard"],"11.1|11.2|2|-":["11.1","11.1:HY","Medium"],"11.1|11.2|1|-":["11.1","11.1:HY","Medium"],"11.1|11.2|8|-":["11.1","11.1:HY","Medium"],"11.1|11.1|1|b":["11.1","11.1:HY","Easy"],"11.1|11.1|1|c":["11.1","11.1:HY","Easy"],"11.1|11.1|1|d":["11.1","11.1:HY","Easy"],"11.1|11.1|1|e":["11.1","11.1:HY","Easy"],"11.1|11.2|4|-":["11.1","11.1:AP","Easy"],"11.1|11.1|3|f":["11.1","11.1:AP","Medium"],"11.1|11.2|9|-":["11.1","11.1:AP","Hard"],"11.1|11.1|3|g":["11.1","11.1:AP","Easy"],"11.1|11.1|3|h":["11.1","11.1:AP","Medium"],"11.1|11.2|6|a":["11.1","11.1:CV","Easy"],"11.1|11.2|6|b":["11.1","11.1:CV","Medium"],"11.1|11.2|6|c":["11.1","11.1:CV","Medium"],"11.1|11.2|6|d":["11.1","11.1:CV","Hard"],"11.1|11.2|7|-":["11.1","11.1:AP","Easy"],"11.1|11.2|12|-":["11.1","11.1:AP","Hard"],"11.2|11.3|1|a":["11.2","11.2:TM","Easy"],"11.2|11.3|1|b":["11.2","11.2:TM","Hard"],"11.2|11.3|4|-":["11.2","11.2:NT","Easy"],"11.2|11.3|1|i":["11.2","11.2:NT","Hard"],"11.3|11.4|1|a":["11.2","11.2:TM","Easy"],"11.3|11.4|4|c":["11.2","11.2:TM","Easy"],"11.3|11.4|4|b":["11.2","11.2:TM","Easy"],"11.3|11.4|4|a":["11.2","11.2:TM","Medium"],"11.3|11.4|1|b":["11.2","11.2:TM","Medium"],"11.3|11.4|4|d":["11.2","11.2:TM","Hard"],"11.3|11.4|1|f":["11.2","11.2:TM","Easy"],"11.3|11.4|2|a":["11.2","11.2:SL","Easy"],"11.3|11.4|2|b":["11.2","11.2:SL","Easy"],"11.3|11.4|2|c":["11.2","11.2:SL","Easy"],"11.3|11.4|2|d":["11.2","11.2:SL","Medium"],"11.3|11.4|2|e":["11.2","11.2:SL","Medium"],"11.3|11.4|2|f":["11.2","11.2:SL","Medium"],"11.3|11.4|2|g":["11.2","11.2:SL","Medium"],"11.3|11.4|2|h":["11.2","11.2:SL","Hard"],"11.3|11.6|2|a":["11.2","11.2:SL","Hard"],"11.3|11.6|5|a":["11.2","11.2:SL","Hard"],"11.3|11.4|3|-":["11.2","11.2:NT","Easy"],"11.3|11.6|3|-":["11.4","11.4:AR","Easy"],"11.3|11.6|7|a":["11.4","11.4:AR","Easy"],"11.3|11.6|7|d":["11.4","11.4:AR","Easy"],"11.3|11.5|1|a":["11.4","11.4:AR","Easy"],"11.3|11.5|1|b":["11.4","11.4:AR","Easy"],"11.3|11.5|1|c":["11.4","11.4:AR","Easy"],"11.3|11.5|1|d":["11.4","11.4:AR","Medium"],"11.3|11.5|2|a":["11.4","11.4:AR","Medium"],"11.3|11.5|2|b":["11.4","11.4:AR","Medium"],"11.3|11.5|2|c":["11.4","11.4:AR","Medium"],"11.3|11.5|2|d":["11.4","11.4:AR","Medium"],"11.3|11.5|4|-":["11.4","11.4:AR","Medium"],"11.3|11.6|2|b":["11.4","11.4:AR","Hard"],"11.3|11.5|3|c":["11.4","11.4:AR","Hard"],"11.3|11.5|3|a":["11.4","11.4:AR","Hard"],"11.3|11.5|3|b":["11.4","11.4:AR","Hard"],"11.3|11.6|4|-":["11.4","11.4:AR","Hard"],"11.3|11.6|5|b":["11.4","11.4:AR","Hard"],"11.3|11.6|1|-":["11.4","11.4:KK","Easy"],"11.3|11.6|8|-":["11.4","11.4:KK","Medium"],"try:11.3:KK:1":["11.4","11.4:VO","Hard"],"11.3|11.6|7|b":["11.4","11.4:VO","Easy"],"11.3|11.6|7|c":["11.4","11.4:VO","Easy"],"11.3|11.6|6|a":["11.4","11.4:VO","Easy"],"11.3|11.6|6|b":["11.4","11.4:VO","Medium"],"11.3|11.6|6|c":["11.4","11.4:VO","Medium"],"11.3|11.6|6|d":["11.4","11.4:VO","Medium"],"11.3|11.6|2|c":["11.4","11.4:VO","Hard"],"11.3|11.6|5|c":["11.4","11.4:VO","Hard"],"11.3|11.6|9|-":["11.4","11.4:VO","Hard"],"11.4|11.7|1|b.i":["11.3","11.3:CG","Easy"],"11.4|11.7|1|b.ii":["11.3","11.3:CG","Easy"],"11.4|11.7|1|b.iii":["11.3","11.3:CG","Medium"],"11.4|11.7|1|a.i":["11.3","11.3:CG","Medium"],"11.4|11.7|1|a.ii":["11.3","11.3:CG","Hard"],"11.4|11.7|1|a.iii":["11.3","11.3:CG","Hard"],"11.4|11.7|1|c":["11.3","11.3:CG","Hard"],"11.4|11.7|3|a":["11.3","11.3:CG","Medium"],"11.4|11.7|2|a":["11.3","11.3:CG","Hard"],"11.4|11.7|4|a":["11.3","11.3:CF","Medium"],"11.4|11.7|4|b":["11.3","11.3:CF","Medium"],"11.4|11.7|4|c":["11.3","11.3:CF","Hard"],"11.4|11.7|5|-":["11.3","11.3:CF","Medium"],"11.4|11.7|6|-":["11.3","11.3:CF","Hard"],"try:12.1:CS:1":["12.1","12.1:MT","Easy"],"12.1|12.1|11|-":["12.1","12.1:MT","Hard"],"12.2|12.2|2|b":["12.2","12.2:CD","Easy"],"12.2|12.2|2|a":["12.2","12.2:CD","Easy"],"12.2|12.2|2|d":["12.2","12.2:CD","Easy"],"12.2|12.2|2|c":["12.2","12.2:CD","Medium"],"12.2|12.2|1|a.ii":["12.2","12.2:CD","Medium"],"12.2|12.2|1|a.i":["12.2","12.2:CD","Medium"],"12.2|12.2|1|b":["12.2","12.2:CD","Hard"],"12.2|12.2|1|c":["12.2","12.2:CD","Hard"],"12.4|12.4|2|b":["12.4","12.4:GR","Medium"],"12.4|12.4|2|a":["12.4","12.4:GR","Medium"],"12.4|12.4|1|a":["12.4","12.4:GR","Easy"],"12.5|12.5|1|a":["12.5","12.5:QR","Easy"],"12.5|12.5|1|b":["12.5","12.5:QR","Easy"],"12.5|12.5|1|c":["12.5","12.5:QR","Easy"],"12.5|12.5|3|-":["12.5","12.5:QR","Easy"],"12.5|12.5|5|a":["12.5","12.5:QR","Easy"],"12.5|12.5|5|b":["12.5","12.5:QR","Easy"],"12.5|12.5|1|d":["12.5","12.5:QR","Medium"],"12.5|12.5|7|a":["12.5","12.5:QR","Medium"],"12.5|12.5|4|b":["12.5","12.5:QR","Medium"],"12.5|12.5|4|a":["12.5","12.5:QR","Medium"],"12.5|12.5|7|b":["12.5","12.5:QR","Medium"],"12.5|12.5|5|c":["12.5","12.5:QR","Hard"],"12.5|12.5|4|c":["12.5","12.5:QR","Hard"],"12.5|12.5|1|e":["12.5","12.5:QR","Hard"],"12.5|12.5|2|a":["12.5","12.5:QR","Hard"],"12.5|12.5|2|b":["12.5","12.5:QR","Hard"],"12.5|12.5|2|c":["12.5","12.5:QR","Hard"],"12.5|12.5|6|b.i":["12.5","12.5:QS","Easy"],"12.5|12.5|6|b.ii":["12.5","12.5:QS","Easy"],"12.5|12.5|6|c.i":["12.5","12.5:QS","Easy"],"12.5|12.5|6|c.ii":["12.5","12.5:QS","Medium"],"12.5|12.5|6|a.i":["12.5","12.5:QS","Hard"],"12.5|12.5|6|a.ii":["12.5","12.5:QS","Hard"],"12.5|12.5|6|d":["12.5","12.5:QS","Hard"],"13.1|13.1|1|j":["13.1","13.1:LM","Medium"],"13.1|13.1|1|e":["13.1","13.1:LM","Medium"],"13.1|13.1|1|g":["13.1","13.1:LM","Easy"],"13.1|13.1|2|-":["13.1","13.1:UC","Medium"],"13.1|13.1|3|-":["13.1","13.1:UC","Hard"],"13.1|13.1|9|b":["13.1","13.1:UC","Easy"],"13.1|13.1|9|a":["13.1","13.1:UC","Medium"],"13.1|13.1|4|-":["13.1","13.1:UC","Hard"],"13.1|13.1|5|d":["13.1","13.1:AV","Easy"],"13.1|13.1|5|e":["13.1","13.1:AV","Hard"],"13.1|13.1|6|a":["13.1","13.1:AV","Easy"],"13.1|13.1|6|b":["13.1","13.1:AV","Easy"],"13.1|13.1|5|f":["13.1","13.1:AV","Easy"],"13.1|13.1|6|c":["13.1","13.1:AV","Medium"],"13.1|13.1|8|a":["13.1","13.1:AV","Medium"],"13.1|13.1|8|b":["13.1","13.1:AV","Medium"],"13.1|13.1|8|c":["13.1","13.1:AV","Medium"],"13.1|13.1|7|b":["13.1","13.1:AV","Hard"],"13.1|13.1|7|a":["13.1","13.1:AV","Hard"],"13.1|13.1|7|c":["13.1","13.1:AV","Hard"],"13.1|13.1|10|b":["13.1","13.1:UC","Medium"],"13.1|13.1|10|c":["13.1","13.1:UC","Medium"],"13.1|13.1|10|a":["13.1","13.1:UC","Hard"],"try:13.1:PF:1":["13.1","13.1:LM","Easy"],"13.1|13.1|11|b":["13.1","13.1:LM","Medium"],"13.1|13.1|11|a":["13.1","13.1:LM","Hard"],"13.2|13.2|1|a.iii":["13.2","13.2:CZ","Easy"],"13.2|13.2|1|a.ii":["13.2","13.2:CZ","Medium"],"13.2|13.2|1|a.i":["13.2","13.2:CZ","Medium"],"13.2|13.2|1|b":["13.2","13.2:CZ","Easy"],"13.2|13.2|2|-":["13.2","13.2:TM","Easy"],"13.2|13.2|5|a":["13.2","13.2:TM","Hard"],"13.2|13.2|3|-":["13.2","13.2:TM","Easy"],"13.2|13.2|4|-":["13.2","13.2:TM","Medium"],"13.2|13.2|5|b":["13.2","13.2:TM","Hard"],"try:13.2:ER:1":["13.2","13.2:TM","Easy"],"13.2|13.2|5|d.ii":["13.2","13.2:TM","Medium"],"13.2|13.2|5|d.i":["13.2","13.2:TM","Hard"],"13.2|13.2|5|c":["13.2","13.2:TM","Hard"],"13.3|13.4|1|d":["13.3","13.3:BW","Easy"],"13.3|13.4|1|a":["13.3","13.3:BW","Easy"],"13.3|13.4|1|e":["13.3","13.3:BW","Easy"],"13.3|13.4|1|c":["13.3","13.3:BW","Easy"],"13.3|13.4|1|f":["13.3","13.3:BW","Easy"],"13.3|13.4|1|b":["13.3","13.3:BW","Medium"],"13.3|13.4|3|a":["13.3","13.3:BW","Hard"],"13.3|13.4|5|a":["13.3","13.3:BW","Hard"],"13.3|13.4|2|a":["13.3","13.3:BD","Easy"],"13.3|13.4|2|c":["13.3","13.3:BD","Easy"],"13.3|13.4|2|d":["13.3","13.3:BD","Easy"],"13.3|13.4|2|b":["13.3","13.3:BD","Easy"],"13.3|13.4|2|e":["13.3","13.3:BD","Medium"],"13.3|13.4|2|f":["13.3","13.3:BD","Medium"],"13.3|13.4|3|g":["13.3","13.3:BD","Medium"],"13.3|13.4|3|e":["13.3","13.3:BD","Medium"],"13.3|13.4|3|f":["13.3","13.3:BD","Medium"],"13.3|13.4|3|h":["13.3","13.3:BD","Hard"],"13.3|13.4|5|b":["13.3","13.3:BD","Hard"],"13.3|13.4|3|d":["13.3","13.3:BW","Easy"],"13.3|13.4|3|b":["13.3","13.3:BW","Easy"],"13.3|13.4|3|c":["13.3","13.3:BW","Medium"],"13.3|13.4|4|-":["13.3","13.3:BW","Hard"],"13.3|13.4|6|-":["13.3","13.3:BW","Hard"],"13.3|13.4|3|i":["13.3","13.3:BD","Easy"],"13.3|13.4|3|j":["13.3","13.3:BD","Medium"],"13.3|13.5|3|a":["13.3","13.3:BD","Hard"],"13.3|13.5|4|b":["13.3","13.3:UP","Hard"],"13.3|13.5|4|a":["13.3","13.3:UP","Hard"],"13.3|13.5|12|a":["13.3","13.3:UP","Medium"],"13.3|13.5|1|g":["13.3","13.3:DI","Hard"],"13.4|13.6|1|c":["13.4","13.4:RC","Easy"],"13.4|13.6|1|a":["13.4","13.4:RC","Easy"],"13.4|13.6|1|b":["13.4","13.4:RC","Medium"],"13.4|13.6|1|d":["13.4","13.4:RC","Medium"],"13.4|13.6|4|b":["13.4","13.4:RC","Medium"],"13.4|13.6|4|a":["13.4","13.4:RC","Hard"],"13.4|13.6|4|c":["13.4","13.4:RC","Hard"],"13.4|13.6|2|b":["13.4","13.4:RC","Easy"],"13.4|13.6|2|a":["13.4","13.4:RC","Hard"],"13.4|13.6|2|c":["13.4","13.4:RC","Easy"],"13.4|13.6|2|e.ii":["13.4","13.4:RC","Easy"],"13.4|13.6|2|e.iii":["13.4","13.4:RC","Easy"],"13.4|13.6|3|a":["13.4","13.4:RC","Medium"],"13.4|13.6|3|b":["13.4","13.4:RC","Medium"],"13.4|13.6|3|c":["13.4","13.4:RC","Medium"],"13.4|13.6|3|d":["13.4","13.4:RC","Hard"],"13.4|13.6|2|d":["13.4","13.4:RC","Hard"],"13.4|13.6|2|e.iv":["13.4","13.4:RC","Hard"],"13.4|13.6|2|e.i":["13.4","13.4:RC","Hard"],"13.5|13.7|3|-":["13.5","13.5:FX","Easy"],"13.5|13.7|5|-":["13.5","13.5:FX","Hard"],"13.5|13.7|4|-":["13.5","13.5:FX","Easy"],"13.5|13.7|6|-":["13.5","13.5:FX","Hard"]};
  const CH10_13_SEC_SPLIT = {"10.1":["10.1","10.2"],"10.2":["10.3","10.4","10.5"],"11.1":["11.1"],"11.2":["11.2"],"11.3":["11.2","11.4"],"11.4":["11.3"],"12.1":["12.1"],"12.2":["12.2"],"12.3":["12.3"],"12.4":["12.4"],"12.5":["12.5"],"13.1":["13.1"],"13.2":["13.2"],"13.3":["13.3"],"13.4":["13.4"],"13.5":["13.5"]};
  const CH10_13_CFG = {
    flag: 'ch10_13',
    isCode: (c) => /^1[0-3]\.[1-9]:/.test(String(c || '')),
    isSec: (s) => /^1[0-3]\.[1-9]$/.test(String(s || '')),
    defaultSec: '10.1',
    oldToNew: CH10_13_OLD_TO_NEW,
    idMap: CH10_13_ID_TO_NEW,
    dropped: new Set(["try:10.1:CD:1","try:11.2:TA:1","try:11.2:TS:1","try:11.3:TS:1","try:11.3:AS:1","try:11.3:TA:1","try:11.4:CP:1","try:11.4:ID:1","try:11.4:SP:1","try:11.4:PR:1","try:12.2:SS:1","try:13.1:OR:1","try:13.1:LI:1"]),
    secFallback: {"10.1":"10.1","10.2":"10.3","11.1":"11.1","11.2":"11.2","11.3":"11.2","11.4":"11.3","12.1":"12.1","12.2":"12.2","12.3":"12.3","12.4":"12.4","12.5":"12.5","13.1":"13.1","13.2":"13.2","13.3":"13.3","13.4":"13.4","13.5":"13.5"},
    splitTargets: {"10.1:MC":[["10.1","10.1:PL"],["10.1","10.1:MI"]],"10.1:RE":[["10.1","10.1:PL"],["10.1","10.1:MI"],["10.1","10.1:RE"]],"10.1:HV":[["10.1","10.1:HV"],["10.1","10.1:RE"]],"10.1:GR":[["10.1","10.1:GG"],["10.1","10.1:MI"]],"10.2:TR":[["10.4","10.4:TR"],["10.5","10.5:QF"]],"10.2:PS":[["10.4","10.4:PS"],["10.5","10.5:QF"]],"10.2:DS":[["10.4","10.4:DS"],["10.5","10.5:QF"]],"11.3:KK":[["11.4","11.4:KK"],["11.4","11.4:VO"]],"12.1:CS":[["12.1","12.1:CS"],["12.1","12.1:MT"]]},
    secSplit: CH10_13_SEC_SPLIT,
    retiredSplitLevel: new Set(['10.1:MC']),
    resetUiCodes: new Set(["10.1:GR","10.1:CX","10.3:XA","11.1:CV","12.4:GR","10.1:MC","10.1:GI","10.1:GP","10.1:TP","10.1:PA","10.1:LM","10.1:LG","10.1:CD","10.1:ME","10.1:PE","10.1:PB","10.2:XB","10.2:DP","10.2:SQ","10.2:XA","10.2:SC","10.2:EV","10.2:X3","10.2:XH","10.2:TR","10.2:PS","10.2:DS","10.2:CF","10.2:FE","11.1:IH","11.1:TT","11.1:EQ","11.1:CO","11.2:TA","11.2:TS","11.3:TA","11.3:TS","11.3:AS","11.3:SL","11.2:XT","11.3:NT","11.4:CP","11.4:ID","11.4:SP","11.4:PR","11.3:AR","11.3:VO","11.3:KK","12.2:RL","12.5:RL","12.5:SL","13.1:PF","13.1:OR","13.1:MS","13.1:LI","13.1:AU","13.1:VU","13.2:CL","13.2:TZ","13.2:DU","13.2:AD","13.2:ER","13.2:WG","13.3:WN","13.3:NU","13.3:DP","13.3:SF","13.4:PO","13.4:SC","13.4:IC","13.5:MR","13.5:DR","11.2:SL","11.2:NT","13.1:LM"]),
  };
  function migrateCh10_13(obj) { return applyBatchMigration(obj, CH10_13_CFG); }

  function migrateScheduleList(list) {
    if (!Array.isArray(list)) return false;
    const tmp = { sec: '14.2', code: '14.2:SL', schedule: list, plan: [], hw: [], log: [], prevHw: [], flags: {} };
    let dirty = false;
    try {
      const mList = list.filter(Boolean);
      const pseudo = {
        schedule: mList,
        plan: [],
        log: [],
        hw: [],
        prevHw: [],
        flags: {},
        migr: {},
      };
      // Migrate cw.code, hw.code, plan[].code, and secs using existing batch migrators
      runAllBatchMigrators(pseudo);
      dirty = true;
    } catch (e) { /* ignore */ }
    return dirty;
  }
  function runAllBatchMigrators(obj) {
    if (!obj || typeof obj !== 'object') return;
    obj.migr = obj.migr || {};
    if (!obj.migr.ch14_16) { migrateCh14_16(obj); obj.migr.ch14_16 = 1; }
    if (!obj.migr.ch21_24) { migrateCh21_24(obj); obj.migr.ch21_24 = 1; }
    if (!obj.migr.ch17_20) { migrateCh17_20(obj); obj.migr.ch17_20 = 1; }
    if (!obj.migr.ch01_04) { migrateCh01_04(obj); obj.migr.ch01_04 = 1; }
    if (!obj.migr.ch05_09) { migrateCh05_09(obj); obj.migr.ch05_09 = 1; }
    if (!obj.migr.ch10_13) { migrateCh10_13(obj); obj.migr.ch10_13 = 1; }
  }

  // Tất cả 4 gói tính năng luôn bật sẵn trong bản demo v5+
  const fx = () => true;

  // ---------- trạng thái ----------
  const firstSec = () => SECS.find((s) => s.sec === '14.4' && s.types.length) || SECS.find((s) => s.types.length);
  function fresh() {
    const s = firstSec();
    return {
      sec: s.sec, code: s.types[0].code, pane: 'practise', srcFilter: 'all', fmSel: {}, fmVar: {}, patFilter: {}, c15Step: {}, level: {}, lp: {}, ls: {}, wi: {}, we: {}, learn: {},
      log: [], sess: 0, sessionLive: false, sessionPaused: false, sessionStartedAt: 0, sessionEndedAt: 0, pausedMs: 0, pausedAt: 0, appActiveSec: 0, activeScheduleId: '', sessions: [], studentId: 'stu_phuc', seed: Math.floor(Math.random() * 1e9), dis: {}, cur: null, sw: 56,
      studentName: 'Phúc', stage: 'plan', total: 90, planRows: true, layoutMode: 4, uiScale: 100, pa3Mini: false, pa4Mini: false, pa4OpenSec: {}, prevHw: seedPrev(), skOpen: {},
      present: false, auto: false, adapt: false, adaptLv: {}, adaptAt: {},
      plan: [], planOrderVer: 4, migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 }, upNext: [], hw: [], recent: [], fav: [], cal: {}, calMeta: {}, flags: {},
      manualDone: {}, detourFrom: null,
      sessionComment: '', shareCommentPh: true,
      fast: false, sync: false, shareSol: false, followSync: true, panel: null, pad: false, padBg: 'grid', padLayer: 'q', sbLayout: 'side', sbSplit: 40,
    };
  }
  let S = fresh(), hadSaved = false, DEFERRED_ARCHIVE = false;
  try {
    const v = localStorage.getItem(KEY);
    if (v && ROLE === 'gv') {
      const o = JSON.parse(v);
      if (o && o.log && (secMeta(o.sec) || /^([1-9]|1[0-9]|2[0-4])\.[1-9]$/.test(String(o.sec || '')))) {
        hadSaved = true;
        if ((o.planOrderVer || 0) < 3) migrateCh15V45(o);
        o.migr = o.migr || {};
        runAllBatchMigrators(o);
        S = Object.assign(fresh(), o);
        S.calMeta = S.calMeta || {};
        S.fmSel = S.fmSel || {};
        S.fmVar = S.fmVar || {};
        S.patFilter = S.patFilter || {};
        S.flags = S.flags || {};
        S.manualDone = S.manualDone || {};
        S.upNext = Array.isArray(S.upNext) ? S.upNext : [];
        S.pa4OpenSec = S.pa4OpenSec || {};
        S.sessionLive = !!S.sessionLive;
        S.sessionPaused = !!(S.sessionLive && o.sessionPaused);
        S.sessionStartedAt = +S.sessionStartedAt || 0;
        S.sessionEndedAt = +S.sessionEndedAt || 0;
        S.pausedMs = +S.pausedMs || 0;
        S.pausedAt = +S.pausedAt || 0;
        S.appActiveSec = +S.appActiveSec || 0;
        S.activeScheduleId = S.activeScheduleId || '';
        S.studentId = S.studentId || 'stu_phuc';
        S.sessions = Array.isArray(S.sessions) ? S.sessions : [];
        if (S.sessionLive && S.sessionStartedAt) {
          const dStart = new Date(S.sessionStartedAt), dNow = new Date();
          if (dStart.getFullYear() !== dNow.getFullYear() || dStart.getMonth() !== dNow.getMonth() || dStart.getDate() !== dNow.getDate()) {
            if (Array.isArray(S.log) && S.log.length) DEFERRED_ARCHIVE = true;
            S.sessionLive = false;
            S.sessionPaused = false;
          }
        }
        S.planOrderVer = 4;
      }
    }
  } catch (e) { /* bộ nhớ bị chặn */ }
  S.layoutMode = [1, 2, 3, 4].includes(+S.layoutMode) ? +S.layoutMode : 4;
  S.uiScale = [100, 115, 130].includes(+S.uiScale) ? +S.uiScale : 100;
  { const ql = +QSP.get('layout'); if ([1, 2, 3, 4].includes(ql)) S.layoutMode = ql; }
  if (S.layoutMode === 4 && (!hadSaved || +QSP.get('layout') === 4) && S.stage === 'plan') S.stage = 'run';
  if (QSP.get('stage') === 'plan') S.stage = 'plan';
  const ROSTER_KEY = 'm3_v5plus_roster_v1';
  const qView = QSP.get('view');
  let GV = {
    view: QSP.get('stu') ? 'student' : (['overview', 'students', 'calendar', 'all_hw'].includes(qView) ? qView : 'overview'),
    tab: 'today', addStuForm: false, stuMenuOpen: false, rosterSearch: '', rosterFilter: 'all', editPrevHw: false,
    briefOpen: true, briefIdx: 0, planDetailCode: null, planPickCode: null, planPickLv: 'all', planPickSrc: 'all', pickFilter: 'all', prevHwTab: 'latest',
    srcTab: 'suggest', srcDetailCode: null, srcExpandAll: false,
    pickerOpen: false, pickSec: '14.2', skFilter: 'all', skSearch: '', skSel: null, etOpen: false,
    chSel: '14', chFilter: 'all', chMapOpen: true, skMode: 'compact', secMore: {}, schPrefillNote: '',
    schFilter: 'all', schOpen: null, schForm: false, schEditId: null,
    calWeekOff: 0, calStu: 'all', calSel: null, calForm: false, calEditKey: null, hwStuFilter: 'all',
    prepSlotId: null, editStuId: null, delStuConfirm: null, etEditOpen: false,
  };
  const STU_LIVE_MEM = {};
  const gvStudentId = () => (ROSTER_CACHE && ROSTER_CACHE.activeId) || (S && S.studentId) || 'stu_phuc';
  const currentSessionId = () => (ROLE === 'gv' ? (S.sessionLive && S.sessionStartedAt ? `${gvStudentId()}_${S.sessionStartedAt}` : '') : (HS.sessionId || ''));
  const makeAttemptId = () => 'att_' + (S.sessionStartedAt || Date.now()) + '_' + (S.log.length + 1) + '_' + Math.random().toString(36).slice(2, 6);
  const mkHwEntry = (id, sec, code, level) => ({ id, sec, code, level: level || 'Medium', assignmentItemId: 'hwi_' + (S.sessionStartedAt || Date.now()) + '_' + String(id) + '_' + Math.random().toString(36).slice(2, 6) });
  let ROSTER_CACHE = null;

  const isFlagged = (code) => !!(S.flags && S.flags[code] && !S.flags[code].checked);
  const pendingFlags = () => Object.values(S.flags || {}).filter((f) => f && !f.checked).sort((a, b) => (b.at || 0) - (a.at || 0));
  const checkedFlags = () => Object.values(S.flags || {}).filter((f) => f && f.checked).sort((a, b) => (b.checkedAt || 0) - (a.checkedAt || 0));
  function toggleFlag(code, sec, lv) {
    S.flags = S.flags || {};
    if (isFlagged(code)) { delete S.flags[code]; return; }
    S.flags[code] = {
      code,
      sec: sec || (TYPE[code] || {}).sec || S.sec,
      level: lv || S.level[code] || 'Easy',
      note: (S.flags[code] && S.flags[code].note) || '',
      at: Date.now(),
      checked: false,
      checkedAt: 0,
    };
  }

  let cur = null, showSum = false, SUM = { view: 'pills', filter: 'all', sel: null, selBank: null, retry: null, learnOpen: false, bankMode: 'pa1', bankOn: false, bankCell: {}, bankMore: {}, bankPick: null }, lastAct = Date.now(), lastInp = null, lastRetryInp = null, loadErr = '';
  let PREVIEW_POS = {}, PAT_POS = {}, C15_POS = {}, C15_STAT = {}, C15_READY_BANNER = {}, CH15_SIDE_OPEN = false, PREP_LOG = [], WE_BANK = {}, WE_SOL = {}, WE_STEP = {}, WE_SRC = 'all', WE_MORE = {}, WE_SEEN = {}, WE_VIEW = 'balls', Q_HIST = [], Q_HIST_POS = -1;
  let EX = null, PAL = { open: false, q: '', i: 0 }, PA4 = { q: '', ch: '14', tab: 'chapters', filter: 'all', detailCode: null, noteOpen: false, pinQ: null }, SIDE = { open: S.layoutMode !== 3 && S.layoutMode !== 4 && QSP.get('open') === 'side', filter: 'all' }, PLAN_OPEN = QSP.get('open') === 'plan', QB = { open: S.layoutMode !== 4 && (QSP.get('open') === 'board' || QSP.get('open') === 'left'), q: '', ch: '14', mode: 'insert', dock: QSP.get('open') === 'left' ? 'left' : 'bottom' }, HELP = false, TOOLS_OPEN = false, SRC_OPEN = false, CAL_OPEN = false, BANK_LV = {}, EDIT_STU = false, MATH_KB_OPEN = false;
  const scaleCls = (v) => (+v === 115 ? ' scale-115' : +v === 130 ? ' scale-130' : '');
  let HSINFO = { seen: 0, typing: 0 }, padStrokes = {}, toast = '', hwLoading = false, planCh15Loading = false, padRO = null;
  const planCh15Tried = new Set();
  const isCh15Code = (code) => /^([1-9]|1[0-9]|2[0-4])\./.test(String(code || ''));

  const save = () => {
    if (ROLE !== 'gv') return;
    S.studentId = gvStudentId();
    S.cur = cur && !EX ? {
      id: cur.q.id, code: S.code, level: lvOf(cur.q), lap: cur.lap, attempts: cur.attempts, hints: cur.hints,
      hs: cur.hs, sol: cur.sol, solPeek: !!cur.solPeek, badWork: !!cur.badWork, okTypo: !!cur.okTypo, dur: cur.dur, ok: cur.ok, done: cur.done, vals: cur.vals,
      fb: cur.fb, pick: cur.pick, wrong: cur.wrong,
    } : null;
    safeSetItem(KEY, JSON.stringify(S));
    if (ROSTER_CACHE && ROSTER_CACHE.activeId) syncActiveToRoster();
  };

  // ---------- nạp dữ liệu từng mục ----------
  const waiting = {};
  function ensurePack(sec, cb) {
    const P = window.M3P && window.M3P[sec];
    if (P) { cb(P); return; }
    if (waiting[sec]) { waiting[sec].push(cb); return; }
    waiting[sec] = [cb];
    const el = document.createElement('script');
    el.src = 'packs/s' + sec + '.js?v=' + ASSET_VER;
    el.onload = () => { const L = waiting[sec] || []; delete waiting[sec]; L.forEach((f) => f(window.M3P[sec])); };
    el.onerror = () => { delete waiting[sec]; loadErr = 'Không tải được dữ liệu mục ' + sec + '.'; render(); };
    document.head.appendChild(el);
  }
  const ensureP = (sec) => new Promise((res) => ensurePack(sec, res));
  const curP = () => (window.M3P && window.M3P[S.sec]) || null;
  const curT = () => { const P = curP(); return P ? (P.types.find((t) => t.code === S.code) || P.types[0] || null) : null; };
  const findT = (sec, code) => { const P = window.M3P && window.M3P[sec]; return P ? P.types.find((t) => t.code === code) : null; };

  function ensureHwPacks() {
    const missing = [...new Set(S.hw.map((h) => h.sec))].filter((sec) => sec && !(window.M3P && window.M3P[sec]));
    if (!missing.length) return Promise.resolve();
    hwLoading = true;
    return Promise.all(missing.map(ensureP)).finally(() => {
      hwLoading = false;
      render();
    });
  }
  function ensurePlanCh15Packs(extraSec) {
    const secs = (S.plan || []).map((p) => p && p.sec).concat(extraSec ? [extraSec] : []);
    const missing = [...new Set(secs)].filter((sec) => /^([1-9]|1[0-9]|2[0-4])\./.test(sec || '') && !(window.M3P && window.M3P[sec]) && !planCh15Tried.has(sec));
    if (!missing.length || planCh15Loading) return Promise.resolve();
    missing.forEach((sec) => planCh15Tried.add(sec));
    planCh15Loading = true;
    return Promise.all(missing.map(ensureP)).finally(() => {
      planCh15Loading = false;
      render();
    });
  }

  // ---------- kho câu + hiệu chỉnh độ khó ----------
  const hasPrompt = (q) => !!(q && (strip(q.p || '') || /<(img|svg)\b/i.test(q.p || '') || (q.eq && q.eq.length) || q.fig));
  function allQs(T) {
    if (!T._all) {
      const seen = new Set(), out = [];
      LV.forEach((l) => (T.pool[l] || []).forEach((q) => { if (hasPrompt(q) && !seen.has(q.id)) { seen.add(q.id); out.push(q); } }));
      T._all = out;
    }
    return T._all;
  }
  function lvOf(q) { const sh = S.cal[q.id] || 0; if (!sh) return q.lv; return LV[Math.max(0, Math.min(2, LV.indexOf(q.lv) + sh))]; }
  const poolOf = (T, lv) => (T ? allQs(T).filter((q) => lvOf(q) === lv) : []);
  const effSrcOf = (T) => {
    const sf = S.srcFilter || 'all';
    if (sf === 'all' || !T) return 'all';
    return allQs(T).some((q) => (q.src || 'gen') === sf) ? sf : 'all';
  };
  function patternsOf(T) {
    if (!T) return [];
    if (T.pats && T.pats.length) return T.pats;
    if (T.tabs && T.tabs.length >= 2 && T.tabs.length <= 4) {
      const qs = allQs(T);
      const list = T.tabs.filter((tb) => qs.some((q) => q.tab === tb.id)).map((tb) => ({ id: tb.id, l: tb.l, cls: '' }));
      if (list.length >= 2) return list;
    }
    return [];
  }
  const qMatchesPat = (T, q, pid) => (!pid || pid === 'all' ? true : (T && T.pats ? (q.pat === pid || q.pat === 'all3') : q.tab === pid));
  const patOfQ = (T, q) => {
    if (!q) return 'all';
    if (T && T.pats) return (q.pat && q.pat !== 'all3') ? q.pat : ((T.pats[0] && T.pats[0].id) || 'sin');
    return q.tab || 'all';
  };
  const effPatOf = (T) => {
    const pf = (S.patFilter && S.patFilter[T && T.code]) || 'all';
    if (pf === 'all' || !T || !patternsOf(T).some((p) => p.id === pf)) return 'all';
    const sf = effSrcOf(T);
    return allQs(T).some((q) => (sf === 'all' || (q.src || 'gen') === sf) && qMatchesPat(T, q, pf)) ? pf : 'all';
  };
  const filteredPoolOf = (T, lv) => {
    const P = poolOf(T, lv), sf = effSrcOf(T), ep = effPatOf(T);
    return P.filter((q) => (sf === 'all' || (q.src || 'gen') === sf) && qMatchesPat(T, q, ep));
  };
  const levelsOf = (T) => LV.filter((l) => poolOf(T, l).length);
  const curLevel = (T) => {
    const L = levelsOf(T), v = S.level[T.code];
    const sf = effSrcOf(T), ep = effPatOf(T);
    if (sf !== 'all' || ep !== 'all') {
      if (L.includes(v) && filteredPoolOf(T, v).length) return v;
      const hit = L.find((l) => filteredPoolOf(T, l).length);
      if (hit) return hit;
    }
    return L.includes(v) ? v : (L[0] || null);
  };

  const resOf = (e) => ((e.skipped || e.unreached) ? 'skip' : (e.sol || (e.exam && !e.ok)) ? 'sol' : e.ok ? (e.attempts === 1 && !e.hints ? 'first' : 'retry') : 'open');
  const RES_T = { first: '✓ đúng lần 1', retry: '✓ đúng sau khi thử/Hint', sol: '✗ xem lời giải', open: '… chưa xong', skip: '⤼ bỏ qua' };
  const resTextOf = (e) => (e && e.unreached ? '⏱ hết giờ (chưa tới)' : e && e.exam && !e.ok && !e.skipped ? '✗ sai (bài thi)' : RES_T[resOf(e)]);
  const isGood = (e) => e.ok && !e.sol && e.attempts <= 2 && !e.skipped;
  const done = (code, lv) => S.log.filter((e) => e.code === code && e.level === lv && !e.exam && (e.ok || e.sol)).length;
  const seenLv = (code, lv) => new Set(S.log.filter((e) => e.code === code && e.level === lv && !e.exam).map((e) => e.id)).size;
  const skippedLv = (code, lv) => S.log.filter((e) => e.code === code && e.level === lv && !e.exam && e.skipped).length;
  const doneAll = (code) => S.log.filter((e) => e.code === code && (e.ok || e.sol)).length;
  const fmtT = (s) => { s = Math.round(s || 0); if (s < 60) return s + ' giây'; const m = Math.floor(s / 60), r = s % 60; return r ? `${m} phút ${r} giây` : `${m} phút`; };
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const fmtClk = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(sc)}` : `${pad(m)}:${pad(sc)}`;
  };
  const fmtClockTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  function startOfficialSession(preserveIfLive, explicitSlotId) {
    if (preserveIfLive && S.sessionLive) {
      S.stage = 'run';
      if (explicitSlotId && !S.activeScheduleId) S.activeScheduleId = explicitSlotId;
      return;
    }
    const stamp = Date.now();
    S.stage = 'run';
    S.sessionLive = true;
    S.sessionPaused = false;
    S.sessionStartedAt = stamp;
    S.sessionEndedAt = 0;
    S.pausedMs = 0;
    S.pausedAt = 0;
    S.appActiveSec = 0;
    const stu = activeStudent();
    const list = stu ? studentScheduleOf(stu) : [];
    const todayISO = isoLocal(new Date());
    const bound = (explicitSlotId && list.find((x) => x.id === explicitSlotId))
      || list.find((x) => !x.done && x.dateISO === todayISO)
      || null;
    S.activeScheduleId = bound ? bound.id : ('sch_live_' + stamp);
    S.sess = 0;
    S.sessionComment = '';
    S.log = [];
    S.learn = {};
    S.manualDone = {};
    PREP_LOG = [];
    PREVIEW_POS = {};
    Q_HIST = [];
    Q_HIST_POS = -1;
    lastAct = Date.now();
    S.sync = true;
    toast = '● Đã bắt đầu ghi nhận buổi học chính thức';
  }
  function archiveSessionToSchedule() {
    if (ROLE !== 'gv') return;
    const stu = activeStudent();
    if (!stu) return;
    const clsLogs = (S.log || []).filter((e) => e && !e.skipped && !e.unreached);
    const hwItemsSrc = S.hw || [];
    const learnKeys = Object.keys(S.learn || {});
    const hadSession = !!(S.sessionStartedAt || S.activeScheduleId);
    if (!clsLogs.length && !hwItemsSrc.length && !hadSession) return;
    const todayISO = isoLocal(new Date());
    const stamp = S.sessionStartedAt || Date.now();
    const list = studentScheduleOf(stu);
    let slot = (S.activeScheduleId && list.find((x) => x.id === S.activeScheduleId))
      || list.find((x) => !x.done && x.dateISO === todayISO)
      || null;

    const prevItemByKey = new Map();
    const prevItemByQid = new Map();
    if (slot && Array.isArray(slot.hwItems)) {
      slot.hwItems.forEach((hw) => {
        (hw.qs || []).forEach((q) => {
          if (q.assignmentItemId) prevItemByKey.set(q.assignmentItemId, q);
          if (q.qid) prevItemByQid.set(q.qid, q);
        });
      });
    }
    let hsDraftMap = {};
    try {
      const rDraft = localStorage.getItem(HS_HW_KEY + '_' + stu.id) || (stu.id === 'stu_phuc' ? localStorage.getItem(HS_HW_KEY) : '');
      if (rDraft) hsDraftMap = JSON.parse(rDraft) || {};
    } catch (e) { /* bỏ qua */ }

    const byCw = {};
    clsLogs.forEach((e) => {
      if (!e.code) return;
      (byCw[e.code] = byCw[e.code] || []).push(e);
    });
    const classwork = Object.entries(byCw).map(([code, arr]) => {
      const sec = arr[0].sec || (TYPE[code] || {}).sec || S.sec;
      const okN = arr.filter((e) => e.ok && !e.sol).length;
      const secSum = arr.reduce((a, e) => a + (e.dur || 0), 0);
      return {
        id: 'cw_' + code + '_' + stamp,
        code,
        sec,
        qCount: arr.length,
        ok: okN,
        wrong: Math.max(0, arr.length - okN),
        mins: Math.max(1, Math.round(secSum / 60)),
        qs: arr.map((e, i) => ({
          n: i + 1,
          lv: e.level || 'Medium',
          ok: !!(e.ok && !e.sol),
          s: e.dur || 0,
          note: !(e.ok && !e.sol) ? (e.diag || (e.sol ? 'Xem lời giải' : (e.hints ? `Dùng ${e.hints} gợi ý` : 'Làm sai'))) : (e.typoNote || ''),
          qid: e.id || '',
          attemptId: e.attemptId || '',
          selfGraded: !!e.selfGraded,
          oral: !!e.oral,
          stepId: e.stepId || '',
          stepLbl: e.stepLbl || '',
        })),
      };
    });
    const byHw = {};
    hwItemsSrc.forEach((h) => {
      if (!h || !h.code) return;
      (byHw[h.code] = byHw[h.code] || []).push(h);
    });
    const hwItems = Object.entries(byHw).map(([code, arr]) => {
      const sec = arr[0].sec || (TYPE[code] || {}).sec || S.sec;
      const qs = arr.map((h, i) => {
        const oldQ = (h.assignmentItemId && prevItemByKey.get(h.assignmentItemId)) || (h.id && prevItemByQid.get(h.id)) || null;
        const dr = h.id && hsDraftMap[h.id];
        let st = oldQ ? (oldQ.st || 'todo') : 'todo';
        let note = oldQ ? (oldQ.note || '') : 'Chưa làm';
        let s = oldQ ? (+oldQ.s || 0) : 0;
        let selfGraded = !!(oldQ && oldQ.selfGraded);
        if (st === 'todo' && dr && (dr.ok || (dr.fb && dr.fb.k === 'bad'))) {
          st = dr.ok ? 'ok' : 'bad';
          note = dr.ok ? '' : 'HS làm chưa đúng';
        }
        if (st !== 'todo' && note === 'Chưa làm') note = st === 'ok' ? '' : 'HS làm chưa đúng';
        return {
          n: i + 1,
          lv: h.level || 'Medium',
          st,
          s,
          note,
          qid: h.id || '',
          assignmentItemId: h.assignmentItemId || (oldQ && oldQ.assignmentItemId) || '',
          selfGraded,
        };
      });
      const okN = qs.filter((q) => q.st === 'ok').length;
      const totSec = qs.reduce((acc, q) => acc + (q.s || 0), 0);
      const status = qs.length && qs.every((x) => x.st === 'ok') ? 'ok' : qs.some((x) => x.st === 'bad') ? 'bad' : 'todo';
      const note = status === 'ok' ? '' : status === 'bad' ? `${okN}/${qs.length} đúng` : 'Chưa làm';
      return {
        id: 'hw_' + code + '_' + stamp,
        assignmentId: 'asgn_' + stamp + '_' + code,
        label: 'BTVN · ' + code,
        code,
        sec,
        title: (TYPE[code] || {}).t || code,
        status,
        mins: totSec ? Math.max(1, Math.round(totSec / 60)) : 0,
        note,
        qs,
      };
    });
    const secs = [...new Set([...classwork.map((c) => c.sec), ...hwItems.map((h) => h.sec), ...learnKeys.map((c) => (TYPE[c] || {}).sec), ...(S.plan || []).map((p) => p.sec)].filter(Boolean))];
    const zeroNote = !classwork.length ? 'Đã dạy · không có câu chấm trên app' : '';
    const sessComment = S.shareCommentPh !== false ? (S.sessionComment || '').trim() : '';
    if (slot) {
      slot.done = true;
      slot.sessionStamp = stamp;
      if (S.sess > 0) slot.dur = Math.max(1, Math.round(S.sess / 60)) + ' phút';
      if (classwork.length) {
        if (Array.isArray(slot.classwork) && slot.classwork.length && slot.sessionStamp && slot.sessionStamp !== stamp) {
          const seenCw = new Set(slot.classwork.map((c) => c && c.id));
          slot.classwork = slot.classwork.concat(classwork.filter((c) => c && !seenCw.has(c.id)));
        } else {
          slot.classwork = classwork;
        }
      }
      if (learnKeys.length) slot.learnCodes = learnKeys;
      if (zeroNote && !slot.classwork) slot.zeroQNote = zeroNote;
      if (hwItems.length || (S.activeScheduleId && slot.hwItems && !hwItems.length)) slot.hwItems = hwItems;
      slot.teacherComment = sessComment;
      S.activeScheduleId = slot.id;
    } else if (classwork.length || hwItems.length || hadSession || sessComment) {
      const startLbl = S.sessionStartedAt ? fmtClockTime(S.sessionStartedAt) : fmtClockTime(Date.now());
      const endLbl = fmtClockTime(Date.now());
      const id = (S.activeScheduleId && S.activeScheduleId.startsWith('sch_live_')) ? S.activeScheduleId : ('sch_live_' + stamp);
      list.push({
        id,
        sessionStamp: stamp,
        dateISO: todayISO,
        time: startLbl === endLbl ? startLbl : `${startLbl}–${endLbl}`,
        dur: Math.max(1, Math.round((S.sess || 60) / 60)) + ' phút',
        secs: secs.length ? secs : [S.sec],
        note: zeroNote || 'Buổi học chính thức',
        done: true,
        kind: 'class',
        learnCodes: learnKeys,
        zeroQNote: zeroNote,
        teacherComment: sessComment,
        classwork,
        hwItems,
      });
      S.activeScheduleId = id;
    }
    saveStudentScheduleOf(stu, list);
  }
  function endOfficialSession() {
    if (!S.sessionLive) return;
    if (S.sessionPaused && S.pausedAt) {
      S.pausedMs = (S.pausedMs || 0) + Math.max(0, Date.now() - S.pausedAt);
      S.pausedAt = 0;
    }
    S.sessionLive = false;
    S.sessionPaused = false;
    S.sessionEndedAt = Date.now();
    S.sessions = Array.isArray(S.sessions) ? S.sessions : [];
    if (S.sessionStartedAt) {
      const rec = {
        id: 'ses_' + S.sessionStartedAt,
        startedAt: S.sessionStartedAt,
        endedAt: S.sessionEndedAt,
        durSec: S.sess || 0,
        studentName: S.studentName || 'Học sinh',
        total: S.log.length,
        first: S.log.filter((e) => resOf(e) === 'first').length,
        secs: [...new Set(S.log.map((e) => e.sec))],
      };
      const exIdx = S.sessions.findIndex((x) => x && x.startedAt === S.sessionStartedAt);
      if (exIdx >= 0) S.sessions[exIdx] = rec;
      else S.sessions.push(rec);
      if (S.sessions.length > 30) S.sessions = S.sessions.slice(-30);
    }
    archiveSessionToSchedule();
  }

  function mastery(code) {
    const E = S.log.filter((e) => e.code === code && !e.exam), T = TYPE[code];
    const started = E.length > 0;
    const lvDone = LV.filter((l) => E.filter((e) => e.level === l && isGood(e)).length >= 2).length;
    return {
      started, lvDone,
      cls: !started ? 'm0' : lvDone === 0 ? 'm1' : lvDone === 1 ? 'm2' : lvDone === 2 ? 'm3' : 'm4',
      label: !started ? 'chưa làm' : lvDone === 0 ? 'đang làm' : lvDone + ' mức vững', T,
    };
  }
  const statsOf = (id) => {
    const E = S.log.filter((e) => e.id === id && !e.skipped && !e.exam);
    return { n: E.length, first: E.filter((e) => resOf(e) === 'first').length, hint: E.reduce((a, e) => a + e.hints, 0) / Math.max(1, E.length) };
  };

  // ---------- chọn câu ----------
  function rnd(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function order(code, lv, lap, n) {
    const idx = Array.from({ length: n }, (_, i) => i);
    if (lap === 0) return idx;
    let h = 0; for (const ch of code + lv) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const r = rnd(S.seed + h + lap * 7919);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }
  const mkCur = (q, lap, why) => ({ q, lap: lap || 1, attempts: 0, hints: 0, hs: [], sol: false, dur: 0, done: false, ok: false, vals: [], fields: [], fb: null, pick: null, wrong: [], why: why || '', diag: '' });
  function adaptLevel(T) {
    const lvs = levelsOf(T); let lv = S.adaptLv[T.code]; if (!lvs.includes(lv)) lv = lvs[0];
    const L = S.log.filter((e) => e.code === T.code && !e.skipped && !e.exam), since = L.length - (S.adaptAt[T.code] || 0);
    let why = L.length ? 'giữ mức vì chưa đủ dữ liệu' : 'bắt đầu từ mức dễ nhất';
    if (since >= 2) {
      const W = L.slice(-3), sc = W.map((e) => (e.ok && !e.sol ? (e.attempts <= 1 && !e.hints ? 1 : 0.5) : 0)), avg = sc.reduce((a, b) => a + b, 0) / sc.length, i = lvs.indexOf(lv);
      if (avg >= 0.8 && i < lvs.length - 1) { lv = lvs[i + 1]; S.adaptAt[T.code] = L.length; why = `lên ${lv}: ${W.length} câu gần nhất đúng ${Math.round(avg * 100)}%`; }
      else if (avg <= 0.25 && i > 0) { lv = lvs[i - 1]; S.adaptAt[T.code] = L.length; why = `xuống ${lv}: ${W.length} câu gần nhất chỉ đúng ${Math.round(avg * 100)}%`; }
      else why = `giữ ${lv}: ${W.length} câu gần nhất đúng ${Math.round(avg * 100)}%`;
    }
    S.adaptLv[T.code] = lv; return { lv, why };
  }
  function startQ() {
    MATH_KB_OPEN = false;
    const T = curT(); cur = null; if (!T || S.stage !== 'run') return;
    let lv = curLevel(T), why = '';
    if (fx('adapt') && S.adapt) { const a = adaptLevel(T); lv = a.lv; why = a.why; S.level[T.code] = lv; }
    if (!lv) return;
    const sf = effSrcOf(T), ep = effPatOf(T);
    let P = filteredPoolOf(T, lv);
    if (!P.length) P = poolOf(T, lv);
    const n = P.length;
    if (!n) return;
    if (S.sessionLive && sf === 'all' && ep === 'all') {
      const pQids = planQidsOf(T.code);
      if (pQids.length) {
        const allT = allQs(T), byId = new Map(allT.map((x) => [x.id, x]));
        const doneIds = new Set(S.log.filter((e) => e.code === T.code && (!S.sessionStartedAt || (e.at || 0) >= S.sessionStartedAt)).map((e) => e.id));
        const nextPid = pQids.find((id) => byId.has(id) && !doneIds.has(id));
        const pq = nextPid ? byId.get(nextPid) : null;
        if (pq) {
          S.level[T.code] = lvOf(pq) || lv;
          if (S.padLayer === 'ans') S.padLayer = 'q';
          cur = mkCur(pq, 1, '📌 Câu giáo viên đã chuẩn bị');
          pushNewToHist();
          syncOut();
          return;
        }
      }
    }
    if (isCh15BeadFlow(T)) {
      const steps = ch15StepsOf(T);
      if (steps.length) {
        const si = ch15IdxOf(T, steps);
        const picked = pickCh15StepQ(T, steps[si], { advance: false });
        if (picked) { loadCh15Q(T, si, picked); return; }
      }
    }
    const key = T.code + '|' + lv + (sf === 'all' ? '' : '|' + sf) + (ep === 'all' ? '' : '|p:' + ep);
    const qMap = ep === 'all' ? null : new Map(allQs(T).map((q) => [q.id, q]));
    const cnt = S.sessionLive
      ? S.log.filter((e) => e.code === T.code && e.level === lv && !e.exam && (sf === 'all' || (e.src || 'gen') === sf) && (!qMap || qMatchesPat(T, qMap.get(e.id) || {}, ep))).length
      : (PREVIEW_POS[key] || 0);
    const lap = Math.floor(cnt / n);
    if (S.padLayer === 'ans') S.padLayer = 'q';
    cur = mkCur(P[order(T.code, lv, lap, n)[cnt % n]], lap + 1, why);
    pushNewToHist();
    syncOut();
  }
  const isCh15Type = (T) => !!(T && /^([1-9]|1[0-9]|2[0-4])\./.test(String((TYPE[T.code] && TYPE[T.code].sec) || T.code || '')));
  const isCh15BeadFlow = (T) => isCh15Type(T) && !EX;
  function ch15StepsOf(T) {
    if (!T) return [];
    const qs = allQs(T);
    const pats = patternsOf(T);
    if (pats.length >= 2) {
      const list = pats
        .filter((p) => qs.some((q) => qMatchesPat(T, q, p.id)))
        .map((p) => ({ kind: 'pat', id: p.id, label: p.l, cls: p.cls || '' }));
      if (list.length) return list;
    }
    if (T.tabs && T.tabs.length >= 2) {
      const list = T.tabs
        .filter((tb) => qs.some((q) => q.tab === tb.id))
        .map((tb) => ({ kind: 'tab', id: tb.id, label: tb.l, cls: '' }));
      if (list.length >= 2) return list;
    }
    return LV.filter((l) => poolOf(T, l).length).map((l) => ({ kind: 'lv', id: l, label: l === 'Medium' ? 'Med' : l, cls: l }));
  }
  function ch15IdxOf(T, steps) {
    S.c15Step = S.c15Step || {};
    const list = steps || ch15StepsOf(T);
    if (!list.length) return 0;
    const raw = Number(S.c15Step[T.code] || 0);
    return Math.max(0, Math.min(list.length - 1, Number.isFinite(raw) ? raw : 0));
  }
  const CH15_BALL_TAGS = {
    "15.1:LB|lbl": "H-O-A",
    "15.1:LB|swap": "Swap θ/φ",
    "15.1:RF|sin": "SOH",
    "15.1:RF|cos": "CAH",
    "15.1:RF|tan": "TOA",
    "15.1:SM|sin": "SOH",
    "15.1:SM|cos": "CAH",
    "15.1:SM|tan": "TOA",
    "15.1:SV|sin": "SOH",
    "15.1:SV|cos": "CAH",
    "15.1:SV|tan": "TOA",
    "15.1:AT|sin": "SOH",
    "15.1:AT|cos": "CAH",
    "15.1:AT|tan": "TOA",
    "15.2:EX|val": "0°–90°",
    "15.2:EX|expr_add": "Add",
    "15.2:EX|expr_sub": "Sub/Surd",
    "15.2:SV|mul": "Multiply",
    "15.2:SV|div": "Chia",
    "15.2:SV|multi": "2-step",
    "15.3:EL|elev": "Elevation",
    "15.3:EL|depr": "Depress",
    "15.3:EL|angle": "Find θ",
    "15.3:PD|perp": "Shortest",
    "15.3:PD|shared": "Shared h",
    "15.3:PD|fan": "Sub sides",
    "15.3:PD|add": "Add sides",
    "15.3:IS|leg": "Find side",
    "15.3:IS|ang": "Find angle",
    "15.3:IS|chord": "Chord",
    "15.3:RP|apo": "Apothem",
    "15.3:RP|area": "Area",
    "15.3:AR|area": "Trapezium",
    "15.3:AR|vol": "Prism",
    "15.4:SC|real": "Context",
    "15.4:SC|draw": "Drawing",
    "15.4:SC|map1n": "1 : n",
    "15.4:SC|areasf": "1 : n²",
    "15.4:CB|rules": "Rules",
    "15.4:CB|quad": "Turn dir",
    "15.4:RB|back": "±180°",
    "15.4:RB|interior": "Interior",
    "15.4:BR|tan_bear": "tan→Bear",
    "15.4:BR|comp": "N-S / E-W",
    "15.4:BR|south": "> 090°",
    "15.4:BR|back": "Dist",
    "15.5:SY|sin": "sin",
    "15.5:SY|ct": "cos/tan",
    "15.5:SY|sym360": "0°–360°",
    "15.5:BE|sin": "sin=k",
    "15.5:BE|cos": "cos=k",
    "15.5:BE|tan": "tan=k",
    "15.5:LE|lin": "One side",
    "15.5:LE|both": "Both sides",
    "15.5:QE|sq": "Quadratic",
    "15.5:QE|prod": "Factor=0",
    "15.6:SC|sine_s": "Sin·Side",
    "15.6:SC|sine_a": "Sin·Angle",
    "15.6:SC|cos_s": "Cos·Side",
    "15.6:SC|cos_a": "Cos·Angle",
    "15.6:AF|area_std": "½ab sinC",
    "15.6:AF|area_exact": "Exact √",
    "15.6:AF|area_rev": "Reverse",
    "15.6:BN|turn": "Turn ∠",
    "15.6:BN|dist": "Side",
    "15.6:BN|bearing": "Bearing",
    "15.7:FL|pyth": "Pythag",
    "15.7:FL|trig": "Face trig",
    "15.7:SD|box": "Diagonal",
    "15.7:SD|pyr": "Pyramid",
    "15.7:SD|back": "Reverse",
    "15.7:LP|cub": "Cuboid",
    "15.7:LP|prism": "Prism",
    "15.7:LP|pyr": "Pyramid",
    "15.7:AF|rt": "Right face",
    "15.7:AF|cos": "Cos 3D",
    "14.1:GR|grid": "Grid hit",
    "14.1:GR|between": "Off-grid",
    "14.1:GR|why_est": "Error",
    "14.1:SX|sub_check": "Test (x,y)",
    "14.1:SX|direct_sub": "Direct sub",
    "14.1:SX|rearrange_sub": "Rearrange",
    "14.1:SM|opp_add": "Add elim",
    "14.1:SM|same_sub": "Sub elim",
    "14.1:S1|elim_y": "Elim y",
    "14.1:S1|elim_x": "Elim x",
    "14.1:S2|lcm_same": "LCM sub",
    "14.1:S2|lcm_opp": "LCM add",
    "14.1:FR|frac_both": "2 fracs",
    "14.1:FR|frac_one": "1 frac",
    "14.1:WP|words": "Worded",
    "14.1:WP|diagram": "Diagram",
    "14.2:NL|strict": "Strict",
    "14.2:NL|incl": "Inclusive",
    "14.2:NL|two": "2 bounds",
    "14.2:IL|pos": "Pos bounds",
    "14.2:IL|neg": "Negatives",
    "14.2:SL|pos": "Pos coeff",
    "14.2:SL|neg": "Neg coeff",
    "14.2:SL|addsub": "Transpose",
    "14.2:SL|bracket": "Brackets",
    "14.2:BS|left": "x on LHS",
    "14.2:BS|right": "x on RHS",
    "14.2:FR|one": "1 fraction",
    "14.2:FR|several": "Multi frac",
    "14.2:DB|pos": "Pos coeff",
    "14.2:DB|neg": "Neg coeff",
    "14.2:WI|one_step": "1-step",
    "14.2:WI|two_step": "2-step",
    "14.3:RU|line_type": "Line style",
    "14.3:RU|region_pt": "Test point",
    "14.3:VH|single": "1 border",
    "14.3:VH|strip": "Strip",
    "14.3:SL|ymx": "y=mx+c",
    "14.3:SL|axby": "ax+by≤c",
    "14.3:SL|side": "Test point",
    "14.3:SR|axis_mix": "Axis+slope",
    "14.3:SR|multi_diag": "Multi-line",
    "14.3:FI|book_basic": "1–2 BPT",
    "14.3:FI|region_sys": "Region R",
    "14.3:IP|count_pts": "Count pts",
    "14.3:IP|find_pt": "Find pts",
    "14.4:FN|pos": "Pos (+)",
    "14.4:FN|neg": "With (−)",
    "14.4:FA|mix_sign": "Opp signs",
    "14.4:FA|all_neg": "All neg",
    "14.4:FC|num": "Num factor",
    "14.4:FC|x": "x factor",
    "14.4:SF|factor_solve": "Factorise",
    "14.4:SF|rearrange_solve": "Transpose",
    "14.4:FT|two_pos": "Same sign",
    "14.4:FT|two_mix": "Mixed sign",
    "14.4:FH|bracket": "Sub brack",
    "14.4:FH|power": "Sub t=x²",
    "14.5:CM|even_b": "Even b",
    "14.5:CM|odd_b": "Odd b",
    "14.5:CN|pos_a": "a > 0",
    "14.5:CN|neg_frac": "Neg/Frac a",
    "14.5:CQ|solve": "Monic a=1",
    "14.5:CQ|solve_nm": "a ≠ 1",
    "14.5:CQ|brackets": "Brackets",
    "14.5:CQ|fraction": "Fractions",
    "14.5:CT|min": "Minimum",
    "14.5:CT|max": "Maximum",
    "14.6:QF|monic": "a = 1",
    "14.6:QF|nonmonic": "a > 1",
    "14.6:QN|flip": "Flip sign",
    "14.6:QN|keep": "Keep a<0",
    "14.6:QR|brackets": "Brackets",
    "14.6:QR|fraction": "Clear den",
    "14.6:QX|geom_area": "Geometry",
    "14.6:QX|word_ctx": "Context",
    "14.6:HB|bracket": "Sub brack",
    "14.6:HB|power": "Quad sub",
    "14.6:HR|sqrt_sub": "Sub √x",
    "14.6:HR|frac_pow": "Frac pow",
    "14.7:MS|single": "Monomial",
    "14.7:MS|power": "Powers",
    "14.7:FS|dsq": "Diff sq",
    "14.7:FS|quad": "Quadratic",
    "14.7:MD|mul": "Mul frac",
    "14.7:MD|div": "Chia PS",
    "14.7:AN|add": "Add frac",
    "14.7:AN|sub": "Sub frac",
    "14.7:AL|one": "1 var den",
    "14.7:AL|two": "Diff vars",
    "14.7:AB|add": "Add brack",
    "14.7:AB|sub": "Sub brack",
    "14.7:BR|poly_rad": "Root term",
    "14.7:BR|cubic_rad": "High root",
    "16.1:RD|read_pt": "Read pt",
    "16.1:RD|read_cmp": "Outliers",
    "16.1:DS|plot_add": "Add pts",
    "16.1:DS|plot_tbl": "From table",
    "16.1:CO|dir": "Direction",
    "16.1:CO|str": "Strength",
    "16.1:CR|pos_rel": "Positive",
    "16.1:CR|neg_none": "Neg / None",
    "16.1:LB|pick": "Pick line",
    "16.1:LB|draw": "Draw line",
    "16.1:ES|xy": "Find y(x)",
    "16.1:ES|yx": "Find x(y)",
    "16.1:RE|interp": "Interp",
    "16.1:RE|extrap": "Extrap",
    "16.1:MP|find_mean": "Mean pt",
    "16.1:MP|draw_mean": "Via (x̄,ȳ)",
    "17.1:HW|pay": "Rate × hr",
    "17.1:HW|shift": "Theo ca",
    "17.1:HR|rate": "Div hours",
    "17.1:HR|hours": "Sum hours",
    "17.1:PW|unit": "Theo SP",
    "17.1:PW|team": "Team split",
    "17.1:CM|flat": "Base+comm",
    "17.1:CM|band": "2-tier",
    "17.1:OT|rate": "OT rate",
    "17.1:OT|sheet": "Timesheet",
    "17.2:ND|net": "Net pay",
    "17.2:ND|annual": "Annual tax",
    "17.2:PG|pct_keep": "% Net",
    "17.2:PG|pct_ded": "% Deduct",
    "17.2:TX|flat": "Flat tax",
    "17.2:TX|band": "Band tax",
    "17.2:TX|year": "Rebate",
    "17.2:BU|inc": "Income",
    "17.2:BU|save": "Savings",
    "17.2:AV|mean": "Mean",
    "17.2:AV|median": "Median",
    "17.2:AV|range": "Range",
    "17.3:SP|profit": "Profit",
    "17.3:SP|loss": "Loss",
    "17.3:DS|two": "2-step",
    "17.3:DS|mult": "Coeff k",
    "17.3:PC|profit": "% Profit",
    "17.3:PC|loss": "% Loss",
    "17.3:PC|cost": "Cost price",
    "17.3:PD|pct_int": "Round %",
    "17.3:PD|pct_dec": "Decimals",
    "17.3:VT|incl": "Price+VAT",
    "17.3:VT|rep": "Compound",
    "17.3:VT|pct": "Total %",
    "17.4:SI|yrs": "Years",
    "17.4:SI|mon": "Months",
    "17.4:SA|yrs": "Amt (yr)",
    "17.4:SA|mon": "Amt (mo)",
    "17.4:SR|rate": "Find r%",
    "17.4:SR|time": "Find n",
    "17.4:HP|cost": "Total paid",
    "17.4:HP|inst": "Installmt",
    "17.4:HP|rate": "Calc %",
    "17.5:CI|ann": "Annual",
    "17.5:CI|sub": "Sub-year",
    "17.5:GD|gro": "Growth",
    "17.5:GD|dec": "Decay",
    "17.5:NP|gro_n": "Growth n",
    "17.5:NP|dec_n": "Decay n",
    "17.5:EG|val": "Read y(t)",
    "17.5:EG|time": "Find t(y)",
    "17.5:EG|half": "Half-life",
    "18.1:QS|tbl": "y=ax² tbl",
    "18.1:QS|feat": "Axes",
    "18.1:QG|tbl": "Make tbl",
    "18.1:QG|context": "Context",
    "18.1:TP|vertex_read": "Monic/BP",
    "18.1:TP|vertex_nonm": "a ≠ ±1",
    "18.1:EQ|roots_sk": "Giao Ox",
    "18.1:EQ|vert_sk": "Vertex",
    "18.2:RC|tbl": "a/x tbl",
    "18.2:RC|asy": "Asymptote",
    "18.2:CU|tbl": "Cubic tbl",
    "18.2:CU|shape": "Cubic shp",
    "18.2:IS|tbl": "a/x² tbl",
    "18.2:IS|feat": "Symmetry",
    "18.2:RT|tbl": "a√x tbl",
    "18.2:RT|fit": "Find a",
    "18.2:PR|lin_rec": "ax + b/x",
    "18.2:PR|poly_rec": "x² + 1/x",
    "18.2:EX|plot": "Plot aˣ",
    "18.2:EX|tbl": "aˣ table",
    "18.2:EX|use": "aˣ model",
    "18.3:RX|int_roots": "Int root",
    "18.3:RX|est_roots": "Estimate",
    "18.3:HL|hline": "Line y=k",
    "18.3:HL|rearr": "Transpose",
    "18.3:HL|num": "# Roots",
    "18.3:SL|find_line": "Find line",
    "18.3:SL|pp_solve": "0580 Exam",
    "18.3:GI|read": "Read int",
    "18.3:GI|draw": "Draw line",
    "18.4:LQ|fac": "Sub/Factor",
    "18.4:LQ|form": "Formula",
    "18.4:RC|line_yx": "k/x = x",
    "18.4:RC|line_gen": "k/x = mx+c",
    "18.5:GR|pos_tan": "Pos tan",
    "18.5:GR|neg_tan": "Neg tan",
    "18.5:DT|draw_pos": "x > 0",
    "18.5:DT|draw_neg": "x ≤ 0",
    "18.5:RO|rate_book": "Meaning",
    "18.5:RO|rate_calc": "Rate",
    "18.6:DL|const_only": "Const & ax",
    "18.6:DL|lin_expr": "ax + b",
    "18.6:DP|monic_pw": "Monic xⁿ",
    "18.6:DP|coeff_pw": "axⁿ",
    "18.6:DS|int": "Int power",
    "18.6:DS|frac": "Frac coeff",
    "18.6:DB|mono": "Expand",
    "18.6:DB|pair": "2 brackets",
    "18.7:GP|mono": "Monomial",
    "18.7:GP|poly": "Poly",
    "18.7:FP|one": "1 point",
    "18.7:FP|two": "2 points",
    "18.7:TE|eq": "Tangent",
    "18.7:TE|ax": "Intercept",
    "18.7:SP|quad": "Quadratic",
    "18.7:SP|cubic": "Cubic",
    "18.7:NT|quad_turn": "Quadratic",
    "18.7:NT|cubic_turn": "Cubic",
    "18.7:OP|val": "Turning",
    "18.7:OP|mod": "Model",
    "19.1:LS|lines_rg": "Polygons",
    "19.1:LS|draw_sym": "Draw axis",
    "19.1:LS|lines_ds": "Complete",
    "19.1:LS|lines_lt": "Letters",
    "19.1:RS|order_rg": "Polygons",
    "19.1:RS|diag_rot": "From fig",
    "19.1:RS|order_ds": "Complete",
    "19.1:RS|rot_lt": "Logos",
    "19.1:SH|shade_qt": "Fold line",
    "19.1:SH|shade_ds": "Shade sym",
    "19.2:PL|planes_pr": "Prism",
    "19.2:PL|cuboid_pr": "Cuboid",
    "19.2:PL|planes_py": "Pyramid",
    "19.2:PL|planes_rs": "Rev solid",
    "19.2:AX|order_py": "Pyramid",
    "19.2:AX|order_rs": "Rev solid",
    "19.2:AX|prism_all": "Prism",
    "19.2:AX|cuboid_ds": "Cuboid",
    "19.3:IR|base": "Base ∠",
    "19.3:IR|centre": "Centre ∠",
    "19.3:SC|third": "3rd angle",
    "19.3:SC|alg": "Angle eq",
    "19.3:TA|angle": "Tangent ∠",
    "19.3:TA|rt": "Δ OAT ⊥",
    "19.3:TA|chord": "Alt seg",
    "19.3:TL|tri_side": "Sides ΔOT",
    "19.3:TL|quad_area": "Area",
    "19.4:CH|chord": "Chord len",
    "19.4:CH|dist": "Dist O",
    "19.4:CH|rad": "Radius r",
    "19.4:ET|two": "2 tangents",
    "19.4:ET|iso": "Isosc tan",
    "19.4:ET|quad": "Quad",
    "19.5:CE|circ": "Inscribed",
    "19.5:CE|centre": "Centre ∠",
    "19.5:CE|reflex": "Reflex",
    "19.5:SS|equal": "Same arc",
    "19.5:SS|cross": "2 chords",
    "19.5:CQ|opp": "Opp ∠s",
    "19.5:CQ|ext": "Ext angle",
    "19.5:CQ|alg": "Solve eq",
    "19.5:AS|find": "Alt seg",
    "19.5:AS|tri": "Inscr Δ",
    "19.5:PX|trap": "Parallel",
    "19.5:PX|diam": "Diam //",
    "20.1:DC|small_int": "Small int",
    "20.1:DC|wide_cls": "Wide int",
    "20.1:EM|exact_tbl": "Round %",
    "20.1:EM|round_sf": "Rounded",
    "20.2:FD|fd": "Freq dens",
    "20.2:FD|area": "Bar area",
    "20.2:DH|pick": "Bar check",
    "20.2:DH|draw": "Draw bars",
    "20.2:RF|freq": "Read freq",
    "20.2:RF|modal": "Modal cls",
    "20.2:RP|pct": "Calc %",
    "20.2:RP|part": "Slice int",
    "20.2:RP|interpret": "Interpret",
    "20.3:CT|list_cf": "Cumul sum",
    "20.3:CT|table_ctx": "Make tbl",
    "20.3:CP|pts": "Upper bnd",
    "20.3:CP|start": "Start pt",
    "20.3:CC|plot_pts": "Plot pts",
    "20.3:CC|draw_est": "Draw/Read",
    "20.3:MQ|med": "Median",
    "20.3:MQ|iqr": "IQR",
    "20.3:PC|lower_pct": "Pct ≤50%",
    "20.3:PC|upper_pct": "BPV cao",
    "20.3:RC|num": "Count int",
    "20.3:RC|pct": "% above",
    "21.1:WR|two": "2-part",
    "21.1:WR|dec": "Decimals",
    "21.1:WR|three": "3-part",
    "21.1:WR|aspect": "Ratio",
    "21.1:UC|conv": "Diff unit",
    "21.1:UC|unit": "Conv unit",
    "21.1:MV|scale": "Scale",
    "21.1:MV|cross": "Cross mul",
    "21.1:MV|known": "Given 1pt",
    "21.1:SH|two": "Chia 2p",
    "21.1:SH|three": "Chia 3p",
    "21.1:TF|order_simp": "Order",
    "21.1:TF|equiv_rat": "Equiv",
    "21.1:AL|terms": "Cancel",
    "21.1:AL|shape": "Shape",
    "21.2:FS|red": "Thu 1:n",
    "21.2:FS|enl": "Enlarge n",
    "21.2:DR|red": "Map→Real",
    "21.2:DR|enl": "Enl→Real",
    "21.2:DR|ruler": "Measure",
    "21.2:RD|map": "Real→Map",
    "21.2:RD|dw": "Scale draw",
    "21.2:AR|floor_plan": "Floorplan",
    "21.2:AR|rect_scale": "Area",
    "21.3:UR|per": "Unit rate",
    "21.3:UR|conv": "Hr → min",
    "21.3:RA|amount": "Amt = r·t",
    "21.3:RA|time": "Find time",
    "21.3:DP|den": "KLR D=M/V",
    "21.3:DP|pre": "Pressure",
    "21.3:DP|pop": "Pop dens",
    "21.3:DI|hours": "Hourly",
    "21.3:DI|min": "Min conv",
    "21.3:TI|hours": "Time (hr)",
    "21.3:TI|min": "Time (m)",
    "21.3:TI|clock": "Arrival",
    "21.3:SP|hm": "Hr & min",
    "21.3:SP|clock": "Clock",
    "21.3:SP|night": "Qua 00:00",
    "21.3:CU|ms": "km/h→m/s",
    "21.3:CU|kmh": "m/s→km/h",
    "21.3:CU|time": "Multi-conv",
    "21.4:DR|dist": "Read dist",
    "21.4:DR|time": "Read time",
    "21.4:DR|stop": "Rest stop",
    "21.4:DM|stage": "Per stage",
    "21.4:DM|story": "Match story",
    "21.4:DG|stage": "Speed",
    "21.4:DG|avg": "Avg speed",
    "21.4:DG|compare": "Cmp speed",
    "21.4:DD|corner": "Corner pt",
    "21.4:DD|choose": "Pick graph",
    "21.4:QW|method": "Method",
    "21.4:QW|ask": "Reverse",
    "21.5:SR|read": "Read v",
    "21.5:SR|describe": "Describe",
    "21.5:SA|accel": "Accel (+)",
    "21.5:SA|decel": "Decel (−)",
    "21.5:SA|units": "km/h unit",
    "21.5:SD|stage": "Stage area",
    "21.5:SD|avg": "Avg speed",
    "21.5:SD|miss": "Find v",
    "21.6:PR|ctx": "Context",
    "21.6:PR|tbl": "Table",
    "21.6:PR|inv": "Inverse",
    "21.6:DU|uni": "Unitary",
    "21.6:DU|rec": "Formula",
    "21.6:BB|pack_cmp": "Compare",
    "21.6:BB|unit_ctx": "Unit/Exam",
    "21.6:GP|eqn": "Graph eq",
    "21.6:GP|conv": "Read grph",
    "21.6:IP|wd": "Man-days",
    "21.6:IP|sp": "Speed·Time",
    "21.6:IP|ctx": "Context",
    "21.7:DK|lin": "y = kx",
    "21.7:DK|pow": "Pow & root",
    "21.7:DK|brk": "Brackets",
    "21.7:IK|eqn": "Write k/xⁿ",
    "21.7:IK|pow": "Find y",
    "21.7:IK|rev": "Find x",
    "21.7:EF|pow": "Index law",
    "21.7:EF|pct": "% change",
    "21.7:EF|chg": "Rate chg",
    "21.7:JV|lin_joint": "Linear",
    "21.7:JV|dec_joint": "Decimals",
    "22.1:WF|frm": "From fig",
    "22.1:WF|area": "CT DT",
    "22.1:WF|cover": "Materials",
    "22.1:SB|lin_sub": "Linear",
    "22.1:SB|pow_sub": "Pow/Frac",
    "22.1:SS|lin_sol": "Linear",
    "22.1:SS|geom_sol": "Geometry",
    "22.2:LS|inv": "1-step inv",
    "22.2:LS|rev": "Var RHS",
    "22.2:LS|two": "2-step inv",
    "22.2:LB|br": "Brackets",
    "22.2:LB|fr": "Div/Frac",
    "22.2:WP|tot": "Part sums",
    "22.2:WP|dif": "Age/Diff",
    "22.2:WP|gap": "More/Less",
    "22.2:SP|legs": "Round trip",
    "22.2:SP|catch": "Catch up",
    "22.3:QF|motion_t": "Motion",
    "22.3:QF|exact_sf": "Rounded",
    "22.3:QN|diff_prod": "Diff·Prod",
    "22.3:QN|sq_consec": "Consec",
    "22.3:QG|tri_area": "Triangle",
    "22.3:QG|rect_sim": "Rectangle",
    "22.4:LN|one_op": "1-op",
    "22.4:LN|two_step": "2-step",
    "22.4:BR|pos_br": "Subj (+)",
    "22.4:BR|neg_br": "Subj (−)",
    "22.4:DN|simple_den": "Den x",
    "22.4:DN|coeff_den": "Den kx",
    "22.4:SQ|sq": "Subj x²",
    "22.4:SQ|rt": "Subj √x",
    "22.4:TW|coll": "Both sides",
    "22.4:TW|frac": "Fractions",
    "22.5:EV|int_sub": "Integers",
    "22.5:EV|neg_frac": "Neg/Frac",
    "22.5:EA|mono_arg": "f(ax)",
    "22.5:EA|shift_arg": "f(x + c)",
    "22.5:SE|val": "f(x)=k",
    "22.5:SE|fg": "f(x)=g(x)",
    "22.5:DR|root_simple": "√(x−a)",
    "22.5:DR|root_scaled": "√(kx±a)",
    "22.6:CN|lin_comp": "Linear",
    "22.6:CN|nonlin_comp": "Pow/Frac",
    "22.6:CF|lin": "2 linear",
    "22.6:CF|quad": "Quadratic",
    "22.6:IV|lin": "2-step lin",
    "22.6:IV|root": "With √",
    "22.6:CK|pair_check": "Test pair",
    "22.6:CK|id_check": "Identity",
    "22.6:IU|val_inv": "f⁻¹(k)",
    "22.6:IU|comp_inv": "Composite",
    "23.1:TR|image": "Image",
    "23.1:TR|vector": "Vector",
    "23.1:TR|draw": "Draw img",
    "23.1:RF|image": "Reflect",
    "23.1:RF|line": "Axis line",
    "23.1:RF|draw": "Draw refl",
    "23.1:RO|origin": "Around O",
    "23.1:RO|describe": "Describe",
    "23.1:RO|centre": "Centre",
    "23.1:RO|draw": "Draw img",
    "23.1:EP|scale": "Find k",
    "23.1:EP|centre": "Centre",
    "23.1:EP|image": "Image",
    "23.1:EP|draw": "Draw",
    "23.1:SL|find_side": "Find side",
    "23.1:SL|ctx_scale": "Context",
    "23.2:RD|line": "Diag line",
    "23.2:RD|image": "Qua y=±x",
    "23.2:RD|draw": "Draw diag",
    "23.2:EN|image": "Neg k <0",
    "23.2:EN|draw": "Draw k<0",
    "23.2:CM|identify": "Identify",
    "23.2:CM|draw": "Draw",
    "23.2:CM|two": "Combined",
    "23.2:SA|direct_k2": "Area k²A",
    "23.2:SA|find_area_ctx": "Mixed",
    "23.3:RD|grid": "From grid",
    "23.3:RD|pts": "2 points",
    "23.3:DR|pick": "Draw vec",
    "23.3:DR|end": "End pt",
    "23.3:DR|start": "Start pt",
    "23.3:SM|mult": "Scale k",
    "23.3:SM|of": "Multiple",
    "23.3:CB|add": "Add/Sub",
    "23.3:CB|comb": "ma + nb",
    "23.3:CB|path": "Path",
    "23.3:MG|col": "Col len",
    "23.3:MG|comb": "Sum len",
    "23.3:MG|k": "Find k",
    "23.3:EQ|vec_pos": "Pos coord",
    "23.3:EQ|vec_neg": "Neg coord",
    "23.4:PV|col": "Coords",
    "23.4:PV|alg": "Midpoint",
    "23.4:VP|add": "Path",
    "23.4:VP|rev": "Reverse",
    "23.4:VP|mid": "Midpoint",
    "23.4:RT|frac": "Chia 1/k",
    "23.4:RT|ratio": "Ratio m:n",
    "23.4:RT|coord": "Find pts",
    "23.4:PF|par": "Song song",
    "23.4:PF|col": "Collinear",
    "23.4:PF|unk": "Find k",
    "23.4:PP|perp": "Perp vec",
    "23.4:PP|test": "Test prod",
    "24.1:TO|all": "Outcomes",
    "24.1:TO|cond": "Condition",
    "24.1:TO|one": "Prob",
    "24.1:TP|path": "Mul brnch",
    "24.1:TP|add": "Add brnch",
    "24.1:TP|atl": "At least 1",
    "24.1:TT|tot": "Row prob",
    "24.1:TT|cell": "Cell prob",
    "24.2:VR|read": "Read Venn",
    "24.2:VR|prob": "Venn prob",
    "24.2:VB|build": "Fill Venn",
    "24.2:VB|both": "Overlap",
    "24.2:V3|x": "Find x",
    "24.2:V3|read": "3-set Venn",
    "24.3:OS|cnt": "Count pick",
    "24.3:OS|pr": "Order prob",
    "24.3:TW|one": "1 branch",
    "24.3:TW|two": "Sum brnch",
    "24.3:TC|path": "No replc",
    "24.3:TC|add": "Add brnch",
    "24.4:CV|giv": "XS P|Q",
    "24.4:CV|tab": "Table",
    "24.4:CV|ven": "From Venn",
    "24.4:CT|given_sec": "Given 2nd",
    "24.4:CT|same_cond": "Same kind",
    "1.1:NT|nat_type": "Naturals",
    "1.1:NT|between_fd": "Between",
    "1.1:NT|odd_seq": "Odd/Even",
    "1.1:NT|odd_rule": "Pattern",
    "1.1:SP|11_SQ_t1": "Squares",
    "1.1:SP|11_SN_t1": "Special",
    "1.1:EQ|t1": "Equals =",
    "1.1:EQ|t2": "True/False",
    "1.1:IQ|11_IQ_t1": "Ineq sign",
    "1.1:IQ|11_IQ_t2": "Compare",
    "1.1:IQ|11_AP_t1": "Approx ≈",
    "1.2:MU|t1": "List",
    "1.2:MU|t2": "Range [a,b]",
    "1.2:MU|t3": "Divisible",
    "1.2:FA|t1": "Factors",
    "1.2:FA|t3": "Test fact",
    "1.2:FA|t4": "Special",
    "1.2:PR|id_prime": "Identify",
    "1.2:PR|cnt_comp": "Count/Cmp",
    "1.2:PR|sum_prime": "Sum 2 pr",
    "1.2:PF|tree_pf": "Factorise",
    "1.2:PF|index_pf": "Powers",
    "1.2:PF|apps_pf": "Count/Sq",
    "1.2:HC|12_HC_t1": "List",
    "1.2:HC|12_HC_t2": "Share eq",
    "1.2:HC|12_HC_t3": "Find pair",
    "1.2:HC|13_HC_t1": "HCF prime",
    "1.2:LC|12_LC_t1": "List",
    "1.2:LC|13_LC_t1": "LCM prime",
    "1.2:LC|13_LC_t2": "Meet sync",
    "1.2:LC|13_HL_t1": "HCF & LCM",
    "1.3:DC|14_RP_t1": "Sign ±",
    "1.3:DC|14_RP_t2": "Money/Time",
    "1.3:DC|14_IQ_t1": "Fill < >",
    "1.3:DC|14_OL_t1": "Order",
    "1.3:OP|14_AS_t1": "Add & Sub",
    "1.3:OP|14_MD_t1": "Mul & Div",
    "1.3:AP|temp_ap": "Temp",
    "1.3:AP|money_ap": "Money",
    "1.3:AP|tz_ap": "Timezone",
    "1.4:PW|sq_cu": "x² & x³",
    "1.4:PW|eval_cmp": "Eval/Cmp",
    "1.4:PW|def_op": "Symbol ★",
    "1.4:RT|sq_rt": "Sq root",
    "1.4:RT|cb_rt": "Cube root",
    "1.4:RT|rt_rules": "Rules",
    "1.4:LI|mul_div_i": "Mul & Div",
    "1.4:LI|pow_pow_i": "Pow of pow",
    "1.4:LI|zero_i": "Zero pow",
    "1.4:NI|eval_ni": "Eval a⁻ⁿ",
    "1.4:NI|frac_ni": "Neg base",
    "1.4:NI|laws_ni": "Combined",
    "1.4:FI|fmt_fi": "Convert",
    "1.4:FI|eval_unit": "Pow 1/n",
    "1.4:FI|neg_fi": "Neg frac",
    "1.5:OB|16_NB_t1": "BIDMAS ×÷",
    "1.5:OB|16_NB_t2": "Two prod",
    "1.5:OB|16_CK_t1": "Check ans",
    "1.5:BK|16_BR_t1": "1 brack",
    "1.5:BK|16_BR_t2": "Mult brk",
    "1.5:BK|16_TB_t1": "2 brackets",
    "1.5:BK|16_NE_t1": "Nested ()",
    "1.5:FR|16_FB_t1": "Num/Den",
    "1.5:FR|16_FB_t2": "Pow frac",
    "1.5:FR|16_RB_t1": "Root grp",
    "1.5:FR|16_PW_t1": "Pow & root",
    "1.5:PU|ins_br": "Brackets",
    "1.5:PU|miss_op": "Signs",
    "1.5:PU|tf_pu": "True/False",
    "1.6:RD|17_PV_t1": "Place val",
    "1.6:RD|17_DP_t1": "Dec places",
    "1.6:RD|17_DP_t3": "Mixed #",
    "1.6:SF|t1": "Large s.f.",
    "1.6:SF|t2": "Decimals",
    "1.6:ES|11_KY_t1": "Calc keys",
    "1.6:ES|17_ES_t1": "Est 1 s.f.",
    "1.6:ES|17_SE_t1": "Sense-chk",
    "1.6:ES|17_ES_cmp": "Conv & cmp",
    "2.1:NO|mul_abbr": "Abbr prod",
    "2.1:NO|div_mix": "Chia & mix",
    "2.1:EX|21_WD_main": "From words",
    "2.1:EX|21_CX_main": "Context",
    "2.1:EX|22_CX_main": "Mixed",
    "2.2:LB|22_SL_main": "Linear",
    "2.2:LB|22_SB_main": "Brackets",
    "2.2:SP|one_var": "1 var",
    "2.2:SP|multi_var": "Multi var",
    "2.2:SF|one_var_f": "1-var frac",
    "2.2:SF|multi_f": "Multi frac",
    "2.2:FM|22_SC_main": "Formula",
    "2.2:FM|22_PA_main": "Pattern",
    "2.3:CL|23_LT_main": "Like terms",
    "2.3:CL|23_CL_main": "Collect 1",
    "2.3:CM|23_CM_main": "Collect+",
    "2.3:CM|23_PE_main": "Alg perim",
    "2.3:MT|two_term": "2 terms",
    "2.3:MT|chain_pow": "3+ terms",
    "2.3:DF|23_DT_main": "Div terms",
    "2.3:DF|23_MF_main": "Mul frac",
    "2.4:EB|24_E1_main": "k × brack",
    "2.4:EB|24_ET_main": "x × brack",
    "2.4:EB|24_AR_main": "Rect area",
    "2.4:NB|24_NG_main": "Neg brack",
    "2.4:NB|24_SB_main": "Sub brack",
    "2.4:EC|24_EC_main": "Exp & simp",
    "2.4:EC|24_TB_main": "+2 brack",
    "2.5:BL|25_MU_main": "Mul pow",
    "2.5:BL|25_DV_main": "Div pow",
    "2.5:BL|25_PW_main": "Pow-of-pow",
    "2.5:NI|25_NI_main": "Neg pow",
    "2.5:NI|25_NI_law": "Neg laws",
    "2.5:ML|25_ML_main": "Combined",
    "2.5:ML|25_EB_main": "Pow brack",
    "2.5:XI|direct_idx": "aˣ = b",
    "2.5:XI|shift_neg": "Shift/Neg",
    "2.5:FI|25_XF_main": "Var in pow",
    "2.5:FI|25_XB_main": "Var base",
    "2.5:FI|25_FI_q1": "Frac laws",
    "3.1:AT|acute_rt": "Acute/90°",
    "3.1:AT|obt_ref": "Obt/Reflex",
    "3.1:AT|protract": "Protractor",
    "3.1:AL|31_AR_main": "Name ∠s",
    "3.1:AL|31_LS_main": "180°/360°",
    "3.1:AL|31_VO_main": "Vert opp",
    "3.2:TA|tri_sum": "Sum 180°",
    "3.2:TA|tri_iso": "Isosceles",
    "3.2:TA|tri_ext": "Ext angle",
    "3.2:PL|31_PL_main": "Parallel ∠",
    "3.2:PL|32_PL_main": "// shapes",
    "3.3:QP|33_QD_main": "Quad prop",
    "3.3:QP|33_QP_main": "Special",
    "3.3:QP|33_QS_main": "Sum 360°",
    "3.3:PS|reg_sum": "Angle sum",
    "3.3:PS|irreg_x": "Find x",
    "3.3:RP|find_angle": "Find angle",
    "3.3:RP|find_sides": "Find n",
    "3.4:CI|35_CL_main": "Chord & r",
    "3.4:CI|35_CA_main": "Arcs",
    "3.4:CI|35_CR_main": "Sector",
    "3.4:CT|36_LN_main": "Draw seg",
    "3.4:CT|36_TR_main": "Construct Δ",
    "3.4:CT|36_CF_main": "Compound",
    "4.1:CL|discrete_t": "Discrete",
    "4.1:CL|cont_qual": "Contin",
    "4.1:CM|survey_q": "Survey",
    "4.1:CM|exp_obs": "Exp/Sample",
    "4.2:TB|tally_tb": "Tally",
    "4.2:TB|freq_tb": "Frequency",
    "4.2:TB|group_tb": "Grouped",
    "4.2:SL|read_key": "Key/Read",
    "4.2:SL|back_stats": "Median",
    "4.2:TD|42_TW_main": "2-way tbl",
    "4.2:TD|42_DT_main": "Dist tbl",
    "4.3:PB|43_PG_main": "Pictogram",
    "4.3:PB|43_BC_main": "Bar chart",
    "4.3:PC|pie_angle": "Pie angle",
    "4.3:PC|pie_freq": "Pie count",
    "4.3:LG|read_pt": "Read pt",
    "4.3:LG|trend_cmp": "Trends",
    "5.1:EQ|mul_scale": "Scale up",
    "5.1:EQ|div_scale": "Scale down",
    "5.1:SF|one_step": "1-step",
    "5.1:SF|multi_step": "Large #",
    "5.2:FA|proper_fa": "Diff den",
    "5.2:FA|mixed_fa": "Mixed #",
    "5.2:MD|mult": "Mul frac",
    "5.2:MD|div": "Chia PS",
    "5.2:DD|single_dec": "Simple",
    "5.2:DD|prod_dec": "Dec prod",
    "5.2:OW|no_br_ow": "No brack",
    "5.2:OW|with_br_ow": "Brackets",
    "5.3:CV|sub100_cv": "≤ 100%",
    "5.3:CV|over_dec_cv": ">100% / TP",
    "5.3:PQ|pct_of": "p% of A",
    "5.3:PQ|dec_pct": "Dec/Units",
    "5.3:PC|pct_inc_chg": "% Inc",
    "5.3:PC|pct_dec_chg": "% Dec",
    "5.3:IN|inc_mult": "+p% mult",
    "5.3:IN|dec_mult": "−p% mult",
    "5.3:RP|rep_gro": "Comp gro",
    "5.3:RP|rep_dec_ctx": "Dec/Cmp%",
    "5.3:RV|unitary_rv": "Unitary %",
    "5.3:RV|after_chg_rv": "Original",
    "5.4:CV|large_sf": "Large #",
    "5.4:CV|small_sf": "Small #",
    "5.4:MD|mul_sf": "Mul A×B",
    "5.4:MD|div_sf": "Div/Adj",
    "5.4:AS|pos_exp_as": "Pos pow",
    "5.4:AS|neg_exp_as": "Neg pow",
    "5.4:CL|calc_pow": "Calc",
    "5.4:CL|word_sf": "Context",
    "6.1:LN|int_ans_ln": "Int root",
    "6.1:LN|frac_neg_ln": "Frac root",
    "6.1:BR|one_br": "1 brack",
    "6.1:BR|two_br": "2+ brack",
    "6.1:FR|single_fr": "1 denom",
    "6.1:FR|two_fr": "x den / 2",
    "6.1:EX|same_base": "Same base",
    "6.1:EX|conv_base": "Conv base",
    "6.2:CF|two_term_cf": "2 terms",
    "6.2:CF|three_neg_cf": "3 terms",
    "6.2:CB|var_frac_cb": "Var/Frac",
    "6.2:CB|br_factor_cb": "Com brack",
    "6.2:GR|pos_grp": "Pos coeff",
    "6.2:GR|neg_mix_grp": "Neg/Ident",
    "6.2:AP|geom_expr": "From fig",
    "6.2:AP|std_fmt_ap": "Std form",
    "6.3:LI|add_sub_li": "Add/Sub",
    "6.3:LI|mul_div_li": "Mul/Div",
    "6.3:BD|br_subj": "In brack",
    "6.3:BD|den_subj": "In denom",
    "6.3:SB|geom_sb": "Geometry",
    "6.3:SB|phys_sb": "Physics",
    "6.3:RP|pure_root": "√b = c",
    "6.3:RP|coeff_root": "a√b + c",
    "7.1:PG|perim": "Chu vi L",
    "7.1:PG|rect": "Rectangle",
    "7.1:PG|para": "Parallelo",
    "7.1:TT|tri": "DT Δ",
    "7.1:TT|trap": "DT thang",
    "7.1:CP|same_ap": "Same A/P",
    "7.1:CP|poly": "Comp shape",
    "7.1:CR|circle": "Full circ",
    "7.1:CR|arc_sec": "Arc/Sect",
    "7.1:CC|cutout": "Cutouts",
    "7.1:CC|semi": "Semicirc",
    "7.1:CC|annulus": "Annulus",
    "7.2:NT|faces": "Faces",
    "7.2:NT|net": "Expand",
    "7.2:CB|net_vol": "Volume",
    "7.2:CB|net_sa": "Surf area",
    "7.3:CB|cuboid": "Cuboid",
    "7.3:CB|pack": "Packing",
    "7.3:PR|prism": "Prism",
    "7.3:PR|cyl": "Cylinder",
    "7.3:PS|pyr_cone": "Pyr/Cone",
    "7.3:PS|sphere": "Sphere",
    "7.3:CS|open": "Open box",
    "7.3:CS|comp": "Composite",
    "7.3:CS|frustum": "Frustum",
    "8.1:IC|single_ev": "Single ev",
    "8.1:IC|union_ev": "Union/0",
    "8.1:EL|cards_dice": "Card/Dice",
    "8.1:EL|bag_spin": "Bag/Spin",
    "8.1:CP|rain_two": "1 − P(A)",
    "8.1:CP|table_sum": "Sum = 1",
    "8.1:RF|single": "Single",
    "8.1:RF|table": "Freq tbl",
    "8.1:EF|frac_exp": "Frac P",
    "8.1:EF|dec_exp": "Dec P",
    "8.2:SS|dice_coin": "2 dice",
    "8.2:SS|var_spin": "Con quay",
    "8.2:SP|prod": "Prod tbl",
    "8.2:SP|sum": "Sum tbl",
    "8.3:IP|frac": "Frac P",
    "8.3:IP|dec": "Dec P",
    "8.3:ME|same": "Same col",
    "8.3:ME|ex1": "Exact 1",
    "8.3:AT|book_ctx": "Dice",
    "8.3:AT|frac_comp": "1 − (1−p)ⁿ",
    "9.1:TT|step_diff": "Add/sub",
    "9.1:TT|term_gen": "Recurrence",
    "9.1:AR|dec_frac": "Dec/Frac",
    "9.1:AR|linear": "Linear",
    "9.1:QU|general": "Quadratic",
    "9.1:QU|simple": "an² + b",
    "9.1:CE|exp": "Exp aⁿ",
    "9.1:CE|cubic": "Cubic n³",
    "9.1:CM|frac_seq": "Frac seq",
    "9.1:CM|non_num": "Pattern",
    "9.2:RI|int_frac": "Int/Frac",
    "9.2:RI|root_pi_d": "Surd & π",
    "9.2:CD|real_int": "Interval",
    "9.2:CD|ext_set": "Extended",
    "9.2:RD|pure_rep": "Pure rec",
    "9.2:RD|mixed_rep": "Mixed rec",
    "9.3:SI|simp": "Simp k√b",
    "9.3:SI|combine": "Into √",
    "9.3:SI|order": "Cmp √",
    "9.3:AS|like": "Like √",
    "9.3:AS|simp_add": "Simp & +",
    "9.3:MD|mult": "Mul √",
    "9.3:MD|div": "Div √",
    "9.3:BR|double_br": "2 brackets",
    "9.3:BR|single_br": "1 brack",
    "9.3:RN|mono": "Den a√b",
    "9.3:RN|conj": "Conjugate",
    "9.3:GM|tri_sq": "Tri/Sq",
    "9.3:GM|circ_cut": "Circle √",
    "9.4:LD|num_set": "Num sets",
    "9.4:LD|word_set": "Word sets",
    "9.4:OP|inter_union": "∩ and ∪",
    "9.4:OP|comp": "Compl ′",
    "9.4:OP|subset": "Subset ⊂",
    "9.4:SN|set_builder": "Set-bldr",
    "9.4:SN|member": "Elem ∈/∉",
    "9.4:VN|read": "Read Venn",
    "9.4:VN|draw": "Fill Venn",
    "9.4:SC|shade": "Shade",
    "9.4:SC|count": "Count n()",
    "10.1:PL|ymxc_tbl": "y = mx + c",
    "10.1:PL|imp_tbl": "ax+by = c",
    "10.1:HV|read_line": "Read eq",
    "10.1:HV|draw_line": "Draw line",
    "10.1:GG|grid_grad": "Grid grad",
    "10.1:GG|real_slope": "Slope ctx",
    "10.1:MI|main": "Read m,c",
    "10.1:MI|eq_from_graph": "Write eq",
    "10.1:RE|pos_re": "1-st rear",
    "10.1:RE|div_re": "Div by b",
    "10.2:LF|grad_int": "Given m,c",
    "10.2:LF|grad_pt": "Given m,P",
    "10.2:TP|grad_2pt": "Find m",
    "10.2:TP|eq_2pt": "Find eq",
    "10.2:PA|find_par": "Par eq",
    "10.2:PA|cmp_par": "Par test",
    "10.2:LM|origin_seg": "Seg AB",
    "10.2:LM|tri_seg": "Triangle",
    "10.2:PE|find_perp": "PT ⊥",
    "10.2:PE|show_perp": "Proof",
    "10.3:XB|pos_xb": "Same sign",
    "10.3:XB|neg_xb": "With (−)",
    "10.3:SQ|monic_sq": "(x ± a)²",
    "10.3:SQ|coeff_sq": "(ax±by)²",
    "10.3:XA|expand": "Expand",
    "10.3:XA|collect": "Collect",
    "10.3:XA|evaluate": "Evaluate",
    "10.3:X3|poly2_3": "Quad×Lin",
    "10.3:X3|triple_br": "3 brack",
    "10.4:TR|pos_c_tr": "c > 0",
    "10.4:TR|neg_c_tr": "c < 0",
    "10.4:PS|monic_ps": "(x ± a)²",
    "10.4:PS|scale_ps": "Factor k",
    "10.4:DS|pure_ds": "x² − a²",
    "10.4:DS|coeff_ds": "Coeff k",
    "10.5:QF|pos_root": "c > 0",
    "10.5:QF|mix_root": "c < 0",
    "10.5:FE|cross_fe": "Cross mul",
    "10.5:FE|sum_fe": "Common den",
    "11.1:HY|tri_hy": "Hypotenuse",
    "11.1:HY|ladder_hy": "Context",
    "11.1:SH|tri_sh": "Short side",
    "11.1:SH|ctx_sh": "Context",
    "11.1:AP|iso_eq": "Isosc/Eq",
    "11.1:AP|two_step_ap": "Multi-step",
    "11.1:CV|converse": "Converse",
    "11.1:CV|distance": "2-pt dist",
    "11.2:TM|ang_tm": "Angles AA",
    "11.2:TM|side_tm": "Ratios",
    "11.2:SL|tri_sl": "Triangle",
    "11.2:SL|poly_sl": "Polygons",
    "11.2:NT|para_nt": "Nested //",
    "11.2:NT|app_nt": "Applied",
    "11.3:CG|corr_part": "Parts",
    "11.3:CG|set_cg": "Classify",
    "11.3:CF|split_cf": "Split",
    "11.3:CF|walk_cf": "Proof",
    "11.4:AR|find_area": "Area k²",
    "11.4:AR|rev_area": "Reverse",
    "11.4:VO|find_vol": "Vol k³",
    "11.4:VO|rev_vol": "Find x",
    "11.4:KK|scale_rules": "k, k², k³",
    "11.4:KK|nest_dolls": "Nested",
    "12.1:RL|calc_stat": "4 stats",
    "12.1:RL|ctx_stat": "Analyse",
    "12.1:MT|sum_mt": "New sum",
    "12.1:MT|comb_mt": "Combined",
    "12.1:CS|match_stats": "Match 3",
    "12.1:CS|skew_stats": "Skewness",
    "12.2:CD|marks_cd": "Marks",
    "12.2:CD|range_cd": "Spread",
    "12.2:SS|avg_cmp": "So TB",
    "12.2:SS|spread_cmp": "Best/Just",
    "12.3:FT|class_ft": "Marks tbl",
    "12.3:FT|survey_ft": "Survey",
    "12.3:SL|single_sl": "1-stem",
    "12.3:SL|back_sl": "Large set",
    "12.4:GR|mean": "Est mean",
    "12.4:GR|modal": "Modal",
    "12.5:QR|int_qr": "Integers",
    "12.5:QR|dec_qr": "Decimals",
    "12.5:QS|small_qs": "Small set",
    "12.5:QS|pair_qs": "Compare",
    "13.1:LM|one_conv": "1-step",
    "13.1:LM|multi_conv": "2-step",
    "13.1:UC|order_uc": "Order",
    "13.1:UC|div_uc": "Share",
    "13.1:AV|area_av": "Area unit",
    "13.1:AV|vol_av": "Vol unit",
    "13.2:CZ|to_24h": "12h → 24h",
    "13.2:CZ|diff_tz": "Time span",
    "13.2:TM|dur_tm": "Time span",
    "13.2:TM|sheet_tm": "Timesheet",
    "13.2:TT|bus_tt": "Timetable",
    "13.2:TT|tide_tt": "Tide tbl",
    "13.3:BW|unit_bw": "Nearest 1",
    "13.3:BW|mult_bw": "Mult 5/10",
    "13.3:BD|pos_bd": "Positive",
    "13.3:BD|neg_bd": "Neg/Race",
    "13.3:UP|rect_up": "Rect bnd",
    "13.3:UP|pow_up": "3D/Δ bnd",
    "13.3:DI|word_di": "Worded −",
    "13.3:DI|alg_di": "Expr −",
    "13.3:QU|div_qu": "Chia UB/LB",
    "13.3:QU|alg_qu": "Mixed",
    "13.4:RC|temp_rc": "°C ↔ °F",
    "13.4:RC|cook_rc": "Cook/Int",
    "13.4:DR|planet_dr": "Conv grph",
    "13.4:DR|ev_dr": "Feet ↔ m",
    "13.5:BL|grocery_bl": "Retail",
    "13.5:BL|bulk_bl": "Bulk",
    "13.5:FX|one_fx": "1-way FX",
    "13.5:FX|two_fx": "FX + fee",
  };
  function ch15BallTagOf(code, step, idx) {
    if (!step) return 'D' + (idx + 1);
    const k = String(code || '') + '|' + String(step.id || '');
    if (CH15_BALL_TAGS[k]) return CH15_BALL_TAGS[k];
    const s = strip(step.label || '').split(/[·:(]/)[0].trim();
    return (s && s.length <= 10) ? s : (s ? s.slice(0, 10) : ('D' + (idx + 1)));
  }
  function ch15StepInfoOfQ(T, code, qid, savedStepId, savedStepLbl) {
    const steps = T ? ch15StepsOf(T) : [];
    let si = -1;
    if (savedStepId && steps.length) si = steps.findIndex((s) => s.id === savedStepId);
    if (si < 0 && T && qid && steps.length) {
      const qObj = allQs(T).find((x) => x.id === qid);
      if (qObj) {
        if (steps[0].kind === 'pat') {
          const pid = patOfQ(T, qObj);
          si = steps.findIndex((s) => s.id === pid);
          if (si < 0) si = steps.findIndex((s) => qMatchesPat(T, qObj, s.id));
        } else if (steps[0].kind === 'tab') {
          si = steps.findIndex((s) => s.id === qObj.tab);
        } else {
          si = steps.findIndex((s) => s.id === lvOf(qObj));
        }
      }
    }
    if (si >= 0 && steps[si]) {
      return {
        idx: si,
        id: steps[si].id,
        label: strip(steps[si].label),
        tag: ch15BallTagOf(code || (T && T.code) || '', steps[si], si),
      };
    }
    if (savedStepLbl) {
      return {
        idx: -1,
        id: savedStepId || '',
        label: savedStepLbl,
        tag: savedStepLbl.split(/[·:(]/)[0].trim().slice(0, 10),
      };
    }
    return null;
  }
  function ch15SkillPatSummary(sec, code, r) {
    if (!isCh15Code(code)) return null;
    const useSec = sec || (TYPE[code] && TYPE[code].sec) || '';
    const T = findT(useSec, code);
    if (!T) return null;
    const steps = ch15StepsOf(T);
    if (!steps.length) return null;
    const items = steps.map((st, idx) => ({
      idx,
      id: st.id,
      label: strip(st.label),
      tag: ch15BallTagOf(code, st, idx),
      ok: 0,
      n: 0,
      bad: 0,
      lastSt: '',
      st: 'todo',
    }));
    ((r && r.sessions) || []).forEach((ss) => {
      ((ss && ss.qs) || []).forEach((q) => {
        if (!q || q.st === 'todo') return;
        const inf = ch15StepInfoOfQ(T, code, q.qid || q.id || '', q.stepId, q.stepLbl);
        if (inf && inf.idx >= 0 && items[inf.idx]) {
          const b = items[inf.idx];
          b.n++;
          if (q.st === 'ok') b.ok++;
          else b.bad++;
          b.lastSt = q.st;
        }
      });
    });
    items.forEach((b) => {
      const live = C15_STAT[code + '|' + b.id];
      if (b.n > 0) {
        if (b.bad === 0) b.st = 'ok';
        else if (b.ok === 0) b.st = 'bad';
        else b.st = (b.lastSt === 'ok' && b.ok / b.n >= 0.67) ? 'ok' : 'warn';
      } else if (live === 'done') {
        b.st = 'ok';
      } else if (live === 'bad') {
        b.st = 'bad';
      } else {
        b.st = 'todo';
      }
    });
    if (S.code === code && cur && cur.q && !cur._logged && cur.badWork && !cur.ok) {
      const cInf = ch15StepInfoOfQ(T, code, cur.q.id, cur.c15Id, '');
      if (cInf && cInf.idx >= 0 && items[cInf.idx]) {
        const b = items[cInf.idx];
        b.st = b.ok > 0 ? 'warn' : 'bad';
      }
    }
    return { steps: items };
  }
  function ch15StepQs(T, step, ignoreSrc) {
    if (!T || !step) return [];
    const sf = ignoreSrc ? 'all' : effSrcOf(T);
    const out = [];
    LV.forEach((l) => poolOf(T, l).forEach((q) => {
      if (sf !== 'all' && (q.src || 'gen') !== sf) return;
      if (step.kind === 'pat' && qMatchesPat(T, q, step.id)) out.push(q);
      else if (step.kind === 'tab' && q.tab === step.id) out.push(q);
      else if (step.kind === 'lv' && lvOf(q) === step.id) out.push(q);
    }));
    return out;
  }
  function nextCh15Lv(T, step, curLv) {
    if (!T || !step) return curLv || 'Easy';
    const sf = effSrcOf(T);
    let cands = ch15StepQs(T, step, false);
    if (!cands.length && sf !== 'all') cands = ch15StepQs(T, step, true);
    const avail = LV.filter((l) => cands.some((q) => lvOf(q) === l));
    if (!avail.length) return curLv || 'Easy';
    const i = avail.indexOf(curLv);
    if (i < 0) return avail[0];
    return avail[Math.min(i + 1, avail.length - 1)];
  }
  function pickCh15StepQ(T, step, opts) {
    if (!T || !step) return null;
    const o = opts || {}, sf = effSrcOf(T);
    let cands = ch15StepQs(T, step, false);
    if (!cands.length && sf !== 'all') cands = ch15StepQs(T, step, true);
    if (!cands.length) return null;
    const pk = T.code + '|' + step.id + '|' + sf;
    const curId = o.skipId || (cur && cur.q ? cur.q.id : '');
    if (o.targetLv) {
      const lvCands = cands.filter((q) => lvOf(q) === o.targetLv);
      if (lvCands.length) {
        const lpk = pk + '|lv:' + o.targetLv;
        let li = C15_POS[lpk] == null ? 0 : (o.advance ? (C15_POS[lpk] + 1) % lvCands.length : C15_POS[lpk] % lvCands.length);
        if (lvCands.length > 1 && (o.skipCur || o.skipId || o.avoidSkel || o.resMap)) {
          const findMatch = (pred) => {
            for (let off = 0; off < lvCands.length; off++) {
              const idx2 = (li + off) % lvCands.length;
              if (pred(lvCands[idx2])) return idx2;
            }
            return -1;
          };
          let hit = findMatch((x) => x.id !== curId && !(o.resMap && o.resMap[x.id]) && (!o.avoidSkel || ch15NormSkel(x) !== o.avoidSkel));
          if (hit < 0) hit = findMatch((x) => x.id !== curId && (!o.avoidSkel || ch15NormSkel(x) !== o.avoidSkel));
          if (hit < 0 && (o.skipCur || o.skipId)) hit = findMatch((x) => x.id !== curId);
          if (hit >= 0) li = hit;
        }
        C15_POS[lpk] = li;
        const pickedLvQ = lvCands[li];
        const wholeIdx = cands.indexOf(pickedLvQ);
        if (wholeIdx >= 0) C15_POS[pk] = wholeIdx;
        return pickedLvQ;
      }
    }
    let idx = C15_POS[pk] == null ? 0 : (o.advance ? (C15_POS[pk] + 1) % cands.length : C15_POS[pk] % cands.length);
    if (cands.length > 1 && (o.skipCur || o.skipId || o.avoidSkel || o.resMap)) {
      const findMatchAll = (pred) => {
        for (let off = 0; off < cands.length; off++) {
          const idx2 = (idx + off) % cands.length;
          if (pred(cands[idx2])) return idx2;
        }
        return -1;
      };
      let hit = findMatchAll((x) => x.id !== curId && !(o.resMap && o.resMap[x.id]) && (!o.avoidSkel || ch15NormSkel(x) !== o.avoidSkel));
      if (hit < 0) hit = findMatchAll((x) => x.id !== curId && (!o.avoidSkel || ch15NormSkel(x) !== o.avoidSkel));
      if (hit < 0 && (o.skipCur || o.skipId)) hit = findMatchAll((x) => x.id !== curId);
      if (hit >= 0) idx = hit;
    }
    C15_POS[pk] = idx;
    return cands[idx];
  }
  function loadCh15Q(T, si, picked) {
    if (!T || !picked) return;
    const steps = ch15StepsOf(T), step = steps[si];
    S.c15Step = S.c15Step || {};
    S.c15Step[T.code] = si;
    S.level[T.code] = lvOf(picked) || S.level[T.code] || 'Easy';
    if (S.padLayer === 'ans') S.padLayer = 'q';
    cur = mkCur(picked, 1, '');
    cur.c15Idx = si;
    cur.c15Id = step ? step.id : '';
    pushNewToHist();
    syncOut();
  }
  function markCh15CurBeadDone() {
    const Tnow = curT();
    if (!Tnow || !isCh15BeadFlow(Tnow) || !cur || !cur.ok || cur.sol) return;
    const steps = ch15StepsOf(Tnow), si = cur.c15Idx != null ? cur.c15Idx : ch15IdxOf(Tnow, steps), step = steps[si];
    if (step) C15_STAT[Tnow.code + '|' + step.id] = 'done';
  }
  const ch15NormSkel = (q) => {
    const rawP = (q && q.p) || '';
    const imgTag = (rawP.match(/<img[^>]+src="([^"]+)"/i) || [])[1];
    let txt = strip(rawP + ' ' + (((q && q.eq) || []).join(' ')));
    txt = txt.replace(/^(?:in this question:|using full working:|calculate cleanly:|show step-by-step working:|write the exact value:|give your answer clearly:|attempt carefully:)\s*/i, '');
    txt = txt.replace(/\b(?:calculate|evaluate|determine|compute|work out|find the value of|find)\b/gi, 'CMD');
    txt = txt.replace(/\b\d+(?:\.\d+)?\b/g, 'N').replace(/\s+/g, ' ').trim();
    if (imgTag) txt = (txt ? txt + ' ' : '') + '[IMG:' + imgTag + ']';
    else if (q && q.fig && txt.length < 40) txt += ' [FIG:' + String(q.fig).length + ']';
    return txt.slice(0, 140);
  };
  function qComplexityScore(q) {
    if (!q) return 0;
    const lvI = Math.max(0, LV.indexOf(lvOf(q)));
    const txt = strip(((q.p || '') + ' ' + ((q.eq || []).join(' ')) + ' ' + ((q.parts || []).map((p) => p.lbl || p.p || '').join(' '))));
    let rawStruct = 0;
    const eqN = (q.eq || []).length;
    const partN = (q.parts || []).length;
    const nums = txt.match(/-?\d+(?:\.\d+)?/g) || [];
    const hasNeg = nums.some((n) => n.startsWith('-'));
    const hasDecFrac = /\d+\.\d+|\b\d+\/\d+\b|\\frac/.test(txt);
    const ops = (txt.match(/[+\-×÷*/=<>≤≥^²³√()]/g) || []).length;
    rawStruct += Math.min(4, eqN) * 2 + Math.min(4, partN) * 2;
    if (hasNeg) rawStruct += 2;
    if (hasDecFrac) rawStruct += 3;
    if (/surd|exact|simplify|factoris|simultaneous|invers|compound|reverse|upper bound|lower bound|standard form|gradient|perpendicular|quadratic|inequalit|probabilit|bearings|trigon|sine rule|cosine rule|vector|matrix|differenti/i.test(txt)) rawStruct += 2;
    rawStruct += Math.min(6, Math.floor(ops / 3));
    const structPts = Math.min(12, rawStruct);
    return lvI * 30 + (q.src === 'pp' ? 13 + Math.min(6, rawStruct) : structPts);
  }
  function findCh15HarderSamePatQ(T, step, curQ, resMap) {
    if (!T || !step || !curQ) return null;
    const sf = effSrcOf(T);
    let cands = ch15StepQs(T, step, false);
    if (!cands.length && sf !== 'all') cands = ch15StepQs(T, step, true);
    const pool = cands.filter((x) => x.id !== curQ.id && !(resMap && resMap[x.id]));
    if (!pool.length) return null;
    const curSrc = curQ.src || 'gen', curLvI = LV.indexOf(lvOf(curQ)), curSk = ch15NormSkel(curQ), curScore = qComplexityScore(curQ);
    const isStrictHarder = (x) => {
      const xl = LV.indexOf(lvOf(x));
      return ch15NormSkel(x) !== curSk && xl >= curLvI && (xl > curLvI || qComplexityScore(x) > curScore);
    };
    if (curSrc !== 'pp') {
      const pp = pool.find((x) => x.src === 'pp' && isStrictHarder(x));
      if (pp) return { q: pp, label: '📝 Thử câu Đề thi 0580' };
    }
    if (curSrc === 'gen') {
      const bk = pool.find((x) => x.src === 'book' && isStrictHarder(x) && LV.indexOf(lvOf(x)) >= Math.max(1, curLvI));
      if (bk) return { q: bk, label: '📖 Thử câu Sách nâng cao' };
    }
    const hd = pool.find((x) => LV.indexOf(lvOf(x)) > curLvI && ch15NormSkel(x) !== curSk) || pool.find(isStrictHarder);
    if (hd) return { q: hd, label: '⚡ Cùng dạng khó hơn' };
    return null;
  }
  function nextCh15SkillOf(T) {
    if (!T) return null;
    const pi = (S.plan || []).findIndex((p) => p.code === T.code);
    if (pi >= 0 && pi < S.plan.length - 1) {
      const nx = S.plan[pi + 1], tm = TYPE[nx.code];
      if (tm) return { sec: nx.sec, code: nx.code, t: tm.t };
    }
    return nextType();
  }
  function ch15MasteryState(T, steps) {
    if (!T) return { consecOk: 0, doneBeads: 0, totalBeads: 0, readyNextSkill: false };
    const list = (S.log || []).concat(PREP_LOG || []).filter((e) => e && e.code === T.code && !e.exam && !e.skipped);
    if (cur && cur.q && S.code === T.code && cur.ok && !cur.sol && !cur._logged) list.push({ ok: true, sol: false });
    let consecOk = 0;
    for (let k = list.length - 1; k >= 0; k--) {
      if (list[k].ok && !list[k].sol) consecOk++;
      else break;
    }
    const doneBeads = (steps || []).filter((st) => C15_STAT[T.code + '|' + st.id] === 'done').length;
    const totalBeads = (steps || []).length;
    const readyNextSkill = totalBeads > 0 && doneBeads >= Math.min(2, totalBeads) && (doneBeads === totalBeads || consecOk >= 2);
    return { consecOk, doneBeads, totalBeads, readyNextSkill };
  }
  function findCh15SkillPastPaperQ(T, step, curQ, resMap) {
    if (!T || !curQ || (curQ.src || 'gen') === 'pp') return null;
    const curLvI = LV.indexOf(lvOf(curQ)), curSk = ch15NormSkel(curQ);
    const stepIds = new Set(step ? ch15StepQs(T, step, true).map((x) => x.id) : []);
    const cands = allQs(T).filter((x) => x.src === 'pp' && x.id !== curQ.id && !stepIds.has(x.id) && !(resMap && resMap[x.id]) && LV.indexOf(lvOf(x)) >= curLvI && ch15NormSkel(x) !== curSk);
    if (!cands.length) return null;
    cands.sort((a, b) => LV.indexOf(lvOf(a)) - LV.indexOf(lvOf(b)));
    return { q: cands[0], label: '📝 Thử đề thi 0580 (cả bài)' };
  }
  function ch15SuccessCoachHtml(T, steps, si, curQ, resMap) {
    const step = steps[si];
    const harder = findCh15HarderSamePatQ(T, step, curQ, resMap);
    const skillPp = (!harder || harder.q.src !== 'pp') ? findCh15SkillPastPaperQ(T, step, curQ, resMap) : null;
    const mst = ch15MasteryState(T, steps);
    const nxSkill = nextCh15SkillOf(T);
    const nxtIdx = steps.length ? (si + 1) % steps.length : 0;
    const undoneIdx = steps.findIndex((st, idx) => idx !== si && C15_STAT[T.code + '|' + st.id] !== 'done');
    const btns = [];
    const isTypo = !!(cur && cur.okTypo);
    let lead = '✓ Chính xác!';
    if (mst.readyNextSkill && nxSkill) {
      lead = isTypo
        ? `✓ Công nhận Đúng (nhầm đáp số) · Vững ${mst.doneBeads}/${mst.totalBeads} dạng!`
        : `🎯 Vững ${mst.doneBeads}/${mst.totalBeads} dạng${mst.consecOk >= 2 ? ` (${mst.consecOk} câu liền)` : ''}! Tiếp theo:`;
      btns.push(`<button type="button" class="btn sm pri" data-a="c15-next-skill" data-s="${esc(nxSkill.sec)}" data-v="${esc(nxSkill.code)}">🚀 Sang ${esc(nxSkill.sec)} · ${esc(nxSkill.t)} ›</button>`);
      if (harder) btns.push(`<button type="button" class="btn sm" data-a="c15-harder" data-v="${esc(harder.q.id)}">${harder.label}</button>`);
      else if (undoneIdx >= 0) btns.push(`<button type="button" class="btn sm" data-a="c15-step" data-v="${undoneIdx}">→ Dạng ${undoneIdx + 1}: ${esc(strip(steps[undoneIdx].label))}</button>`);
      if (skillPp) btns.push(`<button type="button" class="btn sm" data-a="c15-harder" data-v="${esc(skillPp.q.id)}">${skillPp.label}</button>`);
      btns.push(`<button type="button" class="btn sm ghost-btn" data-a="same-pat-next" title="Lấy thêm 1 câu cùng dạng này">↻ Câu khác</button>`);
    } else {
      lead = isTypo ? '✓ Công nhận Đúng (nhầm đáp số) — đã báo sang màn hình HS!' : '✓ Chính xác!';
      if (steps.length >= 2) btns.push(`<button type="button" class="btn sm pri" data-a="next">→ Dạng ${nxtIdx + 1}: ${esc(strip(steps[nxtIdx].label))} ›</button>`);
      if (harder) btns.push(`<button type="button" class="btn sm" data-a="c15-harder" data-v="${esc(harder.q.id)}">${harder.label}</button>`);
      if (skillPp) btns.push(`<button type="button" class="btn sm" data-a="c15-harder" data-v="${esc(skillPp.q.id)}">${skillPp.label}</button>`);
      btns.push(`<button type="button" class="btn sm ghost-btn" data-a="same-pat-next" title="Lấy thêm 1 câu cùng dạng này">↻ Câu khác</button>`);
    }
    const quietActs = (ROLE === 'gv' && !EX)
      ? `<span class="c15-coach-acts">${isTypo ? '<button type="button" class="fb-quiet-link" data-a="undo-ok-typo" title="Hoàn tác, trả lại trạng thái chưa đúng để HS tự gõ lại">↩ Hoàn tác</button>' : ''}<button type="button" class="fb-quiet-link is-warn" data-a="mark-bad-work" title="Đáp số trùng khớp nhưng cách trình bày / lập công thức sai — đánh dấu Sai để luyện lại">⚠ Sai cách làm</button></span>`
      : '';
    return `<div class="c15-coach-hd"><b>${lead}</b>${quietActs}</div><div class="c15-coach-acts">${btns.join('')}</div>`;
  }
  function pullSamePatternQ(T, targetPat) {
    if (!T) return false;
    const sf = effSrcOf(T), pid = targetPat || 'all';
    const curLv = curLevel(T) || 'Easy', curId = cur && cur.q ? cur.q.id : '';
    let cands = poolOf(T, curLv).filter((q) => (sf === 'all' || (q.src || 'gen') === sf) && qMatchesPat(T, q, pid));
    if (cands.length < 2) {
      const allC = [];
      LV.forEach((l) => poolOf(T, l).forEach((q) => { if ((sf === 'all' || (q.src || 'gen') === sf) && qMatchesPat(T, q, pid)) allC.push(q); }));
      if (allC.length) cands = allC;
    }
    if (!cands.length && sf !== 'all') {
      LV.forEach((l) => poolOf(T, l).forEach((q) => { if (qMatchesPat(T, q, pid)) cands.push(q); }));
    }
    if (!cands.length) return false;
    const pk = T.code + '|' + pid + '|' + sf;
    let idx = PAT_POS[pk] == null ? 0 : (PAT_POS[pk] + 1) % cands.length;
    if (cands.length > 1 && cands[idx].id === curId) idx = (idx + 1) % cands.length;
    PAT_POS[pk] = idx;
    const nextQ = cands[idx];
    S.level[T.code] = lvOf(nextQ);
    if (S.padLayer === 'ans') S.padLayer = 'q';
    cur = mkCur(nextQ, 1, '');
    pushNewToHist();
    syncOut();
    return true;
  }
  function pullWeBankQ(T, patKey, fmKey) {
    if (!T) return null;
    const pid = patKey || 'all', ordered = [];
    LV.forEach((l) => poolOf(T, l).forEach((q) => { if (qMatchesPat(T, q, pid)) ordered.push(q); }));
    if (!ordered.length) allQs(T).forEach((q) => ordered.push(q));
    const withSteps = ordered.filter((q) => q.steps && q.steps.length);
    const pool = withSteps.length >= 2 ? withSteps : ordered;
    if (!pool.length) return null;
    const prev = WE_BANK[T.code];
    const idx = prev && prev.pat === pid ? (prev.idx + 1) % pool.length : 0;
    const q = pool[idx];
    WE_SEEN[q.id] = true;
    return (WE_BANK[T.code] = { qid: q.id, pat: pid, fmKey: fmKey || '', idx, total: pool.length, k: 1 });
  }
  function snapshotCur() {
    if (!cur || !cur.q) return null;
    return {
      sec: S.sec, code: S.code, lv: lvOf(cur.q), qid: cur.q.id, lap: cur.lap, why: cur.why || '',
      attempts: cur.attempts, hints: cur.hints,
      hs: (cur.hs || []).map((x) => (x ? Object.assign({}, x, { vals: (x.vals || []).slice() }) : x)),
      sol: !!cur.sol, solPeek: !!cur.solPeek, badWork: !!cur.badWork, okTypo: !!cur.okTypo, dur: cur.dur, done: !!cur.done, ok: !!cur.ok,
      vals: (cur.vals || []).slice(), fields: (cur.fields || []).slice(),
      fb: cur.fb ? Object.assign({}, cur.fb) : null, pick: cur.pick || null,
      wrong: (cur.wrong || []).slice(), diag: cur.diag || '', _logged: !!cur._logged,
      c15Idx: cur.c15Idx != null ? cur.c15Idx : null, c15Id: cur.c15Id || '',
    };
  }
  function syncCurToHist() {
    if (!cur || EX) return;
    const snap = snapshotCur(); if (!snap) return;
    if (Q_HIST_POS >= 0 && Q_HIST_POS < Q_HIST.length && Q_HIST[Q_HIST_POS].qid === snap.qid && Q_HIST[Q_HIST_POS].code === snap.code) {
      Q_HIST[Q_HIST_POS] = snap;
    } else {
      Q_HIST.push(snap);
      if (Q_HIST.length > 50) Q_HIST.shift();
      Q_HIST_POS = Q_HIST.length - 1;
    }
  }
  function pushNewToHist() {
    if (!cur || EX) return;
    const snap = snapshotCur(); if (!snap) return;
    if (Q_HIST_POS >= 0 && Q_HIST_POS < Q_HIST.length - 1) Q_HIST = Q_HIST.slice(0, Q_HIST_POS + 1);
    const tail = Q_HIST[Q_HIST.length - 1];
    if (tail && tail.qid === snap.qid && tail.code === snap.code) {
      Q_HIST[Q_HIST.length - 1] = snap;
      Q_HIST_POS = Q_HIST.length - 1;
      return;
    }
    Q_HIST.push(snap);
    if (Q_HIST.length > 50) Q_HIST.shift();
    Q_HIST_POS = Q_HIST.length - 1;
  }
  function restoreFromHist(idx) {
    if (idx < 0 || idx >= Q_HIST.length) return false;
    const e = Q_HIST[idx];
    Q_HIST_POS = idx;
    S.sec = e.sec; S.code = e.code; S.pane = 'practise'; S.level[e.code] = e.lv;
    if (S.padLayer === 'ans') S.padLayer = 'q';
    ensurePack(e.sec, () => {
      const T = findT(e.sec, e.code);
      const q = T ? allQs(T).find((x) => x.id === e.qid) : null;
      if (q) {
        cur = Object.assign(mkCur(q, e.lap, e.why), {
          attempts: e.attempts || 0, hints: e.hints || 0,
          hs: (e.hs || []).map((x) => (x ? Object.assign({}, x, { vals: (x.vals || []).slice() }) : x)),
          sol: !!e.sol, solPeek: !!e.solPeek, badWork: !!e.badWork, okTypo: !!e.okTypo, dur: e.dur || 0, done: !!e.done, ok: !!e.ok,
          vals: (e.vals || []).slice(), fields: (e.fields || []).slice(),
          fb: e.fb ? Object.assign({}, e.fb) : null, pick: e.pick || null,
          wrong: (e.wrong || []).slice(), diag: e.diag || '', _logged: !!e._logged,
          c15Idx: e.c15Idx != null ? e.c15Idx : null, c15Id: e.c15Id || '',
        });
        if (e.c15Idx != null) { S.c15Step = S.c15Step || {}; S.c15Step[e.code] = e.c15Idx; }
      } else cur = null;
      save(); render(); syncOut();
    });
    return true;
  }
  function restoreQ() {
    const c = S.cur, T = curT(); if (S.stage !== 'run' || !c || !T || c.code !== T.code) return false;
    const q = allQs(T).find((x) => x.id === c.id); if (!q) return false;
    cur = Object.assign(mkCur(q, c.lap), { attempts: c.attempts, hints: c.hints, hs: c.hs || [], sol: c.sol, solPeek: !!c.solPeek, badWork: !!c.badWork, okTypo: !!c.okTypo, dur: c.dur, done: c.done, ok: c.ok, vals: c.vals || [], fb: c.fb, pick: c.pick || null, wrong: c.wrong || [] });
    S.level[T.code] = lvOf(q); pushNewToHist(); return true;
  }
  function finish(skipped) {
    if (!cur || EX) return;
    if (cur._logged) { syncCurToHist(); cur = null; save(); return; }
    const q = cur.q, eng = cur.attempts || cur.hints || cur.sol;
    const Tfin = curT();
    let c15StepId = '', c15StepLbl = '';
    if (Tfin && isCh15BeadFlow(Tfin)) {
      const steps = ch15StepsOf(Tfin), si = cur.c15Idx != null ? cur.c15Idx : ch15IdxOf(Tfin, steps), step = steps[si];
      if (step) {
        c15StepId = step.id;
        c15StepLbl = strip(step.label);
        if (cur.attempts || cur.hints || cur.sol || cur.ok) {
          const ck = Tfin.code + '|' + step.id;
          C15_STAT[ck] = (cur.ok && !cur.sol) ? 'done' : 'bad';
        }
      }
    }
    const typoNote = (cur.ok && !cur.sol && cur.okTypo) ? 'GV công nhận đúng (HS bấm nhầm đáp số)' : '';
    if (!S.sessionLive) {
      if (eng || skipped) {
        const sf = effSrcOf(curT()), ep = effPatOf(curT());
        const key = S.code + '|' + lvOf(q) + (sf === 'all' ? '' : '|' + sf) + (ep === 'all' ? '' : '|p:' + ep);
        PREVIEW_POS[key] = (PREVIEW_POS[key] || 0) + 1;
        if (eng && ROLE === 'gv') {
          PREP_LOG.push({ attemptId: makeAttemptId(), sec: S.sec, code: S.code, id: q.id, level: lvOf(q), src: q.src, ref: q.ref || '', attempts: cur.attempts, hints: cur.hints, hshown: cur.hs.filter((h) => h && h.shown).length, sol: cur.sol, ok: !!(cur.ok && !cur.sol), diag: cur.diag || '', typoNote, dur: cur.dur, skipped: false, selfGraded: !!cur.selfGraded, oral: !!cur.oral, stepId: c15StepId, stepLbl: c15StepLbl, at: Date.now() });
        }
        cur._logged = true;
        syncCurToHist();
      }
      cur = null; save(); return;
    }
    if (eng || skipped) {
      S.log.push({ attemptId: makeAttemptId(), sec: S.sec, code: S.code, id: q.id, level: lvOf(q), src: q.src, ref: q.ref || '', attempts: cur.attempts, hints: cur.hints, hshown: cur.hs.filter((h) => h && h.shown).length, sol: cur.sol, ok: !!(cur.ok && !cur.sol), diag: cur.diag || '', typoNote, dur: cur.dur, skipped: !eng, selfGraded: !!cur.selfGraded, oral: !!cur.oral, stepId: c15StepId, stepLbl: c15StepLbl, at: Date.now() });
      cur._logged = true;
      syncCurToHist();
    }
    cur = null; save();
  }
  function nextType() {
    const P = curP(); if (!P) return null;
    const i = P.types.findIndex((t) => t.code === S.code);
    if (i >= 0 && i < P.types.length - 1) return { sec: S.sec, code: P.types[i + 1].code, t: P.types[i + 1].t };
    const k = SECS.findIndex((s) => s.sec === S.sec);
    for (let j = k + 1; j < SECS.length; j++) if (SECS[j].types.length) return { sec: SECS[j].sec, code: SECS[j].types[0].code, t: SECS[j].types[0].t + ' (' + SECS[j].sec + ')' };
    return null;
  }
  function suggestion() {
    if (fx('adapt') && S.adapt) return null;
    const T = curT(); if (!T) return null;
    const lv = curLevel(T), lvs = levelsOf(T), L = S.log.filter((e) => e.code === T.code && !e.exam).slice(-2);
    if (L.length < 2 || L[0].level !== L[1].level || L[1].level !== lv || S.dis[T.code + lv] === S.log.length) return null;
    const i = lvs.indexOf(lv), bad = (e) => !e.skipped && (e.sol || e.attempts >= 3);
    if (L.every(isGood)) {
      if (i < lvs.length - 1) return { dir: 'up', to: lvs[i + 1], t: `Đúng 2 câu liên tiếp ở ${lv}.` };
      const nx = nextType(); if (nx) return { dir: 'next', to: nx.code, sec: nx.sec, t: `Đã vững · sang ${nx.t}`, label: 'Dạng kế ›' };
    }
    if (L.every(bad) && i > 0) return { dir: 'down', to: lvs[i - 1], t: `2 câu còn vướng ở ${lv}.` };
    return null;
  }

  // ---------- chấm + chẩn đoán lỗi ----------
  const nIn = (q) => { const m = q.mode || 'pair'; if (['mcq', 'open', 'draw'].includes(m)) return 0; if (['coord', 'unordered_pair', 'pair'].includes(m)) return 2; if (m === 'labels') return (q.labels || []).length || 2; return 1; };
  const numsOf = (s) => (String(s == null ? '' : s).replace(/−/g, '-').match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g) || []).map((x) => (x.includes('/') ? +x.split('/')[0] / +x.split('/')[1] : +x));
  function diagnose(q, vals) {
    const m = q.mode || 'pair', keys = q.keys || [];
    try {
      if (['single', 'seq_list', 'num_range'].includes(m) && keys.length) {
        const K = numsOf(keys[0]), T = numsOf(vals[0] || ''); if (!K.length || !T.length) return '';
        if (K.length === 1 && T.length === 1) {
          const k = K[0], t = T[0], tolr = 0.015 * Math.max(1, Math.abs(k));
          if (k !== 0 && Math.abs(t + k) <= 0.006 + 1e-9 * Math.abs(k)) return 'Có vẻ sai dấu: đúng độ lớn nhưng ngược dấu.';
          if (k !== 0 && Math.abs(t - 2 * k) <= 0.01 * Math.abs(k) + 0.01) return 'Gấp đôi đáp án: có thể quên chia cho 2.';
          if (k !== 0 && Math.abs(t - k / 2) <= 0.01 * Math.abs(k) + 0.01) return 'Bằng nửa đáp án: có thể quên nhân với 2.';
          if (k !== 0 && t !== 0 && Math.abs(t - 1 / k) <= 0.01 * Math.abs(1 / k)) return 'Có vẻ đảo ngược (nghịch đảo) so với đáp án.';
          if (Math.abs(t - k) <= tolr) return 'Rất gần: kiểm tra làm tròn (số chữ số thập phân hoặc chữ số có nghĩa).';
          if (Math.trunc(t) === Math.trunc(k) && Number.isFinite(k)) return 'Đúng phần nguyên, kiểm tra lại phần thập phân.';
        } else if (K.length > 1) {
          const hit = T.filter((t) => K.some((k) => Math.abs(t - k) <= 0.011)).length;
          if (T.length < K.length && hit === T.length && hit > 0) return `Mới có ${hit}/${K.length} đáp án: có thể còn thiếu nghiệm (nhớ ±).`;
          if (T.length === K.length && T.every((t) => K.some((k) => Math.abs(t + k) <= 0.011))) return 'Sai dấu toàn bộ: kiểm tra bước đổi dấu.';
          if (hit > 0 && hit < K.length) return `Đúng ${hit}/${K.length} giá trị; kiểm tra lại giá trị còn lại.`;
        }
      }
      if (m === 'coord') { const p = G.extractTargetPair(q); if (p) { const a = numsOf(p[0])[0], b = numsOf(p[1])[0], x = numsOf(vals[0])[0], y = numsOf(vals[1])[0]; if (a !== b && Math.abs(x - b) < 0.011 && Math.abs(y - a) < 0.011) return 'Có vẻ đảo thứ tự x và y.'; } }
    } catch (e) { /* bỏ qua */ }
    return '';
  }
  function check() {
    if (!cur || cur.ok) return;
    const q = cur.q, m = q.mode || 'pair';
    if (['mcq', 'open', 'draw'].includes(m)) return;
    if (!cur.vals.some((v) => (v || '').trim())) { cur.fb = { k: 'warn', t: 'Nhập đáp án trước khi Check.' }; return; }
    cur.attempts++;
    cur.okTypo = false; cur.badWork = false;
    const r = G.gradeInputs(q, cur.vals); cur.fields = r.fields || [];
    cur.diag = '';
    if (r.ok) { cur.ok = true; cur.done = true; cur.fb = { k: 'ok', t: '✓ Chính xác!' }; markCh15CurBeadDone(); return; }
    const okN = cur.fields.filter((f) => f === true).length, n = cur.fields.length;
    const base = r.note === 'bearing3' ? 'Viết bearing đủ 3 chữ số, ví dụ 065°.' : n > 1 && okN > 0 ? `Đúng ${okN}/${n} ô, còn ${n - okN} ô chưa đúng.` : 'Chưa đúng.';
    cur.fb = { k: 'bad', t: base + (cur.attempts >= 2 ? ' Thử xem Hint từng bước.' : ' Thử lại nhé.') };
    cur.diag = diagnose(q, cur.vals);
  }
  function pickOpt(id) {
    if (!cur || cur.ok) return;
    const o = (cur.q.mcq || []).find((x) => x.id === id); if (!o) return;
    cur.attempts++; cur.pick = id; cur.okTypo = false; cur.badWork = false;
    if (o.correct) { cur.ok = true; cur.done = true; cur.fb = { k: 'ok', t: '✓ Chính xác!' }; markCh15CurBeadDone(); }
    else { if (!cur.wrong.includes(id)) cur.wrong.push(id); cur.fb = { k: 'bad', t: 'Chưa đúng. Đọc lý do bên dưới lựa chọn rồi chọn lại.' }; }
  }
  function afterAnswer() {
    const q = $('.q'); if (!q || !cur) return;
    if (cur.ok && !cur._fx) {
      cur._fx = true; q.classList.add('flash-ok');
      if (S.auto) {
        const id = cur.q.id;
        setTimeout(() => { if (cur && cur.q.id === id && cur.ok && !EX && ROLE === 'gv') { finish(); startQ(); save(); render(); } }, 1700);
      }
    } else if (cur.fb && cur.fb.k === 'bad') {
      const i = $('.qinp'); if (i) { i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); }
    }
  }

  // ---------- vẽ chung ----------
  function stepsHtml(steps, upto) {
    return `<div class="steps">${(upto != null ? steps.slice(0, upto) : steps).map((s, i) => {
      const ls = (s.lines || []).map((l) => l.expr != null
        ? `<div class="ln x${l.hot ? ' hot' : ''}"><span class="tg">${esc(l.tag)}</span><span>${l.expr}</span></div>`
        : `<div class="ln${l.hot ? ' hot' : ''}"><span class="tg">${esc(l.tag)}</span><span>${l.lhs}</span><span>${l.op}</span><span>${l.rhs}</span></div>`).join('');
      return `<div class="step"><div class="sn">${i + 1}</div><div class="sb"><b>${s.title}</b><div class="note">${s.note || ''}</div>${ls}</div></div>`;
    }).join('')}</div>`;
  }
  function applyLayers() {
    document.querySelectorAll('.svgfig').forEach((el) => {
      const k = +el.dataset.k;
      el.querySelectorAll('.lsn-layer').forEach((g) => { g.style.display = +g.dataset.step <= k ? '' : 'none'; });
      el.querySelectorAll('.lsn-step-callout').forEach((c) => { const pill = c.querySelector('.lsn-tag-pill'); if (pill) pill.style.display = +c.dataset.calloutStep === k ? '' : 'none'; });
    });
  }
  const learnViewed = (code) => { const l = S.learn[code]; if (!l || !l.np) return 0; let c = 0; for (let i = 0; i < l.np; i++) if (((l.pt || {})[i] || 0) >= 15 || (S.ls[code + '|' + i] || 1) >= (l.ns ? l.ns[i] : 3)) c++; return c; };
  function activeFmsOf(tb, code, tabIdx, varOverride) {
    if (!tb) return { fms: [], vars: null, vi: 0 };
    if (tb.variants && tb.variants.length) {
      const viRaw = varOverride != null ? varOverride : ((S.fmVar && S.fmVar[code + '|' + tabIdx]) || 0);
      const vi = Math.max(0, Math.min(viRaw, tb.variants.length - 1));
      const vr = tb.variants[vi];
      return { fms: (vr && vr.fms) || tb.fms || [], vars: tb.variants, vi };
    }
    return { fms: tb.fms || [], vars: null, vi: 0 };
  }
  function fmVarsHtml(vars, vi, actName, liveLock) {
    if (!vars || vars.length < 2) return '';
    return `<div class="fm-vars">${vars.map((vr, i) => liveLock
      ? `<span class="fm-var${i === vi ? ' on' : ''}">${vr.l}</span>`
      : `<button type="button" class="fm-var${i === vi ? ' on' : ''}" data-a="${actName}" data-v="${i}" data-var-id="${esc(vr.id || '')}">${vr.l}</button>`).join('')}</div>`;
  }
  function fmPickerHtml(fms, fi, actName, liveLock) {
    const cls = fms.length === 2 ? 'fm-grid cols2' : 'fm-grid';
    return `<div class="${cls}">${fms.map((x, i) => liveLock
      ? `<div class="fm-item is-pick${i === fi ? ' on' : ''}" data-fm-key="${esc(x.key)}"><span class="fm-tag ${x.tc || 'c-opp'}">${x.tag}</span><div class="fm-eq">${x.eq}</div>${x.sub ? `<div class="fm-sub">${x.sub}</div>` : ''}</div>`
      : `<button type="button" class="fm-item is-pick${i === fi ? ' on' : ''}" data-a="${actName}" data-v="${i}" data-fm-key="${esc(x.key)}"><span class="fm-tag ${x.tc || 'c-opp'}">${x.tag}</span><div class="fm-eq">${x.eq}</div>${x.sub ? `<div class="fm-sub">${x.sub}</div>` : ''}</button>`).join('')}</div>`;
  }
  function fmSegHtml(fms, fi, actName, liveLock) {
    return `<div class="fm-seg">${fms.map((x, i) => liveLock
      ? `<span class="fm-seg-b${i === fi ? ' on' : ''}" data-fm-key="${esc(x.key)}"><span class="fm-tag ${x.tc || 'c-opp'}">${x.tag}</span><span>${x.eq}</span></span>`
      : `<button type="button" class="fm-seg-b${i === fi ? ' on' : ''}" data-a="${actName}" data-v="${i}" data-fm-key="${esc(x.key)}"><span class="fm-tag ${x.tc || 'c-opp'}">${x.tag}</span><span>${x.eq}</span></button>`).join('')}</div>`;
  }
  function learnHtml(T) {
    const tabs = T.tabs, p = Math.min(S.lp[T.code] || 0, tabs.length - 1), tb = tabs[p], ki = tb.ki, n = ki.st.length, key = T.code + '|' + p, k = Math.min(S.ls[key] || 1, Math.max(1, n));
    const L = (S.learn[T.code] = S.learn[T.code] || { sec: 0, pt: {}, skipped: false }); L.np = tabs.length; L.ns = tabs.map((x) => x.ki.st.length);
    const chips = tabs.length > 1 ? `<div class="learnbar">${tabs.map((x, i) => `<button class="lv pg${i === p ? ' on' : ''}" data-a="lpage" data-v="${i}">${i + 1}. ${x.l}</button>`).join('')}</div>` : '';
    const last = p === tabs.length - 1;
    const { fms, vars, vi } = activeFmsOf(tb, T.code, p);
    if (fms.length) {
      const fi = Math.min((S.fmSel && S.fmSel[key]) || 0, fms.length - 1), f = fms[fi];
      const patOfF = f.pat || f.key;
      const patCnt = allQs(T).filter((q) => qMatchesPat(T, q, patOfF)).length;
      const figSvg = f.fig || ki.f;
      return `${chips}<div class="${figSvg ? 'grid2' : ''}"><div class="q"><div class="qh"><span class="chip we">Learn</span><span>${tb.l}</span></div>
        <div class="prompt">${ki.s}</div>
        <div class="fm-box"><div class="fm-hd">Select a formula to highlight sides &amp; example</div>${fmVarsHtml(vars, vi, 'fm-var', false)}${fmPickerHtml(fms, fi, 'fm-pick', false)}
          <div class="fm-focus">
            <div class="fm-focus-row"><span class="fm-focus-lbl">Key facts</span><span>${f.note}</span></div>
            <div class="fm-focus-row"><span class="fm-focus-lbl">Formula</span><span class="fm-focus-eq">${f.calc}</span></div>
            <div class="fm-focus-acts">
              <button type="button" class="btn sm pri" data-a="fm-practice" data-v="${esc(patOfF)}">→ Luyện ${esc(f.tag)}${patCnt ? ` (${patCnt} câu)` : ''}</button>
              <button type="button" class="btn sm" data-a="fm-we" data-v="${esc(patOfF)}" data-fm-key="${esc(f.key)}">↻ Ví dụ ${esc(f.tag)} từ kho</button>
            </div>
          </div>
        </div>
        <div class="acts" style="margin-top:10px"><button class="btn sm ghost" data-a="skip-learn">Bỏ qua Learn, vào Practise ›</button><span class="sp"></span>${last ? '<button class="btn ok" data-a="learn-done">Sang Worked example ›</button>' : '<button class="btn ok" data-a="l-pnext">Trang sau ›</button>'}</div></div>
        ${figSvg ? `<div class="fig svgfig" data-k="99" data-fm="${esc(f.key)}"><div class="fm-fig-badge">${esc(f.tag)} · ${f.eq}</div>${figSvg}</div>` : ''}</div>`;
    }
    return `${chips}<div class="${ki.f ? 'grid2' : ''}"><div class="q"><div class="qh"><span class="chip we">Learn</span><span>${tb.l}</span></div>
      <div class="prompt">${ki.s}</div>${tb.fm ? `<div class="fm-box">${tb.fm}</div>` : ''}${ki.e ? `<div class="prompt hint">${ki.e}</div>` : ''}${n ? stepsHtml(ki.st, k) : ''}
      <div class="acts" style="margin-top:12px">${n > 1 ? `<button class="btn sm" data-a="l-prev" ${k <= 1 ? 'disabled' : ''}>‹ Bước trước</button><button class="btn sm pri" data-a="l-next" ${k >= n ? 'disabled' : ''}>Bước tiếp ›</button><button class="btn sm" data-a="l-all">Hiện hết</button>` : ''}<span class="sp"></span>${last ? '<button class="btn ok" data-a="learn-done">Sang Worked example ›</button>' : '<button class="btn ok" data-a="l-pnext">Trang sau ›</button>'}</div>
      <div class="acts" style="margin-top:6px"><button class="btn sm ghost" data-a="skip-learn">Bỏ qua Learn, vào Practise ›</button></div></div>
      ${ki.f ? `<div class="fig svgfig" data-k="${k}">${ki.f}</div>` : ''}</div>`;
  }
  function curatedFmSteps(f) {
    return [
      { title: 'Identify the key sides & angle', note: f.weNote || f.note || '', lines: [] },
      { title: 'Select formula ' + (f.tag || ''), note: '', lines: [{ tag: f.tag || 'Formula', expr: f.eq }] },
      { title: 'Substitute & simplify', note: '', lines: [{ tag: 'Result', expr: f.weCalc || f.calc || '', hot: true }] },
    ];
  }
  function weRelatedQs(T, patKey, srcFilter) {
    const counts = { all: 0, book: 0, pp: 0, gen: 0 }, byLv = { Easy: [], Medium: [], Hard: [] }, all = [];
    if (!T) return { all, byLv, counts };
    const pid = patKey || 'all', sf = srcFilter || 'all';
    LV.forEach((lv) => {
      poolOf(T, lv).forEach((q) => {
        if (!qMatchesPat(T, q, pid)) return;
        const s = q.src === 'pp' ? 'pp' : (q.src === 'book' ? 'book' : 'gen');
        counts.all++;
        counts[s]++;
        if (sf === 'all' || s === sf) {
          byLv[lv].push(q);
          all.push(q);
        }
      });
    });
    return { all, byLv, counts };
  }
  function qResultMapOf(T) {
    const res = {};
    if (!T) return res;
    if (ROLE === 'gv') {
      const stu = activeStudent();
      const sch = stu ? studentScheduleOf(stu) : [];
      sch.forEach((it) => {
        if (!it || !it.done) return;
        (it.classwork || []).forEach((cw) => {
          if (cw && cw.code === T.code) (cw.qs || []).forEach((q) => { if (q && q.qid) res[q.qid] = q.ok ? 'ok' : 'bad'; });
        });
        (it.hwItems || []).forEach((hw) => {
          if (hw && hw.code === T.code) (hw.qs || []).forEach((q) => { if (q && q.qid && (q.st === 'ok' || q.st === 'bad')) res[q.qid] = q.st; });
        });
      });
    }
    (S.log || []).forEach((e) => {
      if (e && e.code === T.code && e.id && !e.skipped && !e.unreached) res[e.id] = (e.ok && !e.sol) ? 'ok' : 'bad';
    });
    (PREP_LOG || []).forEach((e) => {
      if (e && e.code === T.code && e.id && !e.skipped) res[e.id] = (e.ok && !e.sol) ? 'ok' : 'bad';
    });
    if (cur && cur.q && S.code === T.code) {
      if (cur.ok && !cur.sol) res[cur.q.id] = 'ok';
      else if (cur.sol || (cur.attempts > 0 && !cur.ok)) res[cur.q.id] = 'bad';
    }
    return res;
  }
  function renderQItemHtml(T, q, n, activeQid, actName, patKey, viewMode, qSt, lvLblForTip) {
    const s = q.src === 'pp' ? 'is-pp' : (q.src === 'book' ? 'is-book' : '');
    const on = q.id === activeQid ? ' is-on' : '';
    const hw = S.hw.some((h) => h.id === q.id) ? ' in-hw' : '';
    const seen = !on && !qSt && WE_SEEN[q.id] ? ' is-seen' : '';
    const dn = qSt === 'bad' ? ' is-res-bad' : (qSt === 'ok' ? ' is-res-ok is-done' : '');
    const srcTxt = q.src === 'pp' ? ('Past paper' + (q.ref ? ' · ' + q.ref : '')) : (q.src === 'book' ? ('Sách' + (q.ref ? ' · ' + q.ref : '')) : 'Sinh tự động');
    const stSuffix = qSt === 'bad' ? ' · ✗ Đã làm sai / xem giải' : (qSt === 'ok' ? ' · ✓ Đã làm đúng' : '');
    const sn = strip(q.p || '').slice(0, 110);
    const prevTxt = `${lvLblForTip} · ${srcTxt}${stSuffix}${sn ? ' — ' + sn : ''}`;
    if (viewMode === 'list') {
      const shortP = strip(q.p || '').slice(0, 74) || (q.ref || 'Câu hỏi');
      return `<div class="we-list-row ${s}${on}${hw}${seen}${dn}" data-prev="${esc(prevTxt)}">
        <button type="button" class="we-list-go" data-a="${actName}" data-v="${esc(q.id)}" data-pat="${esc(patKey || 'all')}" data-prev="${esc(prevTxt)}" title="${esc(prevTxt)}">
          <span class="we-list-n">${n}</span>
          <span class="we-list-p">${esc(shortP)}</span>
          ${q.ref ? `<span class="we-list-ref">${esc(q.ref)}</span>` : ''}
        </button>
        <button type="button" class="mini-b we-list-hw${hw ? ' on' : ''}" data-a="we-hw-toggle" data-v="${esc(q.id)}" title="${hw ? 'Bỏ khỏi BTVN' : 'Thêm vào BTVN'}">${hw ? '✓' : '+ BTVN'}</button>
      </div>`;
    }
    return `<button type="button" class="we-qball ${s}${on}${hw}${seen}${dn}" data-a="${actName}" data-v="${esc(q.id)}" data-pat="${esc(patKey || 'all')}" data-prev="${esc(prevTxt)}" title="${esc(prevTxt)}">${n}</button>`;
  }
  function ch15CompactRowsHtml(T, data, activeQid, actName, moreAction, patKey, viewMode, resMap) {
    const idxById = new Map();
    data.all.forEach((q, i) => idxById.set(q.id, i + 1));
    const buckets = [
      ['book', '📖 Sách', 4],
      ['pp', '📝 Đề thi', 4],
      ['gen', '🔄 Tự sinh', 4],
    ].map(([sk, lbl, lim]) => ({
      sk, lbl, lim,
      list: data.all.filter((q) => (q.src || 'gen') === sk),
    })).filter((b) => b.list.length > 0);
    if (buckets.length === 1) buckets[0].lim = 6;
    return buckets.map((b) => {
      const indexed = b.list.map((q) => ({ q, n: idxById.get(q.id) || 1 }));
      const moreVal = 's:' + (patKey || 'all') + ':' + b.sk;
      const mKey = T.code + '|' + moreVal + '|' + actName;
      const expanded = !!WE_MORE[mKey];
      let shown = indexed;
      if (!expanded && indexed.length > b.lim) {
        const pick = new Set();
        indexed.forEach(({ q, n }) => {
          if (q.id === activeQid || resMap[q.id] || S.hw.some((h) => h.id === q.id)) pick.add(n);
        });
        let cnt = indexed.filter((x) => pick.has(x.n)).length;
        for (const c of indexed) { if (cnt >= b.lim) break; if (!pick.has(c.n)) { pick.add(c.n); cnt++; } }
        shown = indexed.filter((x) => pick.has(x.n));
      }
      const hiddenCnt = indexed.length - shown.length;
      const items = shown.map(({ q, n }) => renderQItemHtml(T, q, n, activeQid, actName, patKey, viewMode, resMap[q.id] || '', b.lbl)).join('');
      let more = '';
      if (!expanded && hiddenCnt > 0) {
        more = viewMode === 'list'
          ? `<button type="button" class="mini-b" style="margin-top:4px" data-a="${moreAction}" data-v="${esc(moreVal)}">Xem thêm +${hiddenCnt} câu ▾</button>`
          : `<button type="button" class="we-qball is-more" data-a="${moreAction}" data-v="${esc(moreVal)}" title="Mở rộng toàn bộ ${indexed.length} câu (${esc(b.lbl)})">+${hiddenCnt} ▾</button>`;
      } else if (expanded && indexed.length > b.lim) {
        more = viewMode === 'list'
          ? `<button type="button" class="mini-b" style="margin-top:4px" data-a="${moreAction}" data-v="${esc(moreVal)}">Thu gọn ▴</button>`
          : `<button type="button" class="we-qball is-more" data-a="${moreAction}" data-v="${esc(moreVal)}" title="Thu gọn danh sách">Thu gọn ▴</button>`;
      }
      const wrap = viewMode === 'list' ? `<div class="we-list">${items}</div>${more}` : `<div class="we-qballs">${items}${more}</div>`;
      return `<div class="ch15-src-row"><span class="ch15-src-tag">${b.lbl} <small>${b.list.length}</small></span><div>${wrap}</div></div>`;
    }).join('');
  }
  function weBallRowHtml(T, lv, list, activeQid, actName, capDefault, moreAction, patKey, viewMode, doneSet) {
    if (!list.length) return '';
    const mKey = T.code + '|' + lv + '|' + actName;
    const cap = WE_MORE[mKey] ? list.length : Math.min(list.length, capDefault);
    const items = list.slice(0, cap).map((q, i) => {
      const qSt = doneSet && doneSet.has(q.id) ? 'ok' : '';
      return renderQItemHtml(T, q, i + 1, activeQid, actName, patKey, viewMode, qSt, lv);
    }).join('');
    const moreText = `+${list.length - cap}`;
    const more = list.length > cap
      ? (viewMode === 'list'
        ? `<button type="button" class="mini-b" style="margin-top:4px" data-a="${moreAction}" data-v="${esc(lv)}">Xem thêm ${moreText} câu ${lv}</button>`
        : `<button type="button" class="we-qball is-more" data-a="${moreAction}" data-v="${esc(lv)}">${moreText}</button>`)
      : '';
    const wrap = viewMode === 'list' ? `<div class="we-list">${items}</div>${more}` : `<div class="we-qballs">${items}${more}</div>`;
    return `<div class="we-bp-lv"><div class="we-bp-lvh"><span>${lv} (${list.length})</span></div>${wrap}</div>`;
  }
  function relatedBeadsHtml(T, patKey, activeQid, mode) {
    const pid = patKey || 'all';
    const data = weRelatedQs(T, pid, mode === 'we' ? WE_SRC : effSrcOf(T));
    const patObj = patternsOf(T).find((p) => p.id === pid) || (T && T.tabs ? T.tabs.find((tb) => tb.id === pid) : null);
    const patLbl = patObj ? patObj.l : (pid === 'all' ? 'Tất cả dạng' : pid);
    const doneSet = new Set(S.log.filter((e) => e.code === T.code).map((e) => e.id));
    const ch15Bank = isCh15Type(T);
    const resMap = ch15Bank ? qResultMapOf(T) : null;
    const wrongItems = ch15Bank ? data.all.map((q, idx) => ({ q, n: idx + 1 })).filter((x) => resMap[x.q.id] === 'bad') : [];
    const availLvs = LV.filter((l) => data.byLv[l].length > 0);
    if (mode === 'prac') {
      if (ch15Bank) {
        if (!data.all.length) return '';
        const wrongStrip = wrongItems.length
          ? `<div class="ch15-wrong-strip"><span>⚠️ Câu sai (${wrongItems.length}):</span>${wrongItems.map((x) => `<button type="button" class="we-qball is-res-bad${x.q.id === activeQid ? ' is-on' : ''}" data-a="prac-pick-q" data-v="${esc(x.q.id)}" data-pat="${esc(pid)}" title="Bấm để mở lại câu #${x.n} vừa làm sai">${x.n}</button>`).join('')}</div>`
          : '';
        const rows = ch15CompactRowsHtml(T, data, activeQid, 'prac-pick-q', 'prac-bank-more', pid, 'balls', resMap);
        return `<div class="prac-bank-box ch15-clean-bank"><h4><span>🎯 Cùng dạng (${patLbl}) · ${data.all.length}</span><button type="button" class="mini-b" data-a="close-side" title="Thu gọn ngăn bên phải">✕</button></h4>${wrongStrip}${rows}</div>`;
      }
      if (!availLvs.length) return '';
      const savedLv = BANK_LV[T.code + '|prac'];
      const curLv = curLevel(T);
      const actLv = (savedLv && availLvs.includes(savedLv)) ? savedLv : (availLvs.includes(curLv) ? curLv : availLvs[0]);
      const lvTabs = availLvs.length >= 2
        ? `<div class="bank-lv-tabs">${availLvs.map((l) => `<button type="button" class="bank-lv-tab ${l}${l === actLv ? ' on' : ''}" data-a="bank-lv" data-m="prac" data-v="${l}">${l === 'Medium' ? 'Med' : l}<small>${data.byLv[l].length}</small></button>`).join('')}</div>`
        : '';
      const rows = weBallRowHtml(T, actLv, data.byLv[actLv] || [], activeQid, 'prac-pick-q', 18, 'prac-bank-more', pid, 'balls', doneSet);
      return `<div class="prac-bank-box"><h4><span>🎯 Câu tương tự (${patLbl})</span><span>${data.all.length} câu</span></h4>${lvTabs}${rows}</div>`;
    }
    const srcBtns = `<div class="we-bp-src">
      <button type="button" class="${WE_SRC === 'all' ? 'on' : ''}" data-a="we-bank-src" data-v="all">Tất cả (${data.counts.all})</button>
      ${data.counts.book ? `<button type="button" class="${WE_SRC === 'book' ? 'on' : ''}" data-a="we-bank-src" data-v="book">📖 Sách (${data.counts.book})</button>` : ''}
      ${data.counts.pp ? `<button type="button" class="${WE_SRC === 'pp' ? 'on' : ''}" data-a="we-bank-src" data-v="pp">📝 Đề thi (${data.counts.pp})</button>` : ''}
      ${data.counts.gen ? `<button type="button" class="${WE_SRC === 'gen' ? 'on' : ''}" data-a="we-bank-src" data-v="gen">Tự sinh (${data.counts.gen})</button>` : ''}
    </div>`;
    const actQ = activeQid ? allQs(T).find((q) => q.id === activeQid) : null;
    const defLv = (actQ && availLvs.includes(lvOf(actQ)))
      ? lvOf(actQ)
      : (data.all.length <= 18 ? 'all' : (availLvs.find((l) => data.byLv[l].length >= 5) || availLvs[0] || 'all'));
    const savedWeLv = BANK_LV[T.code + '|we'];
    const actLv = (savedWeLv && (savedWeLv === 'all' || availLvs.includes(savedWeLv))) ? savedWeLv : defLv;
    const lvTabs = (!ch15Bank && availLvs.length >= 2)
      ? `<div class="bank-lv-tabs">${availLvs.map((l) => `<button type="button" class="bank-lv-tab ${l}${actLv === l ? ' on' : ''}" data-a="bank-lv" data-m="we" data-v="${l}">${l === 'Medium' ? 'Med' : l}<small>${data.byLv[l].length}</small></button>`).join('')}<button type="button" class="bank-lv-tab all${actLv === 'all' ? ' on' : ''}" data-a="bank-lv" data-m="we" data-v="all">Tất cả<small>${data.all.length}</small></button></div>`
      : '';
    const showLvs = actLv === 'all' ? availLvs : (availLvs.includes(actLv) ? [actLv] : []);
    const rows = ch15Bank
      ? (data.all.length ? ch15CompactRowsHtml(T, data, activeQid, 'we-pick-q', 'we-bank-more', pid, WE_VIEW, resMap) : '<div class="hint">Không có câu thuộc bộ lọc nguồn này.</div>')
      : (showLvs.map((lv) => weBallRowHtml(T, lv, data.byLv[lv], activeQid, 'we-pick-q', 18, 'we-bank-more', pid, WE_VIEW, doneSet)).join('')
      || '<div class="hint">Không có câu thuộc bộ lọc nguồn này.</div>');
    const prevDefault = actQ
      ? `<b>Đang xem:</b> ${esc((actQ.ref ? actQ.ref + ' — ' : '') + strip(actQ.p || '').slice(0, 120))}`
      : 'Di chuột vào từng hạt để xem nhanh đề · Bấm để mở đề + hình + lời giải ở bên trái.';
    const viewSw = `<div class="we-view-sw" role="group" aria-label="Chế độ xem kho"><button type="button" class="${WE_VIEW === 'balls' ? 'on' : ''}" data-a="we-bank-view" data-v="balls" title="Xem dạng hạt">●</button><button type="button" class="${WE_VIEW === 'list' ? 'on' : ''}" data-a="we-bank-view" data-v="list" title="Xem dạng danh sách + BTVN nhanh">☰</button></div>`;
    return `<aside class="we-bank-pane${ch15Bank ? ' ch15-clean-bank' : ''}">
      <div class="we-bp-hd"><b>🎯 Kho tương tự</b><button type="button" class="we-qball is-star${!activeQid ? ' is-on' : ''}" data-a="we-bank-reset" title="Mở Ví dụ mẫu chuẩn">★ Mẫu</button><span class="chip">${patLbl} · ${data.all.length}</span>${viewSw}</div>
      ${srcBtns}${lvTabs}${rows}
      ${ch15Bank ? '' : `<div class="we-bp-legend"><span><i class="is-gen"></i>Tự sinh</span>${data.counts.book ? '<span><i class="is-book"></i>Sách</span>' : ''}${data.counts.pp ? '<span><i class="is-pp"></i>Past paper</span>' : ''}<span>● Xanh: BTVN</span></div>`}
      <div class="we-bp-prev" id="weBpPrev">${prevDefault}</div>
      <div class="acts"><button type="button" class="btn sm" data-a="we-bank-next">↻ Ví dụ kế tiếp</button><span class="sp"></span><button type="button" class="btn sm pri" data-a="fm-practice" data-v="${esc(pid)}">→ Cho HS luyện dạng này</button></div>
    </aside>`;
  }
  function weHtml(T) {
    const tabs = T.tabs, wi = Math.min(S.wi[T.code] || 0, tabs.length - 1), tb = tabs[wi], we = tb.we, n = we.st.length, key = T.code + '|' + wi;
    const chips = tabs.length > 1 ? `<div class="learnbar">${tabs.map((x, i) => `<button class="lv pg${i === wi ? ' on' : ''}" data-a="wchip" data-v="${i}">${x.l}</button>`).join('')}</div>` : '';
    const wb = WE_BANK[T.code], bq = wb ? allQs(T).find((x) => x.id === wb.qid) : null;
    const { fms, vars, vi } = activeFmsOf(tb, T.code, wi);
    const hasFms = fms.length > 0;
    const fi = hasFms ? (bq ? Math.max(0, wb.fmKey ? fms.findIndex((x) => x.key === wb.fmKey) : fms.findIndex((x) => (x.pat || x.key) === wb.pat)) : Math.min((S.fmSel && S.fmSel[key]) || 0, fms.length - 1)) : 0;
    const f = hasFms ? fms[fi] : null;
    const patKey = (bq && wb.pat) || (f ? (f.pat || f.key) : (patternsOf(T).some((p) => p.id === tb.id) ? tb.id : 'all'));
    const fmSwitch = hasFms
      ? fmSegHtml(fms, fi, 'we-fm-pick', false)
      : (tb.fm ? `<div class="fm-box">${tb.fm}</div>` : '');
    const solOpen = WE_SOL[T.code] !== false;

    let qhExtra = '', qLeftHtml = '', qRightHtml = '', stepsArr = [], stepK = 1, ansHtml = '';
    if (bq) {
      const srcTag = bq.src === 'gen' ? '<span class="chip gen">Sinh tự động</span>' : `<span class="chip book">${bq.src === 'pp' ? 'Past paper' : 'Sách'}${bq.ref ? ' · ' + esc(bq.ref) : ''}</span>`;
      const hwOn = S.hw.some((x) => x.id === bq.id);
      qhExtra = `${isCh15Type(T) ? '' : `<span class="chip">${lvOf(bq)}</span>`}${srcTag}<button type="button" class="mini-b${hwOn ? ' on' : ''}" data-a="we-hw-toggle" data-v="${esc(bq.id)}">${hwOn ? '✓ trong BTVN' : '+ BTVN'}</button>`;
      qLeftHtml = `<div class="we-bank-meta"><span>Ví dụ từ kho #${wb.idx + 1}/${wb.total}</span></div><div class="prompt">${bq.p}</div>${(bq.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}`;
      const bFig = bq.fig || bq.solFig || '';
      qRightHtml = bFig ? `<div class="qfig">${bFig}</div>` : '';
      stepsArr = bq.steps || [];
      stepK = Math.min(wb.k || 1, Math.max(1, stepsArr.length));
      ansHtml = bq.ans || esc((bq.keys || [])[0] || '');
    } else if (f) {
      const figSvg = f.weFig || we.f;
      qLeftHtml = `<div class="prompt">${we.q}</div><div class="fm-focus-row" style="margin-top:6px"><span class="fm-focus-lbl">Key facts</span><span>${f.weNote}</span></div>`;
      qRightHtml = figSvg ? `<div class="svgfig" data-k="99" data-fm="${esc(f.key)}"><div class="fm-fig-badge">${esc(f.tag)} · ${f.eq}</div>${figSvg}</div>` : '';
      stepsArr = curatedFmSteps(f);
      const skKey = key + '|' + fi;
      stepK = Math.min(WE_STEP[skKey] != null ? WE_STEP[skKey] : stepsArr.length, Math.max(1, stepsArr.length));
      ansHtml = f.weAns || f.weCalc;
    } else {
      qLeftHtml = `<div class="prompt">${we.q}</div>`;
      qRightHtml = we.f ? `<div class="svgfig" data-k="${Math.min(S.we[key] || 1, Math.max(1, n))}">${we.f}</div>` : '';
      stepsArr = we.st || [];
      stepK = Math.min(S.we[key] || 1, Math.max(1, n));
      ansHtml = we.a;
    }

    const sn = stepsArr.length;
    const stepBtns = solOpen && sn > 1
      ? `<button type="button" class="mini-b" data-a="we-prev" ${stepK <= 1 ? 'disabled' : ''}>‹ Trước</button><button type="button" class="mini-b" data-a="we-next" ${stepK >= sn ? 'disabled' : ''}>Tiếp ›</button><button type="button" class="mini-b" data-a="we-all" ${stepK >= sn ? 'disabled' : ''}>Hiện hết</button>`
      : '';
    const solBody = solOpen
      ? `${sn ? stepsHtml(stepsArr, stepK) : ''}
        ${stepK >= sn ? `<div class="fb ok" style="margin-top:6px">Đáp án: ${ansHtml}</div>` : ''}`
      : '<div class="hint">Lời giải đang ẩn — bấm <b>Show solution</b> để hiện từng bước giải & đáp án.</div>';

    const leftCol = `<div class="q">
      <div class="qh"><span class="chip we">Worked example</span><span>${tb.l}</span>${qhExtra}${fmVarsHtml(vars, vi, 'we-fm-var', false)}</div>
      ${fmSwitch}
      <div class="we-qtop${qRightHtml ? '' : ' no-fig'}"><div class="we-qleft">${qLeftHtml}</div>${qRightHtml}</div>
      <div class="we-sol">
        <div class="we-sol-hd"><b>💡 Lời giải (Solution)</b><div class="we-sol-acts">${stepBtns}<button type="button" class="btn sm" data-a="we-sol-toggle">${solOpen ? 'Ẩn lời giải' : '👁 Show solution'}</button></div></div>
        ${solBody}
      </div>
    </div>`;
    const rightCol = relatedBeadsHtml(T, patKey, bq ? bq.id : '', 'we');
    return `${chips}<div class="we-grid">${leftCol}${rightCol}</div>`;
  }

  // ---------- Hint từng bước ----------
  function evalRow(st, j, str) {
    const r = st.rows[j]; if (!r || r.v === undefined) return null;
    const t = String(str || '').trim(); if (!t) return null;
    if (r.opts) return t === r.v;
    try { return G.sameVal(t, r.v, r.tol || 0) === true; } catch (e) { return false; }
  }
  const stepOk = (st, vals) => st.rows.every((r, j) => r.v === undefined || evalRow(st, j, vals[j]) === true);
  const hasBlank = (st) => st.rows.some((r) => r.v !== undefined);
  function hintStepsOnlyHtml(q, cc) {
    cc = cc || cur;
    let h = '';
    for (let i = 0; i < cc.hints; i++) {
      const st = q.hint[i], hs = cc.hs[i] || { vals: [], ok: false, shown: false }, okStep = hs.ok || !hasBlank(st);
      const bl = st.rows.map((r, j) => {
        if (r.v === undefined) return `<div class="srow"><b>${r.k}</b>${r.s || ''}</div>`;
        const t = (hs.vals[j] || '').trim(), e = t ? evalRow(st, j, t) : null;
        if (r.opts) return `<span class="bl"><label>${r.k}</label><span class="seg">${r.opts.map((o) => `<button type="button" class="${t === o ? (e ? 'ok' : 'bad') : ''}" data-a="pick" data-h="${i}" data-b="${j}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</span></span>`;
        return `<span class="bl"><label>${r.k}</label>${r.lhs ? `<span class="m">${r.lhs}</span> =` : ''}<input data-h="${i}" data-b="${j}" autocomplete="off" spellcheck="false" value="${esc(hs.vals[j] || '')}" class="${e === true ? 'ok' : e === false ? 'bad' : ''}"></span>`;
      }).join('');
      h += `<div class="hs${okStep ? ' done' : ''}" data-i="${i}"><div class="hn">Hint ${i + 1}<span class="tick">${okStep && hasBlank(st) ? ' ✓' : ''}</span></div><div class="say">${st.say}</div><div class="bls">${bl}${hasBlank(st) ? `<button class="btn sm" data-a="hshow" data-v="${i}" ${hs.ok ? 'disabled' : ''}>Hiện đáp án</button>` : ''}</div></div>`;
    }
    return h;
  }
  function hintHtml(q, cc) {
    cc = cc || cur;
    if (cc.sol || cc.solPeek) return `<h3>Lời giải</h3><div class="fb ok">Đáp án: ${q.ans || ''}</div>${q.solFig ? `<div class="qfig" style="margin:8px auto;max-width:290px">${q.solFig}</div>` : ''}${stepsHtml(q.steps || [])}`;
    if (!cc.hints) return '<div class="sidehint is-compact">💡 Bấm <b>Hint</b> để xem gợi ý từng bước.</div>';
    return '<h3>Gợi ý từng bước</h3>' + hintStepsOnlyHtml(q, cc);
  }
  function pracBelowHtml(q, cc) {
    cc = cc || cur;
    const nh = (q.hint || []).length;
    const showHints = cc.hints > 0 && cc.hintsOpen !== false;
    const showSol = !!((cc.sol && cc.solOpen !== false) || cc.solPeek);
    if (!showHints && !showSol) return '';
    const hBlk = showHints ? `<section class="prac-hints" aria-label="Gợi ý từng bước">
      <div class="prac-below-hd"><span>💡 Gợi ý từng bước (${cc.hints}/${nh})</span><div class="prac-below-acts">${cc.hints < nh ? `<button type="button" class="mini-b" data-a="hint">+ Hint ${cc.hints + 1}</button>` : ''}<button type="button" class="mini-b" data-a="hint-hide">Ẩn gợi ý</button></div></div>
      <div class="prac-hints-grid">${hintStepsOnlyHtml(q, cc)}</div>
    </section>` : '';
    const sBlk = showSol ? `<section class="prac-sol" aria-label="Lời giải chi tiết">
      <div class="prac-below-hd"><span>✅ Lời giải chi tiết (Solution)</span><div class="prac-below-acts"><button type="button" class="mini-b" data-a="sol-toggle">Ẩn lời giải</button></div></div>
      <div class="fb ok" style="margin:0 0 6px">Đáp án: ${q.ans || ''}</div>
      ${q.solFig ? `<div class="qfig" style="margin:6px auto;max-width:290px">${q.solFig}</div>` : ''}
      ${stepsHtml(q.steps || [])}
    </section>` : '';
    return `<div class="prac-below">${hBlk}${sBlk}</div>`;
  }

  // ---------- thẻ câu hỏi (Bug 3: Exam MCQ .picked + không lộ o.why) ----------
  const SYM = { ineq: ['≤', '≥', '<', '>'], ineq_set: ['≤', '≥', '<', '>', ','], expr_sq: ['²', '(', ')'], expr_fac: ['²', '(', ')'], roots_expr: ['±', '√(', '²'], expr_alg: ['√(', '²', '³'], expr_rat: ['²', '³', '(', ')'], expr_trig: ['√(', '²', '°', 'sin(', 'cos(', 'tan('], seq_list: [',', '°', '√('], labels: ['√', '/'] };
  const MATH_KB_SYMS = ['±', '√(', '∛(', '²', '³', 'π', '°', '/', '≤', '≥', '<', '>', '(', ')'];
  function symsForQ(q) {
    const m = (q && q.mode) || 'pair';
    let syms = SYM[m];
    const qp = (((q && q.p) || '') + ' ' + ((q && q.placeholder) || '')).replace(/<[^>]+>/g, '').toLowerCase();
    if (m === 'roots_expr' && !/surd|exact|±|√/.test(qp)) syms = null;
    if (syms && m === 'seq_list') {
      const keyNum = (q.keys || []).some((k) => /\d/.test(String(k)));
      syms = syms.filter((s) => (s === '°' ? (keyNum && /°|deg|angle|bearing|360/.test(qp)) : (s === '√(' ? /surd|exact|√/.test(qp) : true)));
      if (syms.length <= 1) syms = null;
    }
    if (m === 'labels' && !/sin|cos|tan|surd|exact|√/.test(qp + ' ' + ((q && q.labels) || []).join(' ').toLowerCase())) syms = null;
    return syms;
  }
  function mathKbBarHtml(open, syms, extraAttr) {
    if (!open && (!syms || !syms.length)) return '';
    const list = open ? [...new Set([...(syms || []), ...MATH_KB_SYMS])] : syms;
    return `<div class="insb${open ? ' math-kb' : ''}"><span>${open ? 'Ký hiệu IGCSE:' : 'Chèn nhanh:'}</span>${list.map((s) => `<button type="button" data-a="ins" data-v="${esc(s)}"${extraAttr || ''}>${esc(s)}</button>`).join('')}</div>`;
  }
  const kbToggleBtnHtml = () => `<button type="button" class="insb-toggle${MATH_KB_OPEN ? ' on' : ''}" data-a="math-kb-toggle" aria-expanded="${MATH_KB_OPEN}" title="Bật/tắt bảng ký hiệu toán học IGCSE (√, ∛, ±, π, °, ², ³…)">⌨</button>`;
  const mcqWrapCls = (opts) => {
    if (!opts || opts.length < 2) return 'mcq-list';
    const hasFig = opts.some((o) => /<(svg|img)\b/i.test((o.lead || '') + (o.body || '')));
    if (hasFig) return 'mcq-grid is-fig';
    const maxLen = Math.max(...opts.map((o) => strip((o.lead || '') + (o.body || '')).length));
    return maxLen <= 90 ? 'mcq-grid' : 'mcq-list';
  };
  const cleanFieldLbl = (lb) => String(lb || '?').replace(/\s*=\s*$/, '').trim() || '?';
  function hsMultiInputsHtml(q, vals, attrName, qidVal) {
    const m = q.mode || 'pair', cnt = nIn(q), qidAttr = `data-${attrName}="${esc(qidVal)}"`;
    const arr = Array.isArray(vals) ? vals : [];
    if (m === 'coord' && cnt === 2) {
      return `<span class="ig">( <input type="text" class="qinp" ${qidAttr} data-idx="0" value="${esc(arr[0] || '')}" placeholder="x" autocomplete="off" spellcheck="false"> , <input type="text" class="qinp" ${qidAttr} data-idx="1" value="${esc(arr[1] || '')}" placeholder="y" autocomplete="off" spellcheck="false"> )</span>`;
    }
    if (cnt === 1) {
      return `<span class="ig">${q.prefix ? `<span>${q.prefix}</span>` : ''}<input type="text" class="qinp" ${qidAttr} data-idx="0" value="${esc(arr[0] || '')}" placeholder="${esc(q.placeholder || 'Nhập đáp án')}" autocomplete="off" spellcheck="false">${q.suffix ? `<span>${esc(q.suffix)}</span>` : ''}</span>`;
    }
    const lbls = q.labels || q.vars || ['x', 'y'];
    return Array.from({ length: cnt }, (_, j) => `<span class="ig"><span>${esc(cleanFieldLbl(lbls[j]))} =</span><input type="text" class="qinp" ${qidAttr} data-idx="${j}" value="${esc(arr[j] || '')}" placeholder="?" autocomplete="off" spellcheck="false"></span>`).join('');
  }
  function inputsHtml(q, ro) {
    const m = q.mode || 'pair', bad = cur.fb && cur.fb.k === 'bad';
    const inEx = (!!EX && ROLE === 'gv') || (ROLE === 'hs' && !!HS.exam);
    const mk = (i, ph, wide) => {
      const f = cur.fields[i], cls = f === true ? 'ok' : (bad && f === false ? 'bad' : '');
      return `<input type="text" class="qinp${wide ? ' wide' : ''} ${cls}" data-qi="${i}" value="${esc(cur.vals[i] || '')}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false" ${cur.ok || ro ? 'readonly disabled' : ''}>`;
    };
    if (m === 'mcq') {
      return `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => {
        const sel = cur.pick === o.id || cur.wrong.includes(o.id);
        const cls = inEx
          ? (cur.pick === o.id ? 'picked' : '')
          : (o.id === cur.pick && cur.ok ? 'ok' : (cur.wrong.includes(o.id) ? 'bad' : ''));
        const showWhy = !inEx && sel && o.why;
        return `<div class="mcq-item"><button type="button" class="opt ${cls}" data-a="opt" data-v="${esc(o.id)}"${ro ? ' disabled' : ''}><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button>${showWhy ? `<div class="why">${o.why}</div>` : ''}</div>`;
      }).join('')}</div>`;
    }
    if (m === 'open' || m === 'draw') {
      if (inEx) {
        return `<div class="selfbox">${m === 'draw' ? 'Câu vẽ trong bài thi: làm trên giấy rồi chọn trạng thái bên dưới (sẽ đối chiếu khi nộp bài).' : 'Câu mở trong bài thi: làm vào vở rồi chọn trạng thái bên dưới.'}</div><div class="acts"><button class="btn${cur.pick === 'ok' ? ' picked' : ''}" data-a="self-ok"${ro ? ' disabled' : ''}>✓ Đã làm xong</button><button class="btn${cur.pick === 'bad' ? ' picked' : ''}" data-a="self-bad"${ro ? ' disabled' : ''}>✗ Chưa chắc / làm chưa xong</button></div>`;
      }
      const openMsg = ROLE === 'gv'
        ? (m === 'draw' ? 'Câu vẽ (tự luận): học sinh vẽ trên giấy hoặc bảng, đối chiếu lời giải mẫu rồi chấm.' : 'Câu mở (tự luận): học sinh trả lời miệng hoặc làm vào vở, đối chiếu lời giải mẫu rồi chấm.')
        : (m === 'draw' ? 'Câu vẽ: làm trên giấy hoặc bảng, rồi xem lời giải mẫu để tự chấm.' : 'Câu mở: làm vào vở, rồi xem lời giải mẫu để tự chấm.');
      const okLbl = ROLE === 'gv' ? '✓ HS làm đúng' : '✓ Tôi làm đúng';
      const badLbl = ROLE === 'gv' ? '✗ HS chưa đúng' : '✗ Chưa đúng';
      return `<div class="selfbox">${openMsg}</div>${ro ? '' : `<div class="acts"><button class="btn ok" data-a="self-ok" ${cur.ok ? 'disabled' : ''}>${okLbl}</button><button class="btn" data-a="self-bad" ${cur.ok ? 'disabled' : ''}>${badLbl}</button></div>`}`;
    }
    let inner;
    if (m === 'coord') inner = `<span class="ig">(${mk(0, 'x')} , ${mk(1, 'y')})</span>`;
    else if (m === 'single') inner = `<span class="ig">${q.prefix ? `<span>${q.prefix}</span>` : ''}${mk(0, '?')}${q.suffix ? `<span>${esc(q.suffix)}</span>` : ''}</span>`;
    else if (nIn(q) === 1) inner = `<span class="ig">${q.prefix ? `<span>${q.prefix}</span>` : ''}${mk(0, q.placeholder || (m === 'equation' ? 'Write equation' : 'Type answer'), m !== 'num_range')}${q.suffix ? `<span>${esc(q.suffix)}</span>` : ''}</span>`;
    else if (q.labels) inner = q.labels.map((lb, i) => `<span class="ig"><span>${esc(lb)}</span>${mk(i, '?')}</span>`).join('');
    else if (m === 'unordered_pair') { const cv = q.vars && q.vars.length === 2 && q.vars[0] !== 'x'; inner = `<span class="ig">${cv ? `<var class="mv">${esc(q.vars[0])}</var> =` : '<var class="mv">x</var><sub>1</sub> ='}${mk(0, '?')}</span><span class="ig">${cv ? `<var class="mv">${esc(q.vars[1])}</var> =` : '<var class="mv">x</var><sub>2</sub> ='}${mk(1, '?')}</span>`; }
    else { const [a, b] = q.vars || ['x', 'y']; inner = `<span class="ig"><var class="mv">${esc(a)}</var> = ${mk(0, '?')}</span><span class="ig"><var class="mv">${esc(b)}</var> = ${mk(1, '?')}</span>`; }
    const syms = symsForQ(q), active = !cur.ok && !ro;
    const kbBtn = active ? kbToggleBtnHtml() : '';
    const sb = active ? mathKbBarHtml(MATH_KB_OPEN, syms) : '';
    return `<div class="ans${m === 'labels' ? ' is-labels' : ''}">${inner}${kbBtn}</div>${sb}`;
  }

  function practiseParts(T) {
    const lvs = levelsOf(T), lv = curLevel(T), q = cur ? cur.q : null;
    const sf = effSrcOf(T);
    const allT = allQs(T);
    const cntBook = allT.filter((x) => x.src === 'book').length;
    const cntPp = allT.filter((x) => x.src === 'pp').length;
    const cntGen = allT.filter((x) => (x.src || 'gen') === 'gen').length;
    const chips = lvs.map((l) => {
      const totL = sf === 'all' ? poolOf(T, l).length : filteredPoolOf(T, l).length;
      const seenL = sf === 'all'
        ? seenLv(T.code, l)
        : new Set(S.log.filter((e) => e.code === T.code && e.level === l && !e.exam && (e.src || 'gen') === sf).map((e) => e.id)).size;
      const dnL = done(T.code, l), skL = skippedLv(T.code, l);
      const tip = `${S.adapt ? 'Đang bật tự chọn câu kế · ' : ''}${l} · Đã qua ${seenL}/${totL} câu (làm/xem giải: ${dnL}${skL ? `, bỏ qua: ${skL}` : ''})`;
      const lbl = l === 'Medium' ? 'Med' : l;
      const cntTxt = seenL > 0 ? `${seenL}/${totL}` : `${totL}`;
      return `<button class="lv ${l}${l === lv ? ' on' : ''}" data-a="level" data-v="${l}" ${totL ? '' : 'disabled'} title="${esc(tip)}">${lbl}<small>${cntTxt}</small></button>`;
    }).join('');
    const srcMetaMap = {
      all: { lbl: 'Nguồn', cls: '' },
      book: { lbl: `📖 Sách ${cntBook}`, cls: 'on is-book' },
      pp: { lbl: `📝 Đề thi ${cntPp}`, cls: 'on is-pp' },
      gen: { lbl: `Tự sinh ${cntGen}`, cls: 'on is-gen' },
    };
    const sm0 = srcMetaMap[sf] || srcMetaMap.all;
    const srcBtns = (cntBook > 0 || cntPp > 0) ? `<div class="src-wrap">
      <button type="button" class="src-btn ${sm0.cls}" data-a="src-pop-toggle" aria-expanded="${SRC_OPEN}" title="Lọc nguồn câu hỏi (Sách / Đề thi / Tự sinh)">${sm0.lbl} ▾</button>
      ${SRC_OPEN ? `<div class="src-pop" role="menu">
        <button type="button" class="src-opt${sf === 'all' ? ' on' : ''}" data-a="src-filter" data-v="all"><span>Tất cả nguồn</span><small>${allT.length}</small></button>
        ${cntBook ? `<button type="button" class="src-opt${sf === 'book' ? ' on' : ''}" data-a="src-filter" data-v="book"><span>📖 Sách Morrison</span><small>${cntBook}</small></button>` : ''}
        ${cntPp ? `<button type="button" class="src-opt${sf === 'pp' ? ' on' : ''}" data-a="src-filter" data-v="pp"><span>📝 Đề thi 0580</span><small>${cntPp}</small></button>` : ''}
        ${cntGen ? `<button type="button" class="src-opt${sf === 'gen' ? ' on' : ''}" data-a="src-filter" data-v="gen"><span>Tự sinh</span><small>${cntGen}</small></button>` : ''}
      </div>` : ''}
    </div>` : '';
    const ch15 = isCh15BeadFlow(T);
    const ch15Steps = ch15 ? ch15StepsOf(T) : [];
    const ch15Idx = ch15 ? ((cur && cur.c15Idx != null && cur.c15Idx < ch15Steps.length) ? cur.c15Idx : ch15IdxOf(T, ch15Steps)) : 0;
    const ch15Track = ch15 && ch15Steps.length ? `<div class="c15-track" role="group" aria-label="Các dạng bài theo mạch">${ch15Steps.map((st, idx) => {
      const stStat = C15_STAT[T.code + '|' + st.id];
      const stCls = stStat === 'done' ? ' done' : stStat === 'bad' ? ' bad' : '';
      const cntF = ch15StepQs(T, st, false).length;
      const cnt = cntF || ch15StepQs(T, st, true).length;
      return `<button type="button" class="c15-bead${stCls}${idx === ch15Idx ? ' on' : ''}" data-a="c15-step" data-v="${idx}" title="${esc(strip(st.label))} (${cnt} câu) · Bấm để chuyển sang dạng này"><span class="c15-num">${idx + 1}</span><span>${st.label}</span><small class="c15-cnt">${cnt}</small></button>`;
    }).join('')}</div>` : '';
    const sugg = ch15 ? null : suggestion();
    const sg = sugg ? `<div class="sugg"><span>${sugg.t}</span><button class="btn sm pri" data-a="sugg-go" data-v="${esc(sugg.to)}" data-s="${esc(sugg.sec || '')}" data-d="${sugg.dir}">${sugg.dir === 'up' ? 'Lên' : sugg.dir === 'down' ? 'Xuống' : ''} ${sugg.dir === 'next' ? sugg.label : esc(sugg.to) + ' ›'}</button><button class="btn sm" data-a="sugg-x">Ở lại</button></div>` : '';
    const tools = `<div class="levels">${ch15Track || `<div class="lv-seg" role="group" aria-label="Mức độ">${chips}</div>`}${srcBtns}${sg}</div>`;
    if (!q) return { tools, body: '<div class="empty">Dạng này chưa có câu luyện.</div>' };
    const nq = S.log.length + 1, nh = (q.hint || []).length, m = q.mode || 'pair';
    const fb = cur.fb
      ? ((ROLE === 'gv' && !EX && !ch15 && cur.ok && !cur.sol && cur.fb.k === 'ok')
        ? `<div class="fb ok c15-coach-hd"><span>${cur.fb.t}</span><span class="c15-coach-acts">${cur.okTypo ? '<button type="button" class="fb-quiet-link" data-a="undo-ok-typo">↩ Hoàn tác</button>' : ''}<button type="button" class="fb-quiet-link is-warn" data-a="mark-bad-work" title="Đáp số đúng nhưng trình bày / cách làm sai — chuyển thành Sai">⚠ Sai cách làm</button></span></div>`
        : (ROLE === 'gv' && !EX && !cur.ok && !cur.badWork && cur.fb.k === 'bad')
          ? `<div class="fb bad c15-coach-hd"><span>${cur.fb.t}</span><button type="button" class="fb-quiet-link is-ok" data-a="mark-ok-typo" title="Học sinh làm đúng bản chất, chỉ bấm nhầm / lệch làm tròn — công nhận Đúng tại chỗ và báo sang màn hình HS">✓ Công nhận Đúng (nhầm đáp số)</button></div>`
          : `<div class="fb ${cur.fb.k}">${cur.fb.t}</div>`)
      : '';
    const dg = (cur.diag && !cur.badWork) ? `<div class="diag">🔎 Chẩn đoán: ${esc(cur.diag)} ${cur.hints === 0 ? '<button class="btn sm" data-a="hint">Mở Hint 1</button>' : ''}</div>` : '';
    const why = cur.why && S.adapt ? `<div class="why-chip">🤖 Tự chọn: ${esc(cur.why)}</div>` : '';
    const st = statsOf(q.id);
    const calVal = S.cal[q.id];
    const calTitle = st.n ? `Dữ liệu: ${st.first}/${st.n} đúng lần 1 · Bấm để hiệu chỉnh độ khó` : 'Hiệu chỉnh độ khó câu này (quá dễ / quá khó)';
    const calib = `<div class="cal-wrap">
      <button type="button" class="cal-btn${calVal ? ' on' : ''}${ch15 && !calVal ? ' is-subtle' : ''}" data-a="cal-pop-toggle" aria-expanded="${CAL_OPEN}" title="${esc(calTitle)}">🎚${calVal === -1 ? ' Quá dễ' : calVal === 1 ? ' Quá khó' : ''}</button>
      ${CAL_OPEN ? `<div class="cal-pop" role="menu">
        <button type="button" class="src-opt${calVal === -1 ? ' on' : ''}" data-a="cal" data-v="-1"><span>Quá dễ so với mức</span>${calVal === -1 ? '<small>✓</small>' : ''}</button>
        <button type="button" class="src-opt${calVal === 1 ? ' on' : ''}" data-a="cal" data-v="1"><span>Quá khó so với mức</span>${calVal === 1 ? '<small>✓</small>' : ''}</button>
      </div>` : ''}
    </div>`;
    const hwOn = S.hw.some((x) => x.id === q.id);
    const hwb = `<button class="mini-b${hwOn ? ' on' : ''}" data-a="hw-toggle" title="Thêm / bỏ câu này khỏi BTVN">${hwOn ? '✓ BTVN' : '+ BTVN'}</button>`;
    const src = (q.src === 'book' || q.src === 'pp') ? `<span class="chip${ch15 ? '' : ' book'}">${q.src === 'pp' ? 'Past paper' : 'Sách'}${q.ref ? ' · ' + esc(q.ref) : ''}</span>` : '';
    const prevBtn = Q_HIST_POS > 0 ? '<button type="button" class="btn icon-btn" data-a="prev-q" title="Quay lại câu hỏi trước đó">‹</button>' : '';
    const pats = patternsOf(T), ep = effPatOf(T);
    const curStep = ch15 ? ch15Steps[ch15Idx] : null;
    const curStepCnt = curStep ? (ch15StepQs(T, curStep, false).length || ch15StepQs(T, curStep, true).length) : 0;
    const ch15Wrong = ch15 && cur && !cur.ok && (cur.attempts > 0 || cur.sol);
    const oralBtn = (!EX && ROLE === 'gv' && !cur.done && !['open', 'draw'].includes(m)) ? '<button type="button" class="btn ok-soft" data-a="oral-ok" title="Học sinh đã làm đúng (trả lời miệng / làm vở / bảng) — chấm ĐÚNG vào sổ và qua câu kế">✓ Chấm đúng ›</button>' : '';
    const samePatBtn = ((ch15 && curStepCnt >= 2) || (!ch15 && pats.length >= 2)) ? `<button type="button" class="btn${ch15Wrong ? ' drill-hot' : ''}" data-a="same-pat-next" title="Lấy câu mới cùng dạng này từ kho">↻ Cùng dạng</button>` : '';
    const prevStepIdx = (ch15 && ch15Steps.length >= 2) ? (ch15Idx - 1 + ch15Steps.length) % ch15Steps.length : -1;
    const prevStepBtn = prevStepIdx >= 0 ? `<button type="button" class="btn" data-a="c15-prev-step" title="Quay lại dạng trước: Dạng ${prevStepIdx + 1} · ${esc(strip(ch15Steps[prevStepIdx].label))}">‹ Dạng trước</button>` : '';
    const nextBtn = ch15
      ? (cur.done ? '<button class="btn pri" data-a="next" title="Chuyển sang dạng kế tiếp">Dạng khác ›</button>' : '<button class="btn" data-a="skip" title="Chuyển sang dạng kế tiếp">Dạng khác ›</button>')
      : (cur.done ? '<button class="btn pri" data-a="next">Next ›</button>' : '<button class="btn" data-a="skip">Bỏ qua ›</button>');
    const hasChk = !['mcq', 'open', 'draw'].includes(m);
    const sw = ch15 ? (CH15_SIDE_OPEN ? Math.max(280, S.sw || 300) : 56) : (S.sw == null ? 56 : S.sw), mini = sw < 120 && innerWidth >= 900;
    const patBar = (!ch15 && pats.length >= 2) ? (() => {
      const curAll = allT.filter((x) => sf === 'all' || (x.src || 'gen') === sf);
      const btns = pats.map((pt) => {
        const cnt = curAll.filter((x) => qMatchesPat(T, x, pt.id)).length;
        return `<button type="button" class="pat-p${pt.cls ? ' ' + pt.cls : ''}${ep === pt.id ? ' on' : ''}" data-a="pat-filter" data-v="${esc(pt.id)}" ${cnt ? '' : 'disabled'} title="Bấm để lọc hoặc lấy câu mới dạng ${esc(strip(pt.l))}">${pt.l}<small>${cnt}</small></button>`;
      }).join('');
      const bankPill = allT.length >= 2 ? `<button type="button" class="pat-p is-bank${!mini ? ' is-bank-open' : ''}" data-a="open-side-bank" title="Mở/đóng ngăn Kho hạt câu tương tự ở bên phải">🎯 Kho hạt<small>${curAll.length}</small></button>` : '';
      return `<div class="pat-bar"><span class="pat-lbl">Dạng:</span><button type="button" class="pat-p${ep === 'all' ? ' on' : ''}" data-a="pat-filter" data-v="all">Tất cả<small>${curAll.length}</small></button>${btns}${bankPill}</div>`;
    })() : '';
    const howIn = (((ch15 ? ch15Steps.length < 2 : pats.length < 2)) && T.how) ? `<div class="how-inline">${T.how}</div>` : '';
    const hasFig = !!(q.fig || (cur.ok && q.solFig));
    const showLvChip = !ch15 && (!!EX || lvOf(q) !== lv);
    const qHead = S.sessionLive ? `<b>Câu ${nq} của buổi</b>` : '';
    const solActive = !!((cur.sol && cur.solOpen !== false) || cur.solPeek);
    const hintDis = nh === 0 || (cur.hints >= nh && cur.hintsOpen !== false);
    const prepCurActive = (cur && !cur._logged && (cur.attempts || cur.hints || cur.sol || cur.selfGraded)) ? 1 : 0;
    const prepCnt = (!S.sessionLive && ROLE === 'gv' && !EX) ? (PREP_LOG.length + prepCurActive) : 0;
    const prepRescue = prepCnt > 0 ? `<div class="prep-rescue"><span>⚠️ Chưa ấn <b>Vào buổi</b>: <b>${prepCnt} câu</b> vừa chấm đang ở chế độ nháp (chưa lưu hồ sơ HS).</span><button type="button" class="btn sm pri" data-a="session-start-adopt">▶ Vào buổi & ghi nhận luôn (${prepCnt} câu)</button></div>` : '';
    const sidePat = (ch15 && curStep && (curStep.kind === 'pat' || curStep.kind === 'tab')) ? curStep.id : (ep !== 'all' ? ep : patOfQ(T, q));
    const ch15ResMap = ch15 ? qResultMapOf(T) : null;
    const ch15WrongCnt = (ch15 && curStep) ? ch15StepQs(T, curStep, false).filter((x) => ch15ResMap[x.id] === 'bad').length : 0;
    const miniLbl = ch15 ? `Kho dạng này (${curStepCnt || allT.length})${ch15WrongCnt ? ' · ✗ ' + ch15WrongCnt + ' sai' : ''}` : `Kho hạt (${allT.length})`;
    const badWorkFb = (cur.badWork && !cur.ok)
      ? `<div class="fb bad c15-coach"><div class="c15-coach-hd"><b>⚠ Đã chấm lại: Đáp số đúng nhưng sai cách làm</b><button type="button" class="fb-quiet-link" data-a="undo-bad-work">↩ Hoàn tác (vẫn tính Đúng)</button></div><div class="c15-coach-acts">${samePatBtn ? '<button type="button" class="btn sm pri" data-a="same-pat-next">↻ Ra câu mới cùng dạng</button>' : ''}${ch15 && ch15Steps.length >= 2 ? '<button type="button" class="btn sm" data-a="skip">Dạng khác ›</button>' : ''}</div></div>`
      : '';
    const coachOkFb = (ch15 && cur.fb && cur.fb.k === 'ok' && cur.ok && !cur.sol)
      ? `<div class="fb ok c15-coach">${ch15SuccessCoachHtml(T, ch15Steps, ch15Idx, q, ch15ResMap)}</div>`
      : '';
    const hasCoachCard = !!(badWorkFb || coachOkFb);
    const fbHtml = badWorkFb || coachOkFb || fb;
    const ch15Mst = ch15 ? ch15MasteryState(T, ch15Steps) : null;
    const ch15Nx = ch15 ? nextCh15SkillOf(T) : null;
    const ch15SmartBanner = (ch15 && !EX && !hasCoachCard && C15_READY_BANNER[T.code] && ch15Nx && ch15Mst)
      ? `<div class="c15-smart-next"><span>🎯 Đã vững <b>${ch15Mst.doneBeads}/${ch15Mst.totalBeads} dạng</b> (${ch15Mst.consecOk} câu đúng liên tiếp)! Sang kỹ năng tiếp theo?</span><div class="c15-coach-acts"><button type="button" class="btn sm pri" data-a="c15-next-skill" data-s="${esc(ch15Nx.sec)}" data-v="${esc(ch15Nx.code)}">🚀 Sang ${esc(ch15Nx.sec)} · ${esc(ch15Nx.t)} ›</button><button type="button" class="mini-b" data-a="c15-dismiss-ready" title="Ở lại luyện thêm kỹ năng này">✕</button></div></div>`
      : '';
    const actsHtml = hasCoachCard
      ? `${nh > 0 ? `<button class="btn ghost-btn" data-a="hint" ${hintDis ? 'disabled' : ''}>💡 Hint (${cur.hints}/${nh})</button>` : ''}<button class="btn ghost-btn${solActive ? ' on' : ''}" data-a="sol">${solActive ? 'Ẩn lời giải' : 'Show solution'}</button><span class="sp"></span>${prevBtn}${prevStepBtn}`
      : `${hasChk ? `<button class="btn pri" data-a="check" ${cur.ok ? 'disabled' : ''}>✓ Check</button>` : ''}${oralBtn}${nh > 0 ? `<button class="btn ghost-btn" data-a="hint" ${hintDis ? 'disabled' : ''}>💡 Hint (${cur.hints}/${nh})</button>` : ''}<button class="btn ghost-btn${solActive ? ' on' : ''}" data-a="sol">${solActive ? 'Ẩn lời giải' : 'Show solution'}</button><span class="sp"></span>${prevBtn}${prevStepBtn}${samePatBtn}${nextBtn}`;
    const body = `<div class="pgrid${mini ? ' is-mini' : ''}" style="--sw:${sw}px"><div class="q-col">${prepRescue}${ch15SmartBanner}<div class="q ${secCls(S.sec)}" id="qcard"><div class="qh">${qHead}${showLvChip ? `<span class="chip ${lvOf(q)}">${lvOf(q)}</span>` : ''}${src}${cur.lap > 1 ? `<span>vòng ${cur.lap}</span>` : ''}${hwb}${calib}<span style="margin-left:auto">⏱ <span id="qt">${fmtT(cur.dur)}</span></span></div>${patBar}${howIn}${why}
        <div class="qtop${hasFig ? '' : ' no-fig'}"><div class="qleft"><div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${inputsHtml(q)}</div>${hasFig ? `<div class="qfig">${q.fig || q.solFig}</div>` : ''}</div>
        <div class="acts">${actsHtml}</div>
        ${fbHtml}${dg}</div>${pracBelowHtml(q, cur)}</div><div class="split" id="split" role="separator" aria-orientation="vertical" tabindex="0" title="Kéo để mở hoặc thu Kho hạt câu tương tự. Bấm đúp để đóng/mở."></div><aside class="side"><div class="mini" data-a="open-side">🎯 ${miniLbl} ›</div><div class="full">${allQs(T).length >= 2 ? relatedBeadsHtml(T, sidePat, q.id, 'prac') : '<div class="hint">Chưa có câu tương tự.</div>'}</div></aside></div>`;
    return { tools, body };
  }

  // ---------- BTVN, in ấn (Bug 1 & Bug 2 fixed), báo cáo ----------
  const hwList = () => S.hw.map((h) => ({ h, q: (findT(h.sec, h.code) ? allQs(findT(h.sec, h.code)).find((x) => x.id === h.id) : null) })).filter((x) => x.q);
  function hwText() {
    const L = hwList(); if (!L.length) return '';
    const head = `BÀI TẬP VỀ NHÀ · ${S.studentName || 'Học sinh'} (${new Date().toLocaleDateString('vi-VN')})\n`;
    const qs = L.map((x, i) => `${i + 1}. [${TYPE[x.h.code] ? TYPE[x.h.code].t : ''} · ${x.h.level}] ${strip(x.q.p)}${(x.q.eq || []).length ? ' ' + x.q.eq.map(strip).join(' ; ') : ''}`).join('\n');
    const ans = L.map((x, i) => `${i + 1}. ${strip(x.q.ans) || (x.q.keys || [])[0] || '—'}`).join('\n');
    return head + qs + '\n\nĐÁP ÁN (đưa sau khi học sinh làm xong)\n' + ans;
  }
  async function weakHw() {
    const missing = [...new Set(S.log.map((e) => e.sec))].filter((sec) => sec && !(window.M3P && window.M3P[sec]));
    if (missing.length) {
      hwLoading = true;
      render();
      await Promise.all(missing.map(ensureP));
      hwLoading = false;
    }
    let added = 0;
    const groups = {};
    S.log.forEach((e) => { const k = e.code + '|' + e.level; (groups[k] = groups[k] || []).push(e); });
    Object.entries(groups).forEach(([k, E]) => {
      const bad = E.filter((e) => e.sol || (!e.ok && !e.skipped) || (!e.skipped && e.attempts >= 3)).length; if (!bad) return;
      const [code, lv] = k.split('|'), tm = TYPE[code]; if (!tm) return; const T = findT(tm.sec, code); if (!T) return;
      const seen = new Set(S.log.filter((e) => e.code === code).map((e) => e.id));
      const pool = poolOf(T, lv).filter((q) => !seen.has(q.id) && !S.hw.some((h) => h.id === q.id));
      pool.slice(0, 2).forEach((q) => { S.hw.push(mkHwEntry(q.id, tm.sec, code, lv)); added++; });
    });
    toast = added ? `Đã thêm ${added} câu cho các dạng/mức em còn vướng.` : 'Chưa có dạng nào còn vướng để thêm.';
    save(); render();
  }
  function panelHw() {
    const L = hwList(), txt = hwText();
    const rows = L.map((x, i) => `<div class="hwr"><b>${i + 1}.</b> <span class="chip ${x.h.level}">${x.h.level}</span> ${esc((TYPE[x.h.code] || {}).t || '')}<div class="hwp">${esc(strip(x.q.p)).slice(0, 110)}</div><button class="ib" data-a="hw-x" data-v="${esc(x.h.id)}">✕</button></div>`).join('');
    const missingAny = !hwLoading && S.hw.length > L.length;
    if (missingAny) ensureHwPacks();
    return `<h3>📚 Bài tập về nhà (${S.hw.length})</h3><div class="hint">Bấm "+ BTVN" ở thẻ câu hỏi để thêm. Hoặc tự thêm câu cho dạng/mức em làm yếu.</div>
      <div class="acts" style="margin:8px 0"><button class="btn sm pri" data-a="hw-weak">+ Tự thêm câu cho dạng yếu</button><button class="btn sm" data-a="hw-clear" ${S.hw.length ? '' : 'disabled'}>Xóa hết</button></div>${toast ? `<div class="fb ok">${esc(toast)}</div>` : ''}
      ${hwLoading ? '<div class="empty">Đang tải đề từ các mục khác…</div>' : (rows || '<div class="empty">Chưa có câu nào.</div>')}
      ${L.length ? `<div class="acts" style="margin:8px 0"><button class="btn sm" data-a="hw-copy">Sao chép đề (gửi Zalo)</button><button class="btn sm" data-a="hw-print">In / Lưu PDF</button></div><textarea class="hwta" readonly>${esc(txt)}</textarea>` : ''}`;
  }
  async function printHW() {
    await ensureHwPacks();
    const L = hwList(); if (!L.length) return;
    let cssHref = '';
    try { cssHref = new URL('app.css', location.href).href; } catch (e) { cssHref = 'app.css'; }
    const fallbackCss = `
      :root{--ink:#0f172a;--mut:#64748b;--math:#0b1b3a;--serif:"Times New Roman",Georgia,serif;--ui:"Plus Jakarta Sans","Segoe UI",system-ui,sans-serif}
      var.mv{font-family:var(--serif);font-style:italic;font-weight:400}
      sub,sup{font-size:.72em;line-height:0;position:relative;vertical-align:baseline;font-style:normal}
      sup{top:-.42em}sub{bottom:-.22em}
      .fr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 2px;line-height:1.05;font-size:.88em;white-space:nowrap}
      .frn,.fn{padding:0 3px 1px;border-bottom:1.5px solid currentColor;text-align:center}
      .frd,.fd{padding:2px 3px 0;text-align:center}
      .rt{display:inline-flex;align-items:flex-start;white-space:nowrap}
      .rt .rts{font-size:1.12em;line-height:1;margin-right:1px;transform:translateY(1px)}
      .rt .rad{border-top:1.4px solid currentColor;padding:0 2px 0 3px;line-height:1.25}
      .eq{font-family:var(--serif);font-size:20px;line-height:1.8;color:var(--math);padding:6px 0}
      body{padding:24px;background:#fff!important;color:var(--ink);font:15px/1.5 var(--ui)}
      .pq{margin:0 0 22px;break-inside:avoid}.meta{color:#64748b;font-size:12px}
      .line{margin-top:12px;color:#94a3b8}.pf svg{max-width:300px;height:auto}
      .pa{margin:6px 0}.pg{page-break-before:always}
    `;
    const qh = L.map((x, i) => `<div class="pq"><b>${i + 1}.</b> <span class="meta">${esc((TYPE[x.h.code] || {}).t || '')} · ${x.h.level}</span><div>${x.q.p}</div>${(x.q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${x.q.fig ? `<div class="pf">${x.q.fig}</div>` : ''}<div class="line">Đáp án: ____________________</div></div>`).join('');
    const ah = L.map((x, i) => `<div class="pa"><b>${i + 1}.</b> ${x.q.ans || esc((x.q.keys || [])[0] || '')}</div>`).join('');
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>BTVN · ${esc(S.studentName || 'Học sinh')}</title>${cssHref ? `<link rel="stylesheet" href="${esc(cssHref)}">` : ''}<style>${fallbackCss}</style></head><body><h2>Bài tập về nhà · ${esc(S.studentName || 'Học sinh')} · ${new Date().toLocaleDateString('vi-VN')}</h2>${qh}<div class="pg"><h2>Đáp án</h2>${ah}</div></body></html>`;
    const fr = document.createElement('iframe');
    fr.id = 'm3-print-frame';
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
    fr.dataset.printReady = '1';
    document.body.appendChild(fr);
    let printed = false;
    const doPrint = () => {
      if (printed) return;
      printed = true;
      try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { /* bỏ qua */ }
      setTimeout(() => { if (fr.parentNode) fr.remove(); }, 2500);
    };
    fr.onload = doPrint;
    fr.contentDocument.open(); fr.contentDocument.write(html); fr.contentDocument.close();
    setTimeout(doPrint, 500);
  }
  function reportText() {
    const L = S.log.filter((e) => !e.exam && !e.skipped && !e.unreached); if (!L.length) return '';
    const first = L.filter((e) => resOf(e) === 'first' && !e.selfGraded).length;
    const assisted = L.filter((e) => resOf(e) === 'retry' && !e.selfGraded).length;
    const selfOk = L.filter((e) => e.selfGraded && e.ok).length;
    const sol = L.filter((e) => resOf(e) === 'sol').length, hints = L.reduce((a, e) => a + e.hints, 0), dur = L.reduce((a, e) => a + e.dur, 0);
    const byCode = {}; L.forEach((e) => { (byCode[e.code] = byCode[e.code] || []).push(e); });
    const arr = Object.entries(byCode).map(([c, E]) => ({ c, n: E.length, p: E.filter((e) => resOf(e) === 'first').length / E.length, t: (TYPE[c] || {}).t || c })).filter((x) => x.n >= 1);
    const strong = arr.filter((x) => x.p >= 0.7).sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.t), weak = arr.filter((x) => x.p < 0.5).sort((a, b) => a.p - b.p).slice(0, 3).map((x) => x.t);
    const secs = [...new Set(L.map((e) => e.sec))];
    return `Buổi học ${S.studentName || 'của em'} (${new Date().toLocaleDateString('vi-VN')}): đã làm ${L.length} câu thuộc ${arr.length} dạng (mục ${secs.join(', ')}), đúng độc lập lần đầu ${first}/${L.length} câu (${Math.round(100 * first / L.length)}%)${assisted ? `, đúng sau thử/gợi ý ${assisted} câu` : ''}${selfOk ? `, tự đối chiếu đúng ${selfOk} câu` : ''}.\n` +
      (strong.length ? `Điểm mạnh: ${strong.join('; ')}.\n` : '') + (weak.length ? `Cần củng cố: ${weak.join('; ')}.\n` : '') +
      `Em dùng gợi ý ${hints} lần, xem lời giải ${sol} câu; tổng thời gian làm bài trên app khoảng ${Math.max(1, Math.round(dur / 60))} phút.\n` +
      (weak.length ? `Đề xuất: làm thêm bài tập về nhà ở các dạng "${weak[0]}"${weak[1] ? ' và "' + weak[1] + '"' : ''}, mỗi dạng 4–6 câu.` : 'Đề xuất: tiếp tục lên mức khó hơn ở buổi sau.') +
      (S.shareCommentPh !== false && S.sessionComment && S.sessionComment.trim() ? `\nNhận xét giáo viên: ${S.sessionComment.trim()}` : '');
  }

  // ---------- ôn lại & hiệu chỉnh độ khó (Bug 6 fixed) ----------
  function dueList() {
    const groups = {}; S.log.filter((e) => !e.exam).forEach((e) => { groups[e.code + '|' + e.level] = e; });
    const out = [];
    Object.entries(groups).forEach(([, e]) => {
      const bad = e.sol || (!e.ok && !e.skipped) || (!e.skipped && e.attempts >= 3); if (!bad) return;
      const age = (Date.now() - e.at) / 86400000; if (age >= 7 || S.fast) out.push({ code: e.code, sec: e.sec, level: e.level, days: S.fast ? 7 : Math.floor(age) });
    });
    return out;
  }
  function findQInLoadedPacks(id) {
    const packs = window.M3P || {};
    for (const sec of Object.keys(packs)) {
      const P = packs[sec]; if (!P || !P.types) continue;
      for (const t of P.types) {
        const hit = allQs(t).find((x) => x.id === id);
        if (hit) return { code: t.code, sec, lv: hit.lv };
      }
    }
    return null;
  }
  function calibRows() {
    const ids = [...new Set(S.log.filter((e) => !e.exam && !e.skipped).map((e) => e.id).concat(Object.keys(S.cal)))];
    return ids.map((id) => {
      const st = statsOf(id);
      const meta = (S.calMeta && S.calMeta[id]) || null;
      const e = S.log.find((x) => x.id === id);
      const packHit = (!meta || !e) ? findQInLoadedPacks(id) : null;
      const code = (meta && meta.code) || (e && e.code) || (packHit && packHit.code) || null;
      const lv = (meta && meta.lv) || (packHit && packHit.lv) || (e && e.level) || 'Medium';
      let sug = '';
      if (st.n >= 2 && st.first / st.n >= 0.9 && lv !== 'Easy') sug = -1;
      else if (st.n >= 2 && st.first / st.n <= 0.2 && lv !== 'Hard') sug = 1;
      return { id, st, code, lv, flag: S.cal[id] || 0, sug };
    }).filter((r) => r.flag || r.sug || r.st.n);
  }
  function panelCalib() {
    const rows = calibRows();
    return `<h3>🎚 Hiệu chỉnh độ khó</h3><div class="hint">Mức Easy/Medium/Hard hiện tính bằng công thức. Bạn có thể đánh dấu "quá dễ / quá khó" ngay trên thẻ câu hỏi, hoặc áp dụng đề xuất khi có ít nhất 2 lần làm.</div>
      ${rows.length ? rows.map((r) => {
        const idx = LV.indexOf(r.lv);
        const nextLv = r.flag && idx >= 0 ? LV[Math.max(0, Math.min(2, idx + r.flag))] : '';
        return `<div class="cr"><div><b>${esc((TYPE[r.code] || {}).t || r.id)}</b> · ${esc(r.lv)}${nextLv ? ` → <b>${esc(nextLv)}</b>` : ''}</div><div class="hint">${r.st.n ? `${r.st.first}/${r.st.n} đúng lần 1 · ${r.st.hint.toFixed(1)} Hint/lần` : 'đã đánh dấu trực tiếp trên câu'}${r.sug ? ` · <b>đề xuất ${r.sug < 0 ? 'xuống' : 'lên'} 1 mức</b>` : ''}</div><div class="acts">${r.sug && !r.flag ? `<button class="btn sm pri" data-a="cal-apply" data-v="${esc(r.id)}" data-c="${esc(r.code || '')}" data-l="${esc(r.lv)}" data-d="${r.sug}">Áp dụng đề xuất</button>` : ''}${r.flag ? `<button class="btn sm" data-a="cal-undo" data-v="${esc(r.id)}">Bỏ điều chỉnh</button>` : ''}</div></div>`;
      }).join('') : '<div class="empty">Chưa có dữ liệu. Đánh dấu hoặc làm vài câu rồi quay lại.</div>'}`;
  }
  function panelReview() {
    const pend = pendingFlags(), doneF = checkedFlags(), L = dueList();
    const renderFlag = (f, checked) => {
      const tm = TYPE[f.code] || { t: f.code, sec: f.sec }, sc = secCls(f.sec || tm.sec);
      const inp = S.plan.some((it) => it.code === f.code);
      if (checked) {
        return `<div class="flg-card checked"><div class="flg-h"><span class="sec-tag ${sc}">${esc(f.sec || tm.sec)}</span><b>${esc(tm.t)}</b><span style="margin-left:auto;font-size:11.5px;color:#15803d">✓ ${fmtD(f.checkedAt || f.at)}</span></div>${f.note ? `<div class="hint" style="margin:4px 0">${esc(f.note)}</div>` : ''}<div class="acts" style="margin-top:6px"><button class="btn sm" data-a="flag-reopen" data-v="${esc(f.code)}">↩ Mở lại</button><button class="btn sm" data-a="flag-del" data-v="${esc(f.code)}" title="Xóa hẳn">✕</button></div></div>`;
      }
      return `<div class="flg-card"><div class="flg-h"><span class="sec-tag ${sc}">${esc(f.sec || tm.sec)}</span><b>${esc(tm.t)}</b><span class="chip ${esc(f.level || 'Easy')}">${esc(f.level || 'Easy')}</span><span style="margin-left:auto;font-size:11.5px;color:var(--mut)">${fmtD(f.at)}</span></div><input class="flg-note" data-flgn="${esc(f.code)}" value="${esc(f.note || '')}" placeholder="Ghi chú cần lưu ý (vd. hay nhầm dấu / nét đứt)…"><div class="acts"><button class="btn sm pri" data-a="rv-go" data-v="${esc(f.code)}" data-s="${esc(f.sec || tm.sec)}" data-l="${esc(f.level || 'Easy')}">▶ Ôn ngay</button>${inp ? '<em class="in" style="font-size:12px;color:#15803d;font-weight:700">✓ trong KH</em>' : `<button class="btn sm" data-a="pp-add" data-v="${esc(f.code)}" data-s="${esc(f.sec || tm.sec)}">+ Vào KH</button>`}<span class="sp"></span><button class="btn sm ok" data-a="flag-check" data-v="${esc(f.code)}">✓ Đã check ổn</button><button class="btn sm" data-a="flag-del" data-v="${esc(f.code)}" title="Bỏ đánh dấu">✕</button></div></div>`;
    };
    return `<h3>🚩 Dạng cần ôn lại</h3>
      <div class="hint">Bấm nút <b>🚩</b> ở thanh trên (hoặc phím <kbd>M</kbd>) khi đang dạy để đánh dấu dạng học sinh còn lấn cấn — các dạng này được giữ qua nhiều buổi cho tới khi bạn bấm <b>✓ Đã check ổn</b>.</div>
      <div style="margin-top:10px"><b>🚩 Đã đánh dấu cần check lại (${pend.length})</b></div>
      ${pend.length ? pend.map((f) => renderFlag(f, false)).join('') : '<div class="empty" style="padding:8px 0">Chưa đánh dấu dạng nào.</div>'}
      ${doneF.length ? `<div style="margin-top:10px"><b>✅ Đã check ổn (${doneF.length})</b></div>${doneF.map((f) => renderFlag(f, true)).join('')}` : ''}
      <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b>🔁 Tự động nhắc sau 7 ngày (${L.length})</b><span class="sp"></span><button class="btn sm${S.fast ? ' pri' : ''}" data-a="fast">${S.fast ? '✓ Đang giả lập +7 ngày' : '⏩ Giả lập +7 ngày'}</button></div>
      ${L.length ? L.map((d) => `<div class="cr"><div><b>${esc((TYPE[d.code] || {}).t || d.code)}</b> · ${d.level}</div><div class="hint">sai cách đây ${d.days} ngày</div><div class="acts"><button class="btn sm pri" data-a="rv-go" data-v="${esc(d.code)}" data-s="${esc(d.sec)}" data-l="${d.level}">Ôn ngay</button></div></div>`).join('') : '<div class="empty" style="padding:8px 0">Chưa có dạng nào đến hạn ôn tự động.</div>'}`;
  }

  // ---------- bài thi ----------
  function panelExam() {
    return `<h3>📝 Bài thi có đồng hồ</h3><div class="hint">Không Hint, không lời giải, chấm ở cuối. Câu lấy trộn Easy/Medium/Hard.</div>
      <div class="exf"><label>Phạm vi <select id="exScope"><option value="type">Dạng đang mở</option><option value="sec">Cả mục ${esc(S.sec)}</option></select></label>
      <label>Số câu <select id="exN"><option>3</option><option selected>5</option><option>8</option></select></label>
      <label>Thời gian (phút) <select id="exMin"><option>3</option><option selected>6</option><option>10</option></select></label></div>
      <div class="acts" style="margin-top:10px"><button class="btn pri" data-a="ex-start">Bắt đầu bài thi</button></div>`;
  }
  function examStart() {
    const scope = $('#exScope') ? $('#exScope').value : 'type', n = +($('#exN') ? $('#exN').value : 5), mins = +($('#exMin') ? $('#exMin').value : 6);
    const P = curP(); if (!P) return;
    const types = scope === 'sec' ? P.types : [curT()];
    const pools = LV.map((l) => types.flatMap((t) => poolOf(t, l).map((q) => ({ q, code: t.code }))));
    const r = rnd(S.seed + Date.now() % 1000), pick = [];
    const want = [0, 1, 0, 1, 2, 0, 1, 2].slice(0, n);
    const used = new Set();
    want.forEach((li) => {
      let lvl = li, tries = 0;
      while (tries++ < 3 && !pools[lvl].length) lvl = (lvl + 1) % 3;
      const cand = pools[lvl].filter((x) => !used.has(x.q.id));
      if (cand.length) { const it = cand[Math.floor(r() * cand.length)]; used.add(it.q.id); pick.push(it); }
    });
    if (!pick.length) { toast = 'Không đủ câu để tạo bài thi.'; return; }
    finish(); S.panel = null; TOOLS_OPEN = false; S.pane = 'practise'; S.pad = false;
    EX = { list: pick, idx: 0, left: mins * 60, total: mins * 60, ans: [], done: false, start: Date.now() };
    cur = mkCur(EX.list[0].q, 1);
  }
  function examSubmit() {
    if (!EX || EX.done) return;
    const q = cur.q, m = q.mode || 'pair'; let ok = false;
    if (m === 'mcq') { const o = (q.mcq || []).find((x) => x.id === cur.pick); ok = !!(o && o.correct); }
    else if (m === 'open' || m === 'draw') ok = !!cur.ok;
    else { try { ok = G.gradeInputs(q, cur.vals).ok === true; } catch (e) { ok = false; } }
    EX.ans[EX.idx] = { ok, vals: cur.vals.slice(), pick: cur.pick, dur: cur.dur };
    S.log.push({ attemptId: makeAttemptId(), sec: (TYPE[EX.list[EX.idx].code] || {}).sec || S.sec, code: EX.list[EX.idx].code, id: q.id, level: lvOf(q), src: q.src, ref: '', attempts: 1, hints: 0, hshown: 0, sol: false, ok, dur: cur.dur, skipped: false, exam: true, at: Date.now() });
    if (EX.idx + 1 >= EX.list.length) { EX.done = true; cur = null; } else { EX.idx++; cur = mkCur(EX.list[EX.idx].q, 1); }
    save();
  }
  function examHtml() {
    if (EX.done) {
      const sc = EX.ans.filter((a) => a && a.ok).length;
      return `<div class="q exam"><div class="qh"><span class="chip we">Kết quả bài thi</span><span>${sc}/${EX.list.length} điểm · ${mmss(EX.total - EX.left)} đã dùng</span></div>
        <div class="kpis"><div class="kpi"><b>${sc}/${EX.list.length}</b><span>điểm</span></div><div class="kpi"><b>${Math.round(100 * sc / EX.list.length)}%</b><span>tỉ lệ đúng</span></div><div class="kpi"><b>${mmss(EX.total - EX.left)}</b><span>thời gian</span></div></div>
        <table><tr><th>#</th><th>Mức</th><th>Câu hỏi</th><th>Kết quả</th><th>Đáp án đúng</th></tr>${EX.list.map((it, i) => { const a = EX.ans[i]; const cls = a && a.ok ? 'first' : a && a.unreached ? 'skip' : 'sol'; const txt = a ? (a.ok ? '✓ đúng' : a.unreached ? '⏱ hết giờ (chưa tới)' : '✗ sai') : '— chưa làm'; return `<tr><td class="n">${i + 1}</td><td><span class="chip ${lvOf(it.q)}">${lvOf(it.q)}</span></td><td>${esc(strip(it.q.p)).slice(0, 80)}</td><td class="res ${cls}">${txt}</td><td>${it.q.ans || ''}</td></tr>`; }).join('')}</table>
        <div class="acts"><button class="btn pri" data-a="ex-exit">Thoát bài thi</button></div></div>`;
    }
    const q = cur.q;
    const exPauseBtn = S.sessionLive ? `<button type="button" class="btn sm btn-pause-live${S.sessionPaused ? ' is-paused' : ''}" data-a="session-pause">${S.sessionPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}</button>` : '';
    const exPauseNote = S.sessionPaused ? '<div class="fb warn">⏸ Đang tạm dừng buổi học &amp; đồng hồ bài thi.</div>' : '';
    return `<div class="q exam"><div class="qh"><span class="chip we">Bài thi</span><b>Câu ${EX.idx + 1}/${EX.list.length}</b><span class="chip ${lvOf(q)}">${lvOf(q)}</span><span style="margin-left:auto" class="exclock ${EX.left <= 30 ? 'low' : ''}">⏱ <span id="exclk">${mmss(EX.left)}</span></span>${exPauseBtn}</div>
      ${exPauseNote}<div class="qtop"><div class="qleft"><div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${inputsHtml(q)}</div>${q.fig ? `<div class="qfig">${q.fig}</div>` : ''}</div>
      <div class="acts"><button class="btn pri" data-a="ex-next">${EX.idx + 1 >= EX.list.length ? 'Nộp bài ›' : 'Ghi nhận · câu kế ›'}</button><span class="sp"></span><button class="btn" data-a="ex-exit">Hủy bài thi</button></div><div class="hint">Không có Hint và lời giải trong bài thi. Đáp án sẽ được chấm khi nộp.</div></div>`;
  }

  // ---------- hai màn hình & đồng bộ Bảng nháp (BroadcastChannel + localStorage) ----------
  const BC = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('m3_v5plus_demo_sync') : null;
  const seenMsgs = [];
  const PAD_UI = { pen: ROLE === 'hs' ? '#7c3aed' : '#1d4ed8', size: 3.2, drawing: false };
  function bcast(msg) {
    const stuId = ROLE === 'gv' ? gvStudentId() : hsStudentId();
    const sid = msg && msg.sessionId !== undefined ? msg.sessionId : currentSessionId();
    const payload = Object.assign({}, msg, { role: ROLE, studentId: (msg && msg.studentId) || stuId, sessionId: sid, id: Date.now() + '_' + Math.random().toString(36).slice(2, 8) });
    if (BC) { try { BC.postMessage(payload); } catch (e) { /* bỏ qua */ } }
    try { localStorage.setItem(MSG_KEY, JSON.stringify(payload)); } catch (e) { /* bỏ qua */ }
  }
  function upsertStroke(qid, st) {
    if (!qid || !st || !st.id) return;
    const arr = (padStrokes[qid] = padStrokes[qid] || []);
    const i = arr.findIndex((x) => x.id === st.id);
    if (i >= 0) arr[i] = st;
    else arr.push(st);
  }
  function padAnsPayload(q) {
    if (!q) return null;
    const cOpt = (q.mcq || []).find((o) => o.correct) || null;
    return {
      qid: q.id,
      ans: q.ans || (cOpt ? (cOpt.lead || '') + cOpt.body : ((q.keys || [])[0] || '')),
      solFig: q.solFig || '',
      steps: (q.steps || []).slice(0, 4),
      correctOpt: cOpt ? { id: cOpt.id, lead: cOpt.lead || '', body: cOpt.body || '', why: cOpt.why || '' } : null,
    };
  }
  const lightQ = (q) => q ? { id: q.id, p: q.p, eq: q.eq, fig: q.fig, solFig: q.solFig, mode: q.mode, prefix: q.prefix, suffix: q.suffix, placeholder: q.placeholder, labels: q.labels, vars: q.vars, hint: EX ? [] : q.hint, mcq: (q.mcq || []).map((o) => ({ id: o.id, lead: o.lead, body: o.body, why: !EX && cur && (cur.wrong.includes(o.id) || cur.pick === o.id) ? o.why : '' })) } : null;
  const planPayload = () => S.plan.map((p) => ({ sec: p.sec, code: p.code, title: (TYPE[p.code] || {}).t || p.code, done: !!planDone(p), qids: Array.isArray(p.qids) ? p.qids.slice() : [] }));
  function syncOut(forceFollow) {
    if (ROLE !== 'gv' || !S.sync) return;
    const follow = S.followSync !== false, force = !!forceFollow, plan = planPayload();
    const sid = currentSessionId();
    if (S.stage !== 'run' || showSum || !S.sessionLive || !sid) {
      bcast({ t: 'idle', reason: showSum ? 'ended' : (S.stage === 'run' ? 'preview' : 'plan'), plan, follow, sessionLive: false, sessionPaused: false, sessionId: '' });
      return;
    }
    if (S.pane === 'learn' || S.pane === 'we') {
      const lp = S.lp[S.code] || 0, wi = S.wi[S.code] || 0;
      const pIdx = S.pane === 'we' ? wi : lp;
      const fmSel = (S.fmSel && S.fmSel[S.code + '|' + pIdx]) || 0;
      const fmVar = (S.fmVar && S.fmVar[S.code + '|' + pIdx]) || 0;
      const wb = S.pane === 'we' ? WE_BANK[S.code] : null;
      const weQid = wb ? wb.qid : '';
      const T0 = curT(), tb0 = T0 && T0.tabs && T0.tabs[wi];
      const fms0 = activeFmsOf(tb0, S.code, wi, fmVar).fms;
      const weStep = wb ? wb.k : (fms0.length ? (WE_STEP[S.code + '|' + wi + '|' + fmSel] != null ? WE_STEP[S.code + '|' + wi + '|' + fmSel] : 3) : (S.we[S.code + '|' + wi] || 1));
      bcast({
        t: 'pane', pane: S.pane, sec: S.sec, code: S.code, dg: (TYPE[S.code] || {}).t || '',
        lp, ls: S.ls[S.code + '|' + lp] || 1,
        wi, we: weStep,
        fmSel, fmVar, weQid, weSol: WE_SOL[S.code] !== false,
        plan, follow, force, sessionLive: !!S.sessionLive, sessionPaused: !!S.sessionPaused, sessionId: sid,
      });
      return;
    }
    if (!cur) { bcast({ t: 'idle', plan, follow, sessionLive: !!S.sessionLive, sessionPaused: !!S.sessionPaused, sessionId: sid }); return; }
    const q = cur.q, visSol = !!(cur.sol || cur.solPeek);
    const gvOverride = (cur.okTypo && cur.ok) ? 'ok_typo' : (cur.badWork && !cur.ok ? 'bad_work' : '');
    const canonAns = (gvOverride === 'ok_typo') ? (q.ans || esc((q.keys || [])[0] || '')) : '';
    bcast({ t: 'q', q: lightQ(q), lv: lvOf(q), dg: (TYPE[S.code] || {}).t || '', sec: S.sec, code: S.code, nq: S.log.length + 1, vals: cur.vals, fields: cur.fields, ok: cur.ok, fb: cur.fb, pick: cur.pick, wrong: cur.wrong, gvOverride, canonAns, sol: !!(S.shareSol && visSol), ans: S.shareSol && visSol ? cur.q.ans : '', steps: S.shareSol && visSol ? cur.q.steps : [], exam: !!EX, pad: !!S.pad, padLayer: S.padLayer || 'q', padAns: S.pad && S.padLayer === 'ans' ? padAnsPayload(q) : null, strokes: padStrokes[q.id] || [], plan, follow, force, sessionLive: !!S.sessionLive, sessionPaused: !!S.sessionPaused, sessionId: sid });
  }
  function handleSyncMsg(m) {
    if (ROLE === 'ph' || !m || !m.id || m.role === ROLE || seenMsgs.includes(m.id)) return;
    seenMsgs.push(m.id);
    if (seenMsgs.length > 60) seenMsgs.shift();
    if (ROLE === 'gv') {
      if (!m.studentId || m.studentId !== gvStudentId()) return;
      const curSid = currentSessionId();
      if (m.t === 'hello') {
        HSINFO.seen = Date.now();
        if (S.sessionLive && S.stage === 'run' && !showSum) {
          if (!S.sync) { S.sync = true; save(); }
          syncOut(true);
        } else {
          bcast({ t: 'idle', reason: showSum ? 'ended' : (S.stage === 'run' ? 'preview' : 'plan'), plan: planPayload(), follow: S.followSync !== false, sessionLive: false, sessionPaused: false, sessionId: '' });
        }
        render(); return;
      }
      if (m.t === 'ping') { const prevSeen = HSINFO.seen; HSINFO.seen = Date.now(); if (S.sessionLive && S.stage === 'run' && !showSum && (!S.sync || !prevSeen || HSINFO.seen - prevSeen > 15000)) { S.sync = true; save(); syncOut(true); } return; }
      if (!S.sessionLive || !curSid || !m.sessionId || m.sessionId !== curSid) return;
      const qMatch = !m.qid || (cur && cur.q && cur.q.id === m.qid);
      if (m.t === 'hs-hint' && cur && qMatch && !EX && !S.sessionPaused) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        cur.hints = Math.max(cur.hints || 0, +(m.hints || 1));
        cur.hintsOpen = true;
        save(); render();
      }
      else if (m.t === 'vals' && cur && qMatch && !S.sessionPaused && (!EX || !EX.done)) {
        HSINFO.seen = Date.now(); HSINFO.typing = Date.now(); lastAct = Date.now(); cur.vals = m.vals; cur.fields = [];
        if (S.pad && $('.sb-ovl')) {
          (m.vals || []).forEach((v, idx) => { const el = $('.sb-qpane [data-qi="' + idx + '"]'); if (el && document.activeElement !== el) el.value = v || ''; });
        } else render();
      }
      else if (m.t === 'submit' && cur && qMatch && !S.sessionPaused) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        if (EX && !EX.done) { cur.vals = m.vals; render(); syncOut(); }
        else if (!EX) { cur.vals = m.vals; check(); save(); render(); afterAnswer(); syncOut(); }
      }
      else if (m.t === 'pick' && cur && qMatch && !S.sessionPaused) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        if (EX && !EX.done) { cur.pick = m.optId || m.id; render(); syncOut(); }
        else if (!EX) { pickOpt(m.optId || m.id); save(); render(); afterAnswer(); syncOut(); }
      }
      else if (m.t === 'self' && cur && qMatch && !S.sessionPaused) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        if (EX && !EX.done) { cur.pick = m.ok ? 'ok' : 'bad'; cur.ok = !!m.ok; render(); syncOut(); }
        else if (!EX) {
          cur.attempts++; cur.selfGraded = true;
          if (m.ok) { cur.ok = cur.done = true; cur.fb = { k: 'ok', t: '✓ Học sinh tự chấm: đã làm đúng.' }; }
          else { cur.fb = { k: 'bad', t: 'Học sinh đánh dấu chưa đúng — cùng xem lời giải mẫu.' }; }
          save(); render(); syncOut();
        }
      } else if (m.t === 'pad-open') {
        HSINFO.seen = Date.now(); S.sync = true;
        if (m.open && S.stage === 'run' && !EX) {
          S.pane = 'practise';
          if (!cur) startQ();
          S.pad = true;
          if (m.qid && Array.isArray(m.strokes) && (!padStrokes[m.qid] || !padStrokes[m.qid].length)) padStrokes[m.qid] = m.strokes.slice();
        } else if (!m.open) {
          S.pad = false;
        }
        save(); render();
      } else if (m.t === 'pad-stroke' && qMatch) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        if (m.qid && m.stroke) upsertStroke(m.qid, m.stroke);
        if (window.__padRedraw) window.__padRedraw(m.role, !!m.live);
      } else if (m.t === 'pad-strokes' && qMatch) {
        HSINFO.seen = Date.now(); lastAct = Date.now();
        if (m.qid) padStrokes[m.qid] = Array.isArray(m.strokes) ? m.strokes.slice() : [];
        if (window.__padRedraw) window.__padRedraw(m.role, false);
      }
    } else studentMsg(m);
  }
  if (BC) BC.onmessage = (e) => handleSyncMsg(e.data);
  addEventListener('storage', (e) => {
    if (ROLE === 'ph' && (e.key === null || e.key === ROSTER_KEY || e.key === HS_SCH_KEY || (e.key && e.key.startsWith(HS_HW_KEY)) || e.key === KEY)) {
      if (e.key === KEY && e.newValue) {
        try {
          const ko = JSON.parse(e.newValue);
          if (ko && ko.studentId && ko.studentId !== hsStudentId()) return;
        } catch (err) { return; }
      }
      ROSTER_CACHE = null; renderParent(); return;
    }
    if (ROLE === 'gv' && (e.key === null || e.key === ROSTER_KEY || (e.key && e.key.startsWith(HS_SCH_KEY)) || (e.key && e.key.startsWith(HS_HW_KEY)))) { ROSTER_CACHE = null; render(); return; }
    if (ROLE === 'hs' && (e.key === null || e.key === KEY || e.key === HS_SCH_KEY || e.key === ROSTER_KEY)) {
      if (e.key === KEY && e.newValue) {
        try {
          const ko = JSON.parse(e.newValue);
          if (ko && ko.studentId && ko.studentId !== hsStudentId()) return;
        } catch (err) { return; }
      }
      if (!(HS.livePane || HS.q)) HS.livePlan = null;
      renderStudent(); return;
    }
    if (e.key !== MSG_KEY || !e.newValue) return;
    let m; try { m = JSON.parse(e.newValue); } catch (x) { return; }
    handleSyncMsg(m);
  });

  // ---------- Bảng nháp toàn màn hình (Câu hỏi + Scratch Board đồng bộ GV & HS) ----------
  function sbUnderlayHtml(q, layer, isStudent) {
    if (!q || layer === 'off') return '';
    if (layer === 'ans') {
      const pa = !isStudent
        ? padAnsPayload(q)
        : (HS.padAns && HS.padAns.qid === q.id
          ? HS.padAns
          : (HS.sol ? { ans: HS.ans, solFig: q.solFig || '', steps: HS.steps || [], correctOpt: (q.mcq || []).find((o) => o.correct) || null } : (HS.localPadQ ? padAnsPayload(q) : null)));
      if (!pa) return '<div class="sb-underlay" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag is-ans">Đáp án</div><div class="sb-ul-prompt">Đáp án sẽ hiện khi giáo viên chia sẻ.</div></div></div>';
      if (pa.solFig) {
        return `<div class="sb-underlay" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag is-ans">Đáp án · viết đè trực tiếp</div><div class="sb-ul-fig">${pa.solFig}</div>${pa.ans ? `<div class="sb-ul-ans">Đáp án: ${pa.ans}</div>` : ''}</div></div>`;
      }
      if (pa.correctOpt) {
        return `<div class="sb-underlay" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag is-ans">Đáp án đúng (${esc(String(pa.correctOpt.id).toUpperCase())}) · viết đè trực tiếp</div><div class="sb-ul-fig">${pa.correctOpt.lead || ''}${pa.correctOpt.body || ''}</div>${pa.correctOpt.why ? `<div class="sb-ul-prompt" style="margin-top:6px;margin-bottom:0;font-weight:500">${pa.correctOpt.why}</div>` : ''}</div></div>`;
      }
      const stepsH = (pa.steps || []).slice(0, 4).map((st, idx) => {
        if (typeof st === 'string') return `<div><b>B${idx + 1}:</b> ${st}</div>`;
        const ttl = st.title || st.say || '';
        const ls = (st.lines || []).map((l) => l.expr != null
          ? `${l.tag ? l.tag + ': ' : ''}${l.expr}`.trim()
          : `${l.lhs || l.l || ''} ${l.op || ''} ${l.rhs || l.r || ''}`.trim()).filter(Boolean).join(' ; ');
        return `<div><b>B${idx + 1}:</b> ${ttl}${ls ? `${ttl ? ' — ' : ''}<span style="font-family:var(--serif)">${ls}</span>` : ''}</div>`;
      }).join('');
      return `<div class="sb-underlay top-align" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag is-ans">Đáp án · viết đè trực tiếp</div><div class="sb-ul-ans">Đáp án: ${pa.ans || '—'}</div>${stepsH ? `<div class="sb-ul-steps">${stepsH}</div>` : ''}</div></div>`;
    }
    const hasQFig = !!q.fig;
    const hasPImg = /<(img|svg)\b/i.test(q.p || '');
    const isVisMcq = q.mode === 'mcq' && (q.mcq || []).some((o) => /<(svg|img)\b/i.test((o.lead || '') + (o.body || '')));
    const eqH = (q.eq || []).map((e) => `<div class="sb-ul-eq">${e}</div>`).join('');
    if (hasQFig) {
      return `<div class="sb-underlay" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag">Đề bài · viết đè trực tiếp</div><div class="sb-ul-prompt">${q.p || ''}</div>${eqH}<div class="sb-ul-fig">${q.fig}</div></div></div>`;
    }
    if (hasPImg) {
      return `<div class="sb-underlay top-align" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag">Đề bài · viết đè trực tiếp</div><div class="sb-ul-pp">${q.p || ''}</div>${eqH}</div></div>`;
    }
    if (isVisMcq) {
      const optsH = (q.mcq || []).map((o) => `<div class="sb-ul-opt"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></div>`).join('');
      return `<div class="sb-underlay" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag">Đề bài · viết đè trực tiếp</div><div class="sb-ul-prompt">${q.p || ''}</div><div class="sb-ul-mcq">${optsH}</div></div></div>`;
    }
    return `<div class="sb-underlay top-align" id="sbUnderlay"><div class="sb-ul-card"><div class="sb-ul-tag">Đề bài · viết đè bên dưới</div><div class="sb-ul-prompt">${q.p || ''}</div>${eqH}</div></div>`;
  }
  function hsLiveFbHtml(fbObj, okFlag, gvOverride, canonAns) {
    if (!fbObj) return '';
    if (gvOverride === 'ok_typo' && okFlag) {
      return `<div class="fb ok hs-ov-fb"><div>✓ <b>Thầy/cô đã công nhận Đúng!</b> <span style="font-weight:500">(bản chất đúng · chỉ nhầm thao tác/đáp số)</span></div>${canonAns ? `<div class="hs-canon-ans">📌 Đối chiếu đáp án chuẩn: <b>${canonAns}</b></div>` : ''}</div>`;
    }
    if (gvOverride === 'bad_work' && !okFlag) {
      return `<div class="fb bad hs-ov-fb"><div>⚠ <b>Đáp số khớp nhưng cách làm chưa đúng</b> — cùng thầy/cô xem lại các bước trình bày nhé.</div></div>`;
    }
    return `<div class="fb ${fbObj.k}">${okFlag ? '✓ Chính xác!' : fbObj.k === 'bad' ? 'Chưa đúng, thử lại nhé.' : fbObj.t}</div>`;
  }
  function scratchStudioHtml(isStudent) {
    const q = cur.q, m = q.mode || 'pair';
    const bg = isStudent ? (HS.padBg || 'grid') : (S.padBg || 'grid');
    const isPadPreviewLocked = isStudent && !HS.q && !!HS.localPadQ && !HS.waitPractice;
    const rawLayer = isStudent ? (HS.padLayer || 'q') : (S.padLayer || 'q');
    const layer = (isPadPreviewLocked && rawLayer === 'ans') ? 'q' : rawLayer;
    const canShowAns = !isStudent || (!isPadPreviewLocked && !!(HS.sol || HS.padLayer === 'ans' || HS.localPadQ));
    const layout = isStudent ? (HS.sbLayout || 'side') : (S.sbLayout || 'side');
    const splitPct = isStudent ? (HS.sbSplit || 40) : (S.sbSplit || 40);
    let qPane = '', titleTxt = '', isLocalPad = false;
    if (isStudent) {
      const h = HS;
      isLocalPad = !h.q && !!h.localPadQ;
      const lpSt = isLocalPad ? (h.livePracSt[q.id] || {}) : {};
      const ro = isPadPreviewLocked ? false : (!isLocalPad && !!h.sessionPaused);
      const fbObj = isPadPreviewLocked ? null : (isLocalPad ? lpSt.fb : h.fb);
      const okFlag = isPadPreviewLocked ? false : (isLocalPad ? !!lpSt.ok : !!h.ok);
      const fb = isLocalPad ? (fbObj ? `<div class="fb ${fbObj.k}">${esc(fbObj.t)}</div>` : '') : hsLiveFbHtml(fbObj, okFlag, h.gvOverride, h.canonAns);
      const pauseMsg = ro ? '<div class="fb warn" style="margin-top:8px">⏸ Giáo viên đang tạm dừng buổi học — tạm khóa nộp bài.</div>' : '';
      const previewPadLock = isPadPreviewLocked ? '<div class="hs-spoiler-lock">🔒 Đáp án &amp; chấm điểm đang khóa tới khi giáo viên bắt đầu buổi học — dùng bảng nháp để chuẩn bị trước.</div>' : '';
      const send = !isPadPreviewLocked && !['mcq', 'open', 'draw'].includes(m) && !okFlag && !ro ? `<div class="acts"><button class="btn pri" data-a="hs-send">${isLocalPad ? 'Kiểm tra ›' : (h.exam ? 'Lưu đáp án' : 'Gửi đáp án ›')}</button></div>` : '';
      const headMain = isLocalPad
        ? `${esc(h.livePracSec || h.liveSec || h.sec || '')} · ${esc((TYPE[q.code] || TYPE[h.livePracCode] || {}).t || 'Nháp chuẩn bị')}`
        : `${esc(h.sec || '')} · ${esc(h.dg || '')}`;
      const headSub = isPadPreviewLocked ? `📌 Xem trước · ${esc(lvOf(q))}` : (isLocalPad ? `Nháp tự luyện · ${esc(lvOf(q))}` : `Câu ${h.nq}`);
      const padInputs = isPadPreviewLocked && m === 'mcq'
        ? `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => `<div class="mcq-item"><button type="button" class="opt" disabled style="cursor:default"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button></div>`).join('')}</div>`
        : (isPadPreviewLocked && (m === 'open' || m === 'draw') ? '<div class="selfbox">Đọc đề và viết nháp hướng giải ở bảng bên cạnh.</div>' : inputsHtml(q, ro));
      qPane = `<div class="hs-head" style="margin:0 0 12px"><div><h1>${headMain}</h1><p>${headSub}</p></div></div>
        <div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${(q.fig || (okFlag && q.solFig)) ? `<div class="qfig">${q.fig || q.solFig}</div>` : ''}${padInputs}${send}${previewPadLock}${pauseMsg}${fb}${!isLocalPad && h.sol ? `<h3>Lời giải</h3><div class="fb ok">Đáp án: ${h.ans}</div>${q.solFig ? `<div class="qfig" style="margin:8px auto;max-width:290px">${q.solFig}</div>` : ''}${stepsHtml(h.steps || [])}` : ''}`;
      titleTxt = isLocalPad ? `${headMain} · ${headSub}` : `${h.sec || ''} · ${h.dg || ''} · Câu ${h.nq}`;
    } else {
      const T = curT(), nq = S.log.length + 1, nh = (q.hint || []).length;
      const src = q.src === 'gen' ? '<span class="chip gen">Sinh tự động</span>' : `<span class="chip book">${q.src === 'pp' ? 'Past paper' : 'Sách'}${q.ref ? ' · ' + esc(q.ref) : ''}</span>`;
      const hasChk = !['mcq', 'open', 'draw'].includes(m);
      const ch15Pad = T && isCh15BeadFlow(T);
      const nextBtn = ch15Pad ? (cur.done ? '<button class="btn pri" data-a="next">Dạng khác ›</button>' : '<button class="btn" data-a="skip">Dạng khác ›</button>') : (cur.done ? '<button class="btn pri" data-a="next">Next ›</button>' : '<button class="btn" data-a="skip">Bỏ qua ›</button>');
      const fb = cur.fb ? `<div class="fb ${cur.fb.k}">${cur.fb.t}</div>` : '';
      const dg = cur.diag ? `<div class="diag">🔎 Chẩn đoán: ${esc(cur.diag)}${cur.hints === 0 ? ' <button class="btn sm" data-a="hint">Mở Hint 1</button>' : ''}</div>` : '';
      const howIn = T && T.how ? `<div class="how-inline">${T.how}</div>` : '';
      qPane = `<div class="qh"><b>Câu ${nq} của buổi</b>${ch15Pad ? '' : `<span class="chip ${lvOf(q)}">${lvOf(q)}</span>`}${src}<span style="margin-left:auto">⏱ <span id="qt">${fmtT(cur.dur)}</span></span></div>
        ${howIn}<div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${(q.fig || (cur.ok && q.solFig)) ? `<div class="qfig">${q.fig || q.solFig}</div>` : ''}${inputsHtml(q)}
        <div class="acts">${hasChk ? `<button class="btn pri" data-a="check" ${cur.ok ? 'disabled' : ''}>✓ Check</button>` : ''}<button class="btn" data-a="hint" ${cur.hints >= nh ? 'disabled' : ''}>💡 Hint (${cur.hints}/${nh})</button><button class="btn" data-a="sol" ${cur.sol ? 'disabled' : ''}>Show solution</button><span class="sp"></span>${nextBtn}</div>
        ${fb}${dg}${cur.hints > 0 || cur.sol || cur.solPeek ? `<div class="sb-hints">${hintHtml(q)}</div>` : ''}`;
      titleTxt = `${S.sec} · ${T ? T.t : ''} · Câu ${nq}`;
    }
    const colors = [{ c: '#1d4ed8', n: 'Xanh dương' }, { c: '#7c3aed', n: 'Tím' }, { c: '#dc2626', n: 'Đỏ' }, { c: '#0f172a', n: 'Đen' }];
    const sizes = [{ w: 2.4, l: 'Mảnh' }, { w: 4.2, l: 'Vừa' }, { w: 7.5, l: 'Đậm' }];
    const bgs = [{ k: 'grid', l: '⊞ Ô ly' }, { k: 'dots', l: '⋮ Chấm' }, { k: 'plain', l: '▭ Trắng' }];
    const hsConn = S.sync && Date.now() - HSINFO.seen < 15000;
    const syncCtrl = isStudent
      ? (isLocalPad ? '<span class="sb-sync-pill" title="Nháp luyện tập độc lập trên máy học sinh">📝 Nháp tự luyện</span>' : '<span class="sb-sync-pill" title="Đang đồng bộ trực tiếp với màn hình giáo viên">🟢 Đồng bộ GV</span>')
      : `<button type="button" class="sb-tbtn${hsConn ? ' ok' : ''}" data-a="sb-open-hs" title="Mở & đồng bộ màn hình học sinh">${hsConn ? '🟢 HS đã nối' : '🖥 Mở màn hình HS'}</button>`;
    return `<div class="sb-ovl" role="dialog" aria-label="Bảng nháp toàn màn hình">
      <div class="sb-bar">
        <span class="sb-badge">✏️ Bảng nháp</span>
        <span class="sb-role ${isStudent ? 'hs' : 'gv'}">${isStudent ? 'HS' : 'GV'}</span>
        <span class="sb-title" title="${esc(titleTxt)}">${esc(titleTxt)}</span>
        <div class="sb-tools">
          ${colors.map((x) => `<button type="button" class="sb-sw${PAD_UI.pen === x.c ? ' on' : ''}" style="background:${x.c}" data-pen="${x.c}" title="Bút ${x.n}"></button>`).join('')}
          <span class="sb-sep"></span>
          ${sizes.map((x) => `<button type="button" class="sb-tbtn${Math.abs(PAD_UI.size - x.w) < 0.2 ? ' on' : ''}" data-size="${x.w}" title="Nét ${x.l}">${x.l}</button>`).join('')}
          <button type="button" class="sb-tbtn${PAD_UI.pen === 'erase' ? ' on' : ''}" data-pen="erase" title="Tẩy nét vẽ">🧹 Tẩy</button>
          <span class="sb-sep"></span>
          ${bgs.map((x) => `<button type="button" class="sb-tbtn${bg === x.k ? ' on' : ''}" data-a="pad-bg" data-v="${x.k}">${x.l}</button>`).join('')}
          <span class="sb-sep"></span>
          <button type="button" class="sb-tbtn" data-a="pad-undo" title="Hoàn tác nét vừa vẽ">↩ Hoàn tác</button>
          <button type="button" class="sb-tbtn" data-a="pad-clear" title="Xóa toàn bộ bảng nháp">🗑 Xóa</button>
          <button type="button" class="sb-tbtn" data-a="pad-layout" title="Đổi bố cục trái-phải hoặc trên-dưới">${layout === 'stack' ? '◧ Chia đôi' : '⬒ Xếp dọc'}</button>
        </div>
        <span style="flex:1"></span>
        ${syncCtrl}
        <button type="button" class="sb-close" data-a="${isStudent ? 'hs-pad' : 'pad'}" title="Thu nhỏ bảng nháp (Esc)">✕ Thu nhỏ</button>
      </div>
      <div class="sb-body${layout === 'stack' ? ' stack' : ''}" style="--sbs:${splitPct}%">
        <div class="sb-qpane">${qPane}</div>
        <div class="sb-split" id="sbsplit" role="separator" title="Kéo để chỉnh tỉ lệ Câu hỏi / Bảng nháp"></div>
        <div class="sb-board-pane bg-${bg}" id="sbBoard">
          ${sbUnderlayHtml(q, layer, isStudent)}
          <div class="sb-layer-bar" role="group" aria-label="Lớp nền viết đè">
            <button type="button" class="sb-lbtn${layer === 'q' ? ' on' : ''}" data-a="pad-layer" data-v="q" title="Hiện đề bài/hình để viết đè trực tiếp">🖼 Đề</button>
            ${canShowAns ? `<button type="button" class="sb-lbtn is-ans${layer === 'ans' ? ' on' : ''}" data-a="pad-layer" data-v="ans" title="Hiện hình/đáp án để viết đè giải thích">✅ Đáp án</button>` : ''}
            <button type="button" class="sb-lbtn${layer === 'off' ? ' on' : ''}" data-a="pad-layer" data-v="off" title="Ẩn lớp nền để lấy bảng trắng/ô ly rộng hoàn toàn">▭ Trống</button>
          </div>
          <canvas id="padc" class="sb-canvas${PAD_UI.pen === 'erase' ? ' erasing' : ''}"></canvas>
          <div class="sb-empty-hint${layer !== 'off' ? ' has-ul' : ''}" id="sbEmpty">${layer !== 'off' ? '✏️ Khoanh tròn / viết đè trực tiếp lên hình — đồng bộ GV & HS' : '✏️ Viết nháp hoặc vẽ hình tại đây — đồng bộ trực tiếp giữa GV & HS'}</div>
          <div class="sb-live-ind" id="sbLive"></div>
        </div>
      </div>
    </div>`;
  }

  function mountPad() {
    const board = $('#sbBoard'), cv = $('#padc'); if (!board || !cv || !cur) return;
    const r0 = board.getBoundingClientRect(), id = cur.q.id;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cw = Math.max(1, r0.width), ch = Math.max(1, r0.height);
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(ch * dpr);
    const ctx = cv.getContext('2d');
    const getStrokes = () => (padStrokes[id] = padStrokes[id] || []);
    const emptyEl = $('#sbEmpty'), liveEl = $('#sbLive');
    let drawing = null, lastLiveSent = 0, liveTimer = 0;

    const redraw = () => {
      const strokes = getStrokes();
      if (emptyEl) emptyEl.style.display = strokes.length ? 'none' : '';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      strokes.forEach((s) => {
        if (!s || !s.p || !s.p.length) return;
        ctx.save();
        const sw = Number(s.w) || 3.2;
        if (s.c === 'erase') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = 'rgba(0,0,0,1)';
          ctx.lineWidth = Math.max(18, sw * 4.5);
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = s.c;
          ctx.lineWidth = sw;
        }
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (s.p.length === 1) {
          ctx.beginPath();
          ctx.arc(s.p[0][0] * cw, s.p[0][1] * ch, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
          ctx.fillStyle = s.c === 'erase' ? 'rgba(0,0,0,1)' : s.c;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(s.p[0][0] * cw, s.p[0][1] * ch);
          for (let i = 1; i < s.p.length - 1; i++) {
            const mx = (s.p[i][0] + s.p[i + 1][0]) * 0.5 * cw;
            const my = (s.p[i][1] + s.p[i + 1][1]) * 0.5 * ch;
            ctx.quadraticCurveTo(s.p[i][0] * cw, s.p[i][1] * ch, mx, my);
          }
          const last = s.p[s.p.length - 1];
          ctx.lineTo(last[0] * cw, last[1] * ch);
          ctx.stroke();
        }
        ctx.restore();
      });
    };
    const pos = (e) => {
      const b = cv.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - b.left) / Math.max(1, b.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - b.top) / Math.max(1, b.height)));
      return [Math.round(nx * 10000) / 10000, Math.round(ny * 10000) / 10000];
    };
    const sendStroke = (st, live) => {
      if (ROLE === 'gv' && (!S.sync || !S.sessionLive)) return;
      if (ROLE === 'hs' && (!HS.q || !HS.sessionId || HS.sessionPaused)) return;
      bcast({ t: 'pad-stroke', qid: id, stroke: { id: st.id, by: st.by, c: st.c, w: st.w, p: st.p.slice() }, live });
    };
    cv.addEventListener('pointerdown', (e) => {
      const pt = pos(e);
      drawing = { id: ROLE + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), by: ROLE, c: PAD_UI.pen, w: PAD_UI.size, p: [pt] };
      getStrokes().push(drawing);
      lastLiveSent = Date.now();
      redraw();
      sendStroke(drawing, true);
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      drawing.p.push(pos(e));
      redraw();
      const now = Date.now();
      if (now - lastLiveSent >= 55) { lastLiveSent = now; sendStroke(drawing, true); }
    });
    const up = () => {
      if (!drawing) return;
      const doneSt = drawing;
      drawing = null;
      redraw();
      sendStroke(doneSt, false);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);

    const bar = $('.sb-bar');
    if (bar) {
      bar.querySelectorAll('[data-pen]').forEach((b) => b.addEventListener('click', () => {
        PAD_UI.pen = b.dataset.pen;
        bar.querySelectorAll('[data-pen]').forEach((x) => x.classList.toggle('on', x === b));
        cv.classList.toggle('erasing', PAD_UI.pen === 'erase');
      }));
      bar.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
        PAD_UI.size = parseFloat(b.dataset.size) || 3.2;
        bar.querySelectorAll('[data-size]').forEach((x) => x.classList.toggle('on', x === b));
      }));
    }
    if (typeof ResizeObserver !== 'undefined') {
      padRO = new ResizeObserver(() => {
        const nr = board.getBoundingClientRect();
        if (Math.abs(nr.width - cw) > 1 || Math.abs(nr.height - ch) > 1) {
          cw = Math.max(1, nr.width); ch = Math.max(1, nr.height);
          cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
          redraw();
        }
      });
      padRO.observe(board);
    }
    redraw();
    window.__padRedraw = (fromRole, isLive) => {
      redraw();
      if (liveEl && fromRole && fromRole !== ROLE) {
        liveEl.textContent = fromRole === 'hs' ? '✍️ Học sinh đang viết…' : '✍️ Giáo viên đang viết…';
        liveEl.classList.add('show');
        clearTimeout(liveTimer);
        liveTimer = setTimeout(() => liveEl.classList.remove('show'), isLive ? 1400 : 800);
      }
    };
    window.__padUndo = () => {
      const strokes = getStrokes();
      strokes.pop();
      redraw();
      if ((ROLE === 'gv' && S.sync && S.sessionLive) || (ROLE === 'hs' && HS.q && HS.sessionId && !HS.sessionPaused)) bcast({ t: 'pad-strokes', qid: id, strokes: strokes.slice() });
    };
    window.__padClear = () => {
      const strokes = getStrokes();
      strokes.length = 0;
      redraw();
      if ((ROLE === 'gv' && S.sync && S.sessionLive) || (ROLE === 'hs' && HS.q && HS.sessionId && !HS.sessionPaused)) bcast({ t: 'pad-strokes', qid: id, strokes: [] });
    };
  }

  // ---------- tìm nhanh Ctrl K ----------
  function palItems() {
    const q = noAcc(PAL.q).trim();
    const all = SECS.flatMap((s) => s.types.map((t) => ({ sec: s.sec, code: t.code, t: t.t, tv: t.tv, secTitle: s.title })));
    let items;
    if (!q) {
      const rec = S.recent.map((c) => all.find((x) => x.code === c)).filter(Boolean).map((x) => Object.assign({ grp: 'Gần đây' }, x));
      const fav = S.fav.map((c) => all.find((x) => x.code === c)).filter(Boolean).map((x) => Object.assign({ grp: 'Yêu thích' }, x));
      const due = dueList().map((d) => all.find((x) => x.code === d.code)).filter(Boolean).map((x) => Object.assign({ grp: 'Cần ôn lại' }, x));
      const seen = new Set(); items = [];
      [...due, ...fav, ...rec].forEach((x) => { if (!seen.has(x.code)) { seen.add(x.code); items.push(x); } });
      all.forEach((x) => { if (!seen.has(x.code)) items.push(Object.assign({ grp: items.length && items[items.length - 1].grp !== 'Tất cả dạng' ? 'Tất cả dạng' : '' }, x)); });
    } else {
      const toks = q.split(/\s+/);
      items = all.filter((x) => { const hay = noAcc(`${x.sec} ${x.t} ${x.tv} ${x.secTitle}`); return toks.every((t) => hay.includes(t)); }).map((x) => Object.assign({ grp: '' }, x));
    }
    return items.slice(0, 60);
  }
  function palHtml() {
    const items = palItems(); PAL.i = Math.max(0, Math.min(PAL.i, items.length - 1));
    let last = '';
    return items.map((x, i) => {
      const g = x.grp && x.grp !== last ? `<div class="pg-h">${x.grp}</div>` : ''; if (x.grp) last = x.grp; const mm = mastery(x.code);
      return `${g}<button class="pi${i === PAL.i ? ' on' : ''}" data-a="pal-go" data-v="${esc(x.code)}" data-s="${esc(x.sec)}"><i class="dot ${mm.cls}"></i><span><b>${x.sec}</b> · ${esc(x.t)}<small>${esc(x.tv || x.secTitle)}</small></span><em>${mm.label}</em></button>`;
    }).join('') || '<div class="empty">Không thấy dạng nào khớp.</div>';
  }
  function palOverlay() {
    return `<div class="ovl pal-ovl" data-a="pal-bg"><div class="pal"><input id="palq" placeholder="Gõ để tìm dạng… (vd. surds, inequal, quadratic)" value="${esc(PAL.q)}" autocomplete="off"><div class="pal-list" id="pall">${palHtml()}</div><div class="pal-foot"><span>↑ ↓ chọn</span><span>Enter mở</span><span>Esc đóng</span></div></div></div>`;
  }
  const helpOverlay = () => `<div class="ovl" data-a="help-bg"><div class="sum" style="max-width:520px"><div style="display:flex;align-items:center"><h2>Phím tắt</h2><span style="flex:1"></span><button class="btn sm" data-a="help-x">Đóng ✕</button></div>
    <table><tr><td><kbd>Ctrl</kbd>+<kbd>K</kbd> hoặc <kbd>/</kbd></td><td>Tìm và nhảy tới dạng</td></tr><tr><td><kbd>B</kbd></td><td>Mở bảng lớn chọn nhanh &amp; kéo-thả</td></tr><tr><td><kbd>Enter</kbd></td><td>Check đáp án (khi đang gõ)</td></tr><tr><td><kbd>N</kbd></td><td>Câu kế (khi đã xong)</td></tr><tr><td><kbd>H</kbd></td><td>Hint kế tiếp</td></tr><tr><td><kbd>S</kbd></td><td>Show solution</td></tr><tr><td><kbd>M</kbd></td><td>Đánh dấu dạng cần ôn lại</td></tr><tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Đổi mức Easy / Medium / Hard</td></tr><tr><td><kbd>P</kbd></td><td>Đổi Learn / Worked example / Practise</td></tr><tr><td><kbd>[</kbd> <kbd>]</kbd></td><td>Dạng trước / sau</td></tr><tr><td><kbd>F</kbd></td><td>Chế độ chiếu</td></tr><tr><td><kbd>?</kbd></td><td>Bảng này</td></tr></table></div></div>`;

  // ---------- tổng kết ----------
  function learnSum() {
    const entries = Object.keys(S.learn).map((code) => {
      const l = S.learn[code], v = learnViewed(code);
      if (!v && !l.skipped && !l.sec) return null;
      return { code, l, v, tm: TYPE[code] || { t: code, sec: '' } };
    }).filter(Boolean);
    if (!entries.length) return '';
    const totSec = entries.reduce((a, x) => a + (x.l.sec || 0), 0);
    const rows = SUM.learnOpen ? entries.map(({ l, v, tm }) => `<tr><td>${tm.sec} · ${esc(tm.t)}</td><td>${l.skipped && !v ? 'bỏ qua Learn' : `đã xem ${v}/${l.np || '?'} trang${l.skipped ? ' (có bỏ qua)' : ''}`}</td><td class="n">${fmtT(l.sec)}</td></tr>`).join('') : '';
    return `<div class="sum-learn-box">
      <button type="button" class="sum-learn-hd" data-a="sum-learn-toggle" aria-expanded="${SUM.learnOpen ? 'true' : 'false'}">
        <span>📖 <b>Learn đã mở (${entries.length} mục)</b> · ${fmtT(totSec)} <span class="sum-ref-tag">Tham khảo</span></span>
        <span>${SUM.learnOpen ? 'Thu gọn ▴' : 'Xem chi tiết ▾'}</span>
      </button>
      ${SUM.learnOpen ? `<div class="sum-learn-body"><table><tr><th>Learn</th><th>Trạng thái</th><th class="n">Thời gian</th></tr>${rows}</table></div>` : ''}
    </div>`;
  }
  function sumRetryResolve(rm) {
    if (!rm) return { P: null, T: null, lvs: [], origQ: null, simPool: [], q: null, pos: 0, total: 0 };
    const P = window.M3P && window.M3P[rm.sec];
    const T = P && findT(rm.sec, rm.code);
    if (!P || !T) return { P, T: null, lvs: [], origQ: null, simPool: [], q: null, pos: 0, total: 0 };
    const lvs = levelsOf(T);
    const all = allQs(T);
    const lvPool = poolOf(T, rm.lv);
    const usePool = lvPool.length ? lvPool : all;
    const origQ = (rm.origId && all.find((x) => x.id === rm.origId)) || usePool[0] || all[0] || null;
    const others = usePool.filter((x) => !origQ || x.id !== origQ.id);
    const more = others.length >= 2 ? [] : all.filter((x) => (!origQ || x.id !== origQ.id) && lvOf(x) !== rm.lv);
    const simPool = others.length + more.length ? others.concat(more) : (usePool.length ? usePool : all);
    if (rm.mode === 'orig' && origQ) return { P, T, lvs, origQ, simPool, q: origQ, pos: 1, total: 1 };
    const simIdx = simPool.length ? (((rm.idx || 0) % simPool.length + simPool.length) % simPool.length) : 0;
    const q = simPool.length ? simPool[simIdx] : null;
    return { P, T, lvs, origQ, simPool, q, pos: simPool.length ? simIdx + 1 : 0, total: simPool.length };
  }
  function sumRetryCheck(qid) {
    const rm = SUM.retry;
    if (!rm) return;
    const { q } = sumRetryResolve(rm);
    if (!q || q.id !== qid) return;
    const m = q.mode || 'pair';
    if (['mcq', 'open', 'draw'].includes(m)) return;
    const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
    if (st.ok) return;
    if (!st.vals.some((v) => (v || '').trim())) { st.fb = { k: 'warn', t: 'Nhập đáp án trước khi Kiểm tra.' }; return; }
    const r = G.gradeInputs(q, st.vals);
    st.fields = r.fields || [];
    st.diag = '';
    if (r.ok) {
      st.ok = true;
      st.fb = { k: 'ok', t: '✓ Chính xác!' };
      if (!rm.solvedIds.includes(qid)) rm.solvedIds.push(qid);
      return;
    }
    const okN = st.fields.filter((f) => f === true).length, n = st.fields.length;
    const base = r.note === 'bearing3' ? 'Viết bearing đủ 3 chữ số, ví dụ 065°.' : n > 1 && okN > 0 ? `Đúng ${okN}/${n} ô, còn ${n - okN} ô chưa đúng.` : 'Chưa đúng. Thử kiểm tra lại nhé.';
    st.fb = { k: 'bad', t: base };
    st.diag = diagnose(q, st.vals);
  }
  function sumRetryModalHtml() {
    const rm = SUM.retry;
    if (!rm) return '';
    const res = sumRetryResolve(rm);
    const tm = TYPE[rm.code] || { t: rm.code, sec: rm.sec };
    if (!res.P) {
      ensurePack(rm.sec, render);
      return `<div class="hs-qmodal-ovl sum-rm-ovl" data-a="sum-rm-bg"><div class="hs-qmodal" role="dialog" aria-modal="true" data-sum-rm="1"><div class="hs-qm-hd"><div class="hs-row-t"><span class="hs-code">${esc(rm.code)}</span><b>${esc(tm.t)}</b></div><button type="button" class="hs-qbtn" data-a="sum-rm-close">Đóng ×</button></div><div class="empty">Đang tải câu hỏi mục ${esc(rm.sec)}…</div></div></div>`;
    }
    const q = res.q;
    if (!q) {
      return `<div class="hs-qmodal-ovl sum-rm-ovl" data-a="sum-rm-bg"><div class="hs-qmodal" role="dialog" aria-modal="true" data-sum-rm="1"><div class="hs-qm-hd"><div class="hs-row-t"><span class="hs-code">${esc(rm.code)}</span><b>${esc(res.T ? res.T.t : tm.t)}</b></div><button type="button" class="hs-qbtn" data-a="sum-rm-close">Đóng ×</button></div><div class="empty">Chưa có câu luyện phù hợp cho dạng này.</div></div></div>`;
    }
    const st = (rm.st[q.id] = rm.st[q.id] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
    const m = q.mode || 'pair';
    const nh = (q.hint || []).length;
    const inHw = S.hw.some((x) => x.id === q.id);
    const srcLbl = q.src === 'gen' ? 'Sinh tự động' : (q.ref || (q.src === 'pp' ? 'Past paper' : 'Sách'));
    const qLv = lvOf(q) || rm.lv;
    const lvTabs = res.lvs.map((l) => `<button type="button" class="hs-tab${rm.lv === l ? ' on' : ''}" data-a="sum-rm-lv" data-v="${esc(l)}">${esc(l)}</button>`).join('');
    const visFig = q.fig || (st.ok && q.solFig) || '';
    const solTxt = q.ans || ((q.mcq || []).find((o) => o.correct) || {}).body || (q.keys || [])[0] || '—';

    let workHtml = '';
    if (m === 'mcq') {
      const wrong = Array.isArray(st.wrong) ? st.wrong : [];
      workHtml = `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => {
        const cls = o.id === st.pick && st.ok ? 'ok' : (wrong.includes(o.id) ? 'bad' : '');
        const showWhy = (st.pick === o.id || wrong.includes(o.id)) && o.why;
        return `<div class="mcq-item"><button type="button" class="opt ${cls}" data-a="sum-rm-opt" data-qid="${esc(q.id)}" data-v="${esc(o.id)}"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button>${showWhy ? `<div class="why">${o.why}</div>` : ''}</div>`;
      }).join('')}</div>`;
    } else if (m === 'open' || m === 'draw') {
      workHtml = `<div class="selfbox">${m === 'draw' ? 'Câu vẽ: làm ra nháp hoặc giấy rồi đối chiếu đáp án bên dưới.' : 'Câu mở: giải ra vở rồi đối chiếu đáp án bên dưới.'}</div><div class="acts"><button type="button" class="btn sm ok" data-a="sum-rm-self" data-qid="${esc(q.id)}" data-v="ok"${st.ok ? ' disabled' : ''}>✓ Làm đúng</button><button type="button" class="btn sm" data-a="sum-rm-self" data-qid="${esc(q.id)}" data-v="bad"${st.ok ? ' disabled' : ''}>✗ Chưa đúng</button></div>`;
    } else {
      const vals = Array.isArray(st.vals) ? st.vals : [];
      const fields = Array.isArray(st.fields) ? st.fields : [];
      const bad = st.fb && st.fb.k === 'bad';
      const mk = (i, ph, wide) => {
        const f = fields[i], cls = f === true ? 'ok' : (bad && f === false ? 'bad' : '');
        return `<input type="text" class="qinp${wide ? ' wide' : ''} ${cls}" data-sri="${esc(q.id)}" data-idx="${i}" value="${esc(vals[i] || '')}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false" ${st.ok ? 'readonly' : ''}>`;
      };
      let inner = '';
      if (m === 'coord') inner = `<span class="ig">(${mk(0, 'x')} , ${mk(1, 'y')})</span>`;
      else if (m === 'single') inner = `<span class="ig">${q.prefix ? `<span>${q.prefix}</span>` : ''}${mk(0, '?')}${q.suffix ? `<span>${esc(q.suffix)}</span>` : ''}</span>`;
      else if (nIn(q) === 1) inner = `<span class="ig">${q.prefix ? `<span>${q.prefix}</span>` : ''}${mk(0, q.placeholder || (m === 'equation' ? 'Write equation' : 'Type answer'), m !== 'num_range')}${q.suffix ? `<span>${esc(q.suffix)}</span>` : ''}</span>`;
      else if (q.labels) inner = q.labels.map((lb, i) => `<span class="ig"><span>${esc(lb)}</span>${mk(i, '?')}</span>`).join('');
      else if (m === 'unordered_pair') { const cv = q.vars && q.vars.length === 2 && q.vars[0] !== 'x'; inner = `<span class="ig">${cv ? `<var class="mv">${esc(q.vars[0])}</var> =` : '<var class="mv">x</var><sub>1</sub> ='}${mk(0, '?')}</span><span class="ig">${cv ? `<var class="mv">${esc(q.vars[1])}</var> =` : '<var class="mv">x</var><sub>2</sub> ='}${mk(1, '?')}</span>`; }
      else { const [a, b] = q.vars || ['x', 'y']; inner = `<span class="ig"><var class="mv">${esc(a)}</var> = ${mk(0, '?')}</span><span class="ig"><var class="mv">${esc(b)}</var> = ${mk(1, '?')}</span>`; }
      let syms = SYM[m]; const qp = ((q.p || '') + ' ' + (q.placeholder || '')).replace(/<[^>]+>/g, '').toLowerCase();
      if (m === 'roots_expr' && !/surd|exact|±|√/.test(qp)) syms = null;
      if (syms && m === 'seq_list') { const keyNum = (q.keys || []).some((k) => /\d/.test(String(k))); syms = syms.filter((s) => (s === '°' ? (keyNum && /°|deg|angle|bearing|360/.test(qp)) : (s === '√(' ? /surd|exact|√/.test(qp) : true))); if (syms.length <= 1) syms = null; }
      const sb = syms && !st.ok ? `<div class="insb"><span>Chèn nhanh:</span>${syms.map((s) => `<button type="button" data-a="sum-rm-ins" data-qid="${esc(q.id)}" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : '';
      workHtml = `<div class="ans${m === 'labels' ? ' is-labels' : ''}">${inner}</div>${sb}`;
    }

    const hintItems = [];
    for (let i = 0; i < Math.min(st.hints || 0, nh); i++) {
      const h = q.hint[i];
      hintItems.push(`<div class="sum-rm-hint-item"><b>Hint ${i + 1}:</b> ${h.say || ''}</div>`);
    }
    const hintsHtml = hintItems.length ? `<div class="sum-rm-hints">${hintItems.join('')}</div>` : '';

    return `<div class="hs-qmodal-ovl sum-rm-ovl" data-a="sum-rm-bg">
      <div class="hs-qmodal" role="dialog" aria-modal="true" data-sum-rm="1" data-qid="${esc(q.id)}" data-orig-id="${esc(res.origQ ? res.origQ.id : '')}" data-mode="${esc(rm.mode)}" data-lv="${esc(rm.lv)}">
        <div class="hs-qm-hd">
          <div class="hs-row-t">
            <span class="hs-code">${esc(rm.code)}</span>
            <b>${esc(res.T ? res.T.t : tm.t)}</b>
            <span class="chip ${esc(rm.lv)}">${esc(rm.lv)}</span>
            <span class="hs-row-sub">Từ Câu #${rm.qNum}</span>
            ${rm.solvedIds.length ? `<span class="sum-rm-okpill">✓ Đã đúng ${rm.solvedIds.length} câu</span>` : ''}
          </div>
          <button type="button" class="hs-qbtn" data-a="sum-rm-close">Đóng ×</button>
        </div>
        <div class="sum-rm-bar">
          <div class="sum-rm-grp">
            <div class="hs-tabs" aria-label="Chọn câu luyện lại">
              <button type="button" class="hs-tab${rm.mode !== 'orig' ? ' on' : ''}" data-a="sum-rm-mode" data-v="sim">Câu tương tự</button>
              <button type="button" class="hs-tab${rm.mode === 'orig' ? ' on' : ''}" data-a="sum-rm-mode" data-v="orig">Làm lại Câu #${rm.qNum}</button>
            </div>
            <div class="hs-tabs" aria-label="Chọn mức độ">${lvTabs}</div>
          </div>
          <div class="sum-rm-grp">
            <button type="button" class="hs-qbtn" data-a="sum-rm-next"${rm.mode === 'orig' || res.simPool.length <= 1 ? ' disabled' : ''}>Đổi câu khác ↻</button>
            <button type="button" class="hs-qbtn" data-a="sum-rm-hw" data-qid="${esc(q.id)}">${inHw ? '✓ Trong BTVN' : '+ BTVN'}</button>
          </div>
        </div>
        <div class="hs-qm-card sim">
          <div class="hs-qm-eyebrow">
            <span>${esc(srcLbl)} · <span class="chip ${esc(qLv)}">${esc(qLv)}</span></span>
            <span>${rm.mode === 'orig' ? `CÂU GỐC #${rm.qNum}` : `CÂU TƯƠNG TỰ ${res.pos}/${res.total}`}</span>
          </div>
          <div class="hs-qm-prompt">${q.p || ''}</div>
          ${(q.eq || []).map((eqItem) => `<div class="eq">${eqItem}</div>`).join('')}
          ${visFig ? `<div class="hs-qm-fig">${visFig}</div>` : ''}
          ${workHtml}
          <div class="acts" style="margin-top:4px">
            ${!['mcq', 'open', 'draw'].includes(m) ? `<button type="button" class="btn sm pri" data-a="sum-rm-chk" data-qid="${esc(q.id)}"${st.ok ? ' disabled' : ''}>✓ Kiểm tra</button>` : ''}
            ${nh ? `<button type="button" class="btn sm" data-a="sum-rm-hint" data-qid="${esc(q.id)}"${(st.hints || 0) >= nh ? ' disabled' : ''}>💡 Hint (${st.hints || 0}/${nh})</button>` : ''}
            <button type="button" class="btn sm" data-a="sum-rm-sol" data-qid="${esc(q.id)}">${st.showSol ? 'Ẩn lời giải' : 'Xem lời giải'}</button>
            ${st.ok && rm.mode !== 'orig' && res.simPool.length > 1 ? `<button type="button" class="btn sm ok" data-a="sum-rm-next" style="margin-left:auto">Câu tương tự tiếp ›</button>` : ''}
          </div>
          ${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}
          ${st.diag ? `<div class="diag">🔎 Chẩn đoán: ${esc(st.diag)}</div>` : ''}
          ${hintsHtml}
          ${st.showSol ? `<div class="fb ok">Đáp án: ${solTxt}</div>${q.solFig && !visFig ? `<div class="hs-qm-fig">${q.solFig}</div>` : ''}${stepsHtml(q.steps || [])}` : ''}
        </div>
        <div class="sum-rm-foot">
          <span>Đang mở đè trên Tổng kết buổi — bấm Đóng hoặc Esc để quay lại đúng chỗ đang xem.</span>
          <button type="button" class="btn sm" data-a="sum-rm-close">‹ Quay lại Tổng kết</button>
        </div>
      </div>
    </div>`;
  }
  function sumHwSuggestions() {
    const groups = {}, out = [], flaggedCodes = new Set();
    S.log.forEach((e) => { const k = e.code + '|' + e.level; (groups[k] = groups[k] || []).push(e); });
    Object.keys(groups).sort((a, b) => {
      const [ca, la] = a.split('|'), [cb, lb] = b.split('|');
      return ca === cb ? LV.indexOf(la) - LV.indexOf(lb) : ca.localeCompare(cb, undefined, { numeric: true });
    }).forEach((k) => {
      const [code, lv] = k.split('|'), E = groups[k], tm = TYPE[code] || { t: code, sec: E[0].sec || S.sec };
      const bad = E.filter((e) => resOf(e) === 'sol' || resOf(e) === 'open' || (!e.skipped && e.attempts >= 3)).length;
      const sk = E.filter((e) => resOf(e) === 'skip').length;
      if (bad) {
        flaggedCodes.add(code);
        out.push({ sec: tm.sec, code, title: tm.t, lv, kind: 'bad', reason: `${bad} câu vướng`, count: Math.min(4, Math.max(2, bad + 1)) });
      } else if (sk) {
        flaggedCodes.add(code);
        out.push({ sec: tm.sec, code, title: tm.t, lv, kind: 'skip', reason: `bỏ qua ${sk} câu`, count: Math.min(3, Math.max(2, sk)) });
      } else if (E.length >= 2 && lv !== 'Hard' && !S.log.some((e) => e.code === code && LV.indexOf(e.level) > LV.indexOf(lv))) {
        const nextLv = LV[LV.indexOf(lv) + 1];
        out.push({ sec: tm.sec, code, title: tm.t, lv: nextLv, kind: 'up', reason: `Ổn · lên ${nextLv}`, count: 2 });
      }
    });
    pendingFlags().forEach((f) => {
      if (flaggedCodes.has(f.code)) return;
      const tm = TYPE[f.code] || { t: f.code, sec: f.sec || S.sec };
      out.push({ sec: f.sec || tm.sec, code: f.code, title: tm.t, lv: f.level || 'Medium', kind: 'flag', reason: '🚩 Đánh dấu ôn', count: 2 });
    });
    const ord = { bad: 0, flag: 1, skip: 2, up: 3 };
    out.sort((a, b) => (ord[a.kind] - ord[b.kind]) || a.code.localeCompare(b.code, undefined, { numeric: true }));
    return out;
  }
  async function addHwForSkill(sec, code, lv, count) {
    sec = sec || (TYPE[code] || {}).sec || S.sec;
    if (sec && !(window.M3P && window.M3P[sec])) await ensureP(sec);
    const T = findT(sec, code);
    if (!T) return 0;
    const hwIds = new Set(S.hw.map((h) => h.id));
    const logIds = new Set(S.log.filter((e) => e.code === code).map((e) => e.id));
    const lvQs = poolOf(T, lv);
    const cand = [
      ...lvQs.filter((q) => !hwIds.has(q.id) && !logIds.has(q.id)),
      ...lvQs.filter((q) => !hwIds.has(q.id) && logIds.has(q.id)),
      ...allQs(T).filter((q) => !hwIds.has(q.id) && !logIds.has(q.id)),
    ];
    let added = 0;
    cand.slice(0, Math.max(1, count || 2)).forEach((q) => {
      if (!hwIds.has(q.id)) {
        hwIds.add(q.id);
        S.hw.push(mkHwEntry(q.id, sec, code, lvOf(q) || lv));
        added++;
      }
    });
    return added;
  }
  function sumRowHwSugg(sk) {
    const E = sk.items.map((x) => x.e);
    const byLv = (lv) => E.filter((e) => e.level === lv);
    const isBadE = (e) => resOf(e) === 'sol' || resOf(e) === 'open' || (!e.skipped && e.attempts >= 3);
    const badTotal = E.filter(isBadE).length;
    if (badTotal) {
      const badLv = [...LV].reverse().find((lv) => byLv(lv).some(isBadE)) || E[0].level || 'Medium';
      return { lv: badLv, kind: 'bad', reason: `${badTotal} câu vướng`, count: Math.min(4, Math.max(2, badTotal + 1)) };
    }
    if (isFlagged(sk.code)) {
      const flgLv = (S.flags && S.flags[sk.code] && S.flags[sk.code].level) || [...LV].reverse().find((lv) => byLv(lv).length) || 'Medium';
      return { lv: flgLv, kind: 'flag', reason: '🚩 Nhắc ôn', count: 2 };
    }
    const skipTotal = E.filter((e) => resOf(e) === 'skip').length;
    if (skipTotal) {
      const skLv = LV.find((lv) => byLv(lv).some((e) => resOf(e) === 'skip')) || E[0].level || 'Easy';
      return { lv: skLv, kind: 'skip', reason: `bỏ qua ${skipTotal} câu`, count: Math.min(3, Math.max(2, skipTotal)) };
    }
    const hiIdx = [...LV].reverse().findIndex((lv) => byLv(lv).length > 0);
    const highestLv = hiIdx >= 0 ? LV[LV.length - 1 - hiIdx] : (E[0].level || 'Easy');
    const hiPos = LV.indexOf(highestLv);
    if (E.length >= 2 && hiPos >= 0 && hiPos < LV.length - 1) {
      const nextLv = LV[hiPos + 1];
      return { lv: nextLv, kind: 'up', reason: `Ổn · lên ${nextLv}`, count: 2 };
    }
    return { lv: highestLv, kind: 'ok', reason: 'Ôn thêm', count: 2 };
  }
  function sumHwBarHtml() {
    if (!hwLoading && S.hw.length > hwList().length) ensureHwPacks();
    const suggs = sumHwSuggestions();
    const grp = {};
    S.hw.forEach((h) => { const k = h.code + '|' + h.level; grp[k] = (grp[k] || 0) + 1; });
    const chipsHtml = Object.entries(grp).map(([k, cnt]) => {
      const [code, lv] = k.split('|');
      return `<span class="sum-hw-chip"><b>${esc(code)}</b> · ${esc(lv)} (${cnt})<button type="button" class="sum-hw-rm" data-a="sum-hw-rm-grp" data-c="${esc(code)}" data-lv="${esc(lv)}" title="Bỏ nhóm BTVN này">×</button></span>`;
    }).join('');
    return `<div class="sum-hw-bar" data-drop="sum-hw" aria-label="Thanh tổng hợp BTVN đã chọn">
      <div class="sum-hw-bar-l">
        <b style="font-size:12.5px;color:#0f172a">📚 BTVN:</b>
        <span class="sum-hw-cnt">${S.hw.length} câu</span>
        ${chipsHtml || '<span class="hint" style="margin:0;font-size:12px">Bấm "+ Giao" ở cột bên phải trong bảng để thêm nhanh BTVN</span>'}
      </div>
      <div class="sum-hw-bar-r">
        ${suggs.length ? '<button type="button" class="btn sm pri" data-a="sum-hw-add-all">+ Giao tất cả gợi ý</button>' : ''}
        ${S.hw.length ? '<button type="button" class="btn sm" data-a="sum-hw-copy">📋 Chép Zalo</button><button type="button" class="btn sm" data-a="sum-hw-print">🖨 In / PDF</button><button type="button" class="hs-link mut" data-a="sum-hw-clear">Xóa hết</button>' : ''}
      </div>
    </div>`;
  }
  function unseenBankPool(sec, code, lv) {
    sec = sec || (TYPE[code] || {}).sec || S.sec;
    const T = findT(sec, code);
    if (!T) {
      if (sec && !(window.M3P && window.M3P[sec])) ensurePack(sec, render);
      return [];
    }
    const seenIds = new Set(S.log.filter((e) => e.code === code).map((e) => e.id));
    const ord = { pp: 0, book: 1, tb: 1, gen: 2 };
    return poolOf(T, lv)
      .filter((q) => !seenIds.has(q.id))
      .sort((a, b) => (ord[a.src] ?? 9) - (ord[b.src] ?? 9));
  }
  function sumHtml() {
    const L = S.log, tot = L.length, c = (f) => L.filter(f).length;
    const first = c((e) => resOf(e) === 'first'), retry = c((e) => resOf(e) === 'retry'), sol = c((e) => resOf(e) === 'sol'), skp = c((e) => resOf(e) === 'skip');
    const hints = L.reduce((a, e) => a + e.hints, 0), dur = L.reduce((a, e) => a + e.dur, 0);
    const okCnt = first + retry, issueCnt = c((e) => { const r = resOf(e); return r === 'sol' || r === 'skip' || r === 'open' || r === 'retry'; });
    const keys = []; L.forEach((e) => { const k = e.code + '|' + e.level; if (!keys.includes(k)) keys.push(k); });
    keys.sort((a, b) => { const [ca, la] = a.split('|'), [cb, lb] = b.split('|'); return ca === cb ? LV.indexOf(la) - LV.indexOf(lb) : ca.localeCompare(cb, undefined, { numeric: true }); });
    let rows = '', lastSec = '';
    keys.forEach((k) => {
      const [code, l] = k.split('|'), tm = TYPE[code] || { t: code, sec: '', secTitle: '' }, E = L.filter((e) => e.code === code && e.level === l);
      if (tm.sec !== lastSec) { rows += `<tr class="secrow"><td colspan="9"><b>Mục ${tm.sec}</b> · ${esc(tm.secTitle || '')}</td></tr>`; lastSec = tm.sec; }
      const f = E.filter((e) => resOf(e) === 'first').length, r = E.filter((e) => resOf(e) === 'retry').length, s = E.filter((e) => resOf(e) === 'sol').length, sk = E.filter((e) => resOf(e) === 'skip').length;
      rows += `<tr><td>${esc(tm.t)}</td><td><span class="chip ${l}">${l}</span></td><td class="n">${E.length}</td><td class="n">${f}</td><td class="n">${r}</td><td class="n">${s}</td><td class="n">${sk}</td><td class="n">${E.reduce((a, e) => a + e.hints, 0)}</td><td class="n">${fmtT(E.reduce((a, e) => a + e.dur, 0))}</td></tr>`;
    });
    const list = L.map((e, i) => { const tm = TYPE[e.code] || { t: e.code, sec: e.sec }; return `<tr><td class="n">${i + 1}</td><td>${tm.sec} · ${esc(tm.t)}${e.exam ? ' <span class="chip we">thi</span>' : ''}</td><td><span class="chip ${e.level}">${e.level}</span></td><td>${e.src === 'gen' ? 'Sinh' : esc(e.ref || (e.src === 'pp' ? 'Past paper' : 'Sách'))}</td><td class="res ${resOf(e)}">${resTextOf(e)}</td><td class="n">${e.attempts}</td><td class="n">${e.hints}</td><td class="n">${fmtT(e.dur)}</td></tr>`; }).join('');
    const pend = pendingFlags();
    const flagBox = pend.length ? `<div class="sum-flag-strip"><b>🚩 Đánh dấu ôn (${pend.length}):</b>${pend.map((f) => { const tm = TYPE[f.code] || { t: f.code }; return `<span class="hs-code">${esc(f.code)}</span><span>${esc(tm.t)}</span>`; }).join('')}</div>` : '';
    const commentBoxHtml = `<div class="sum-comment-box">
      <div class="sum-comment-hd">
        <b>📝 Nhận xét buổi học gửi Phụ huynh</b>
        <label class="sum-sync-note"><input type="checkbox" data-a="sum-share-comment" ${S.shareCommentPh !== false ? 'checked' : ''}> Hiện trên Sổ liên lạc PH</label>
      </div>
      <textarea id="sumSessComment" class="gv-note-inp" style="min-height:52px" placeholder="Nhập nhận xét nhanh cho buổi học này (tự đồng bộ vào Báo cáo &amp; Sổ liên lạc Phụ huynh)…">${esc(S.sessionComment || '')}</textarea>
    </div>`;
    const rep = tot ? `<div class="repbox"><b>📨 Báo cáo cho phụ huynh</b><textarea class="hwta" id="reptxt" readonly>${esc(reportText())}</textarea><div class="acts"><button class="btn sm pri" data-a="rep-copy">Sao chép báo cáo</button><button type="button" class="btn sm" data-a="open-ph">👨‍👩‍👦 Xem Sổ PH</button><button type="button" class="btn sm" data-a="gv-copy-ph-link">🔗 Chép link PH</button></div></div>` : '';

    let logBodyHtml = '';
    if (tot) {
      const f = SUM.filter || 'all';
      const matchSum = (e) => {
        const r = resOf(e);
        if (f === 'issue') return r === 'sol' || r === 'skip' || r === 'open' || r === 'retry';
        if (f === 'ok') return r === 'first' || r === 'retry';
        if (f === 'bad') return r === 'sol';
        return true;
      };
      const toolsHtml = `<div class="sum-tools">
        <div class="hs-tabs" aria-label="Lọc câu trong buổi">
          <button type="button" class="hs-tab${f === 'all' ? ' on' : ''}" data-a="sum-filter" data-v="all">Tất cả (${tot})</button>
          <button type="button" class="hs-tab${f === 'issue' ? ' on' : ''}" data-a="sum-filter" data-v="issue">Cần chú ý (${issueCnt})</button>
          <button type="button" class="hs-tab${f === 'ok' ? ' on' : ''}" data-a="sum-filter" data-v="ok">Đúng (${okCnt})</button>
          <button type="button" class="hs-tab${f === 'bad' ? ' on' : ''}" data-a="sum-filter" data-v="bad">Xem lời giải (${sol})</button>
        </div>
        <div class="hs-tabs" aria-label="Kiểu xem tổng kết">
          <button type="button" class="hs-tab${SUM.view !== 'table' ? ' on' : ''}" data-a="sum-view" data-v="pills">Bảng viên</button>
          <button type="button" class="hs-tab${SUM.view === 'table' ? ' on' : ''}" data-a="sum-view" data-v="table">Bảng số liệu</button>
        </div>
      </div>`;

      if (SUM.view === 'table') {
        logBodyHtml = `${toolsHtml}
          <table><tr><th>Dạng</th><th>Mức</th><th class="n">Câu</th><th class="n">Lần 1</th><th class="n">Sau thử</th><th class="n">Lời giải</th><th class="n">Bỏ qua</th><th class="n">Hint</th><th class="n">Thời gian</th></tr>${rows}</table>
          <table><tr><th class="n">#</th><th>Mục · dạng</th><th>Mức</th><th>Nguồn</th><th>Kết quả</th><th class="n">Lần thử</th><th class="n">Hint</th><th class="n">Thời gian</th></tr>${list}</table>`;
      } else {
        const bankBarHtml = `<div class="sum-bank-bar">
          <div class="sum-bank-bar-l">
            <span>Kho câu chưa làm:</span>
            <span class="sum-lg-tip">Bấm <b>+ kho</b> ở từng ô hoặc <b>Kho ▾</b> ở cột BTVN để xem đề &amp; giao thêm</span>
          </div>
          <button type="button" class="btn sm${SUM.bankOn ? ' pri' : ''}" data-a="sum-bank-toggle">${SUM.bankOn ? '✓ Đang hiện câu trong kho' : '+ Hiện tất cả câu kho'}</button>
        </div>`;
        const legendHtml = `<div class="sum-legend">
          <span class="sum-lg-i"><i class="sum-dot ok"></i>Đúng lần 1</span>
          <span class="sum-lg-i"><i class="sum-dot retry"></i>Đúng sau thử / Hint</span>
          <span class="sum-lg-i"><i class="sum-dot bad"></i>Xem lời giải (sai)</span>
          <span class="sum-lg-i"><i class="sum-dot skip"></i>Bỏ qua</span>
          <span class="sum-lg-i"><i class="sum-dot" style="border-style:dotted;border-color:#0284c7;background:#e0f2fe"></i>Trong kho (chưa làm)</span>
          <span class="sum-lg-tip">Rê xem đề/thời gian · Bấm viên xem chi tiết · Giữ kéo sang BTVN</span>
        </div>`;
        const secGroups = [];
        L.forEach((e, idx) => {
          if (!matchSum(e)) return;
          const tm = TYPE[e.code] || { t: e.code, sec: e.sec || S.sec, secTitle: '' };
          const sec = tm.sec || e.sec || S.sec;
          let sg = secGroups.find((x) => x.sec === sec);
          if (!sg) { sg = { sec, secTitle: tm.secTitle || (secMeta(sec) || {}).title || '', skills: [] }; secGroups.push(sg); }
          let sk = sg.skills.find((x) => x.code === e.code);
          if (!sk) { sk = { code: e.code, sec, title: tm.t || e.code, items: [] }; sg.skills.push(sk); }
          sk.items.push({ e, idx });
        });
        secGroups.sort((a, b) => a.sec.localeCompare(b.sec, undefined, { numeric: true }));

        const matrixRowsHtml = secGroups.map((sg) => {
          const skRows = sg.skills.map((sk) => {
            const flg = isFlagged(sk.code);
            const lvCells = LV.map((lv) => {
              const items = sk.items.filter(({ e }) => e.level === lv);
              const cellKey = sk.code + '|' + lv;
              const showBank = !!(SUM.bankOn || (SUM.bankCell && SUM.bankCell[cellKey]));
              const bankPool = unseenBankPool(sk.sec, sk.code, lv);
              const idxList = items.map((x) => x.idx).join(',');
              const balls = items.map(({ e, idx }) => {
                const res = resOf(e);
                const bCls = res === 'first' ? 'ok' : res === 'retry' ? 'retry' : res === 'sol' ? 'bad' : 'todo';
                const isSel = SUM.sel === idx;
                const inHwBall = S.hw.some((h) => h.id === e.id);
                const srcLbl = e.src === 'gen' ? 'Sinh tự động' : (e.ref || (e.src === 'pp' ? 'Past paper' : 'Sách'));
                return `<div class="hs-pilw">
                  <button type="button" class="hs-qball ${bCls}${isSel ? ' pin' : ''}${inHwBall ? ' in-hw' : ''}" data-pdrag="sum-q" data-i="${idx}" data-code="${esc(sk.code)}" data-sec="${esc(sk.sec)}" data-lv="${esc(e.level)}" data-dlabel="Câu #${idx + 1}" data-a="sum-pick" data-v="${idx}">${idx + 1}</button>
                  <div class="hs-pill-pop" role="tooltip">
                    <div class="hs-pop-hd"><span>Câu #${idx + 1} · ${esc(e.level)}</span><span class="hs-pop-time">⏱ ${fmtT(e.dur)}</span></div>
                    <div class="hs-pop-note">${esc(resTextOf(e))} · Thử: ${e.attempts} · Hint: ${e.hints}</div>
                    <div class="hs-pop-hint">${esc(srcLbl)} · Bấm xem đề${inHwBall ? ' · ✓ Đã trong BTVN' : ' · Giữ kéo sang BTVN'}</div>
                  </div>
                </div>`;
              }).join('');
              let bankHtml = '';
              if (showBank && bankPool.length) {
                const lim = SUM.bankMore && SUM.bankMore[cellKey] ? Math.min(bankPool.length, 24) : 6;
                const shownB = bankPool.slice(0, lim);
                const bPills = shownB.map((q, bi) => {
                  const isSelB = !!(SUM.selBank && SUM.selBank.qid === q.id);
                  const inHwB = S.hw.some((h) => h.id === q.id);
                  const lbl = q.src === 'pp' ? 'PP' : ('+' + (bi + 1));
                  const srcLbl = q.src === 'pp' ? (q.ref || 'Past paper') : (q.src === 'gen' ? 'Sinh tự động' : (q.ref || 'Sách'));
                  const prevP = esc(strip(q.p || '')).slice(0, 95);
                  return `<div class="hs-pilw">
                    <button type="button" class="hs-qball bank${q.src === 'pp' ? ' is-pp' : ''}${isSelB ? ' pin' : ''}${inHwB ? ' in-hw' : ''}" data-pdrag="sum-bank-q" data-qid="${esc(q.id)}" data-sec="${esc(sk.sec)}" data-code="${esc(sk.code)}" data-lv="${esc(lv)}" data-dlabel="${esc(sk.code + ' · ' + (q.src === 'pp' ? 'PP' : 'Kho'))}" data-a="sum-pick-bank" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}">${lbl}</button>
                    <div class="hs-pill-pop" role="tooltip">
                      <div class="hs-pop-hd"><span>Kho · ${esc(lv)}</span><span class="hs-pop-time">${esc(srcLbl)}</span></div>
                      <div class="hs-pop-note">${prevP || 'Câu hỏi hình ảnh / công thức'}</div>
                      <div class="hs-pop-hint">Bấm xem đề đầy đủ${inHwB ? ' · ✓ Đã trong BTVN' : ' · Giữ kéo sang BTVN'}</div>
                    </div>
                  </div>`;
                }).join('');
                const moreBtn = bankPool.length > lim ? `<button type="button" class="sum-bank-more" data-a="sum-bank-more" data-v="${esc(cellKey)}" title="Xem thêm câu trong kho">+${bankPool.length - lim}</button>` : '';
                bankHtml = `${items.length ? '<span class="sum-bank-sep"></span>' : ''}${bPills}${moreBtn}`;
              } else if (bankPool.length) {
                bankHtml = `<button type="button" class="sum-cell-peek" data-a="sum-bank-cell" data-v="${esc(cellKey)}" title="Hiện ${bankPool.length} câu chưa làm trong kho">+ kho (${bankPool.length})</button>`;
              }
              const cellEmpty = !items.length && !bankHtml;
              const gripHtml = items.length ? `<span class="sum-cell-drag" data-pdrag="sum-cell" data-sec="${esc(sk.sec)}" data-code="${esc(sk.code)}" data-lv="${esc(lv)}" data-is="${idxList}" data-dlabel="Ô ${esc(lv)} (${items.length} câu)" title="Kéo cả ô ${esc(lv)} sang cột BTVN">⋮⋮</span>` : '';
              return `<td class="col-lv col-lv-${lv}">${cellEmpty ? '<span class="sum-dash">—</span>' : `<div class="hs-qballs">${balls}${bankHtml}</div>`}${gripHtml}</td>`;
            }).join('');

            let detRowHtml = '';
            const selEntry = SUM.sel !== null ? sk.items.find(({ idx }) => idx === SUM.sel) : null;
            const selBank = !selEntry && SUM.selBank && SUM.selBank.code === sk.code ? SUM.selBank : null;
            if (selEntry) {
              const { e, idx: selIdx } = selEntry, res = resOf(e);
              const T = findT(sk.sec, sk.code), qObj = T ? allQs(T).find((x) => x.id === e.id) : null;
              const inHw = S.hw.some((h) => h.id === e.id);
              const figHtml = qObj ? (qObj.fig || qObj.solFig || '') : '';
              const qboxHtml = `<div class="sum-qbox">
                <div class="sum-qbox-hd">
                  <div class="hs-row-t"><b>Câu #${selIdx + 1}</b><span class="hs-code">${esc(sk.code)}</span><span class="chip ${e.level}">${esc(e.level)}</span><span class="res ${res}">${resTextOf(e)}</span><span class="hs-row-sub">${e.attempts} lần thử · ${e.hints} Hint · ${fmtT(e.dur)}</span></div>
                  <div class="hs-row-acts">
                    <button type="button" class="hs-qbtn" data-a="sum-hw-toggle" data-i="${selIdx}">${inHw ? '✓ Trong BTVN' : '+ BTVN'}</button>
                    <button type="button" class="btn sm pri" data-a="sum-retry" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(e.level)}" data-id="${esc(e.id)}" data-n="${selIdx + 1}">Luyện lại ›</button>
                    <button type="button" class="hs-link mut" data-a="sum-pick" data-v="">Đóng ×</button>
                  </div>
                </div>
                ${qObj ? `<div class="prompt" style="font-size:14px">${qObj.p || ''}</div>${(qObj.eq || []).map((eqItem) => `<div class="eq">${eqItem}</div>`).join('')}${figHtml ? `<div class="sum-qbox-fig">${figHtml}</div>` : ''}<div class="sum-qbox-ans">Đáp án: ${qObj.ans || (qObj.keys || [])[0] || '—'}</div>` : '<div class="hint">Đang tải nội dung câu hỏi…</div>'}
              </div>`;
              detRowHtml = `<tr class="sum-det-tr"><td colspan="6">${qboxHtml}</td></tr>`;
            } else if (selBank) {
              const T = findT(selBank.sec || sk.sec, sk.code), qObj = T ? allQs(T).find((x) => x.id === selBank.qid) : null;
              const inHw = S.hw.some((h) => h.id === selBank.qid);
              const figHtml = qObj ? (qObj.fig || qObj.solFig || '') : '';
              const srcLbl = qObj ? (qObj.src === 'pp' ? (qObj.ref || 'Past paper') : (qObj.src === 'gen' ? 'Sinh tự động' : (qObj.ref || 'Sách'))) : '';
              const qboxHtml = `<div class="sum-qbox">
                <div class="sum-qbox-hd">
                  <div class="hs-row-t"><b>Câu trong kho</b><span class="hs-code">${esc(sk.code)}</span><span class="chip ${selBank.lv}">${esc(selBank.lv)}</span>${srcLbl ? `<span class="hs-row-sub">${esc(srcLbl)}</span>` : ''}</div>
                  <div class="hs-row-acts">
                    <button type="button" class="hs-qbtn" data-a="sum-hw-toggle-id" data-qid="${esc(selBank.qid)}" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(selBank.lv)}">${inHw ? '✓ Trong BTVN' : '+ BTVN'}</button>
                    <button type="button" class="btn sm pri" data-a="sum-retry" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(selBank.lv)}" data-id="${esc(selBank.qid)}" data-n="Kho" data-orig="1">Luyện thử ›</button>
                    <button type="button" class="hs-link mut" data-a="sum-pick-bank" data-qid="">Đóng ×</button>
                  </div>
                </div>
                ${qObj ? `<div class="prompt" style="font-size:14px">${qObj.p || ''}</div>${(qObj.eq || []).map((eqItem) => `<div class="eq">${eqItem}</div>`).join('')}${figHtml ? `<div class="sum-qbox-fig">${figHtml}</div>` : ''}<div class="sum-qbox-ans">Đáp án: ${qObj.ans || (qObj.keys || [])[0] || '—'}</div>` : '<div class="hint">Đang tải nội dung câu hỏi…</div>'}
              </div>`;
              detRowHtml = `<tr class="sum-det-tr"><td colspan="6">${qboxHtml}</td></tr>`;
            }

            const sgHw = sumRowHwSugg(sk);
            const rowHw = S.hw.filter((h) => h.code === sk.code);
            const inCnt = rowHw.length;
            const logMap = new Map();
            sk.items.forEach(({ e, idx }) => { logMap.set(e.id, { e, idx }); });
            const Tsk = findT(sk.sec, sk.code);
            const allSkillMap = new Map();
            if (Tsk) allQs(Tsk).forEach((q) => allSkillMap.set(q.id, q));
            let bankOrd = 0;
            const landedPills = [];
            rowHw.forEach((h) => {
              const hit = logMap.get(h.id);
              if (hit) {
                const res = resOf(hit.e);
                const cls = res === 'first' ? 'ok' : res === 'retry' ? 'retry' : res === 'sol' ? 'bad' : 'skip';
                const isSelH = SUM.sel === hit.idx;
                landedPills.push(`<div class="hs-pilw sum-hw-ballw">
                  <button type="button" class="sum-hw-ball ${cls}${isSelH ? ' pin' : ''}" data-a="sum-pick" data-v="${hit.idx}">${hit.idx + 1}</button>
                  <button type="button" class="sum-hw-x" data-a="sum-hw-rm" data-v="${esc(h.id)}" title="Bỏ câu #${hit.idx + 1} khỏi BTVN">×</button>
                  <div class="hs-pill-pop" role="tooltip">
                    <div class="hs-pop-hd"><span>BTVN · Câu #${hit.idx + 1} · ${esc(hit.e.level)}</span><span class="hs-pop-time">⏱ ${fmtT(hit.e.dur)}</span></div>
                    <div class="hs-pop-note">${esc(resTextOf(hit.e))} · Thử: ${hit.e.attempts} · Hint: ${hit.e.hints}</div>
                    <div class="hs-pop-hint">Bấm xem đề · Bấm × góc trên để bỏ</div>
                  </div>
                </div>`);
              } else {
                const qB = allSkillMap.get(h.id);
                const isPP = !!(qB && qB.src === 'pp');
                if (!isPP) bankOrd += 1;
                const lbl = isPP ? 'PP' : ('K' + bankOrd);
                const isSelHB = !!(SUM.selBank && SUM.selBank.qid === h.id);
                const srcLbl = qB ? (qB.src === 'pp' ? (qB.ref || 'Past paper') : (qB.src === 'gen' ? 'Sinh tự động' : (qB.ref || 'Sách'))) : 'Kho';
                const prevP = qB ? esc(strip(qB.p || '')).slice(0, 90) : '';
                landedPills.push(`<div class="hs-pilw sum-hw-ballw">
                  <button type="button" class="sum-hw-ball ${isPP ? 'is-pp' : 'is-bank'}${isSelHB ? ' pin' : ''}" data-a="sum-pick-bank" data-qid="${esc(h.id)}" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(h.level || sgHw.lv)}">${lbl}</button>
                  <button type="button" class="sum-hw-x" data-a="sum-hw-rm" data-v="${esc(h.id)}" title="Bỏ câu này khỏi BTVN">×</button>
                  <div class="hs-pill-pop" role="tooltip">
                    <div class="hs-pop-hd"><span>BTVN · ${esc(h.level || sgHw.lv)}</span><span class="hs-pop-time">${esc(srcLbl)}</span></div>
                    <div class="hs-pop-note">${prevP || 'Câu hỏi trong kho'}</div>
                    <div class="hs-pop-hint">Bấm xem đề · Bấm × góc trên để bỏ</div>
                  </div>
                </div>`);
              }
            });
            const visLanded = landedPills.slice(0, 8);
            const tipAdd = `Thêm nhanh ${sgHw.count} câu ${sgHw.lv} (${sgHw.reason}) · hoặc kéo viên từ trái thả vào đây`;
            const isPickOpen = !!(SUM.bankPick && SUM.bankPick.code === sk.code);
            const hwCellHtml = `<td class="col-hw" data-drop="sum-hw" data-code="${esc(sk.code)}"><div class="sum-hw-cell">
              <div class="sum-hw-drop-hint">↓ Thả vào BTVN</div>
              ${inCnt
                ? `${visLanded.join('')}${landedPills.length > 8 ? `<span class="sum-hw-more" title="Tổng ${inCnt} câu BTVN">+${landedPills.length - 8}</span>` : ''}<button type="button" class="sum-hw-plus" data-a="sum-hw-add-sugg" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(sgHw.lv)}" data-n="${sgHw.count}" title="${esc(tipAdd)}">+</button>`
                : `<button type="button" class="sum-hw-add-mini" data-a="sum-hw-add-sugg" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(sgHw.lv)}" data-n="${sgHw.count}" title="${esc(tipAdd)}">+ ${sgHw.count} ${esc(sgHw.lv)}</button>`}
              <button type="button" class="sum-hw-add-mini${isPickOpen ? ' on' : ''}" data-a="sum-bank-pick" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(sgHw.lv)}">${isPickOpen ? 'Kho ▴' : 'Kho ▾'}</button>
            </div></td>`;

            let bankRowHtml = '';
            if (isPickOpen) {
              const bp = SUM.bankPick;
              const bpLv = bp.lv || sgHw.lv || 'Medium';
              const bpSrc = bp.src || 'all';
              const poolAll = unseenBankPool(sk.sec, sk.code, bpLv);
              const poolShown = poolAll.filter((q) => bpSrc === 'all' ? true : bpSrc === 'pp' ? q.src === 'pp' : bpSrc === 'book' ? (q.src === 'book' || q.src === 'tb') : q.src === 'gen').slice(0, 12);
              const lvsAvail = Tsk ? levelsOf(Tsk) : LV;
              const cardsH = poolShown.map((q) => {
                const onHw = S.hw.some((h) => h.id === q.id);
                const srcT = q.src === 'pp' ? (q.ref || 'Past paper') : (q.src === 'gen' ? 'Sinh tự động' : (q.ref || 'Sách'));
                return `<div class="sum-bp-card${onHw ? ' on' : ''}" data-pdrag="sum-bank-q" data-qid="${esc(q.id)}" data-sec="${esc(sk.sec)}" data-code="${esc(sk.code)}" data-lv="${esc(bpLv)}" data-dlabel="${esc(sk.code + ' · Kho')}">
                  <div class="sum-bp-ctop"><span class="hs-code">${esc(srcT)}</span><button type="button" class="hs-qbtn${onHw ? ' on' : ''}" data-a="sum-bp-toggle" data-qid="${esc(q.id)}" data-s="${esc(sk.sec)}" data-c="${esc(sk.code)}" data-lv="${esc(bpLv)}">${onHw ? '✓ Đã chọn' : '+ Giao BTVN'}</button></div>
                  <div class="sum-bp-prompt">${q.p || ''}${q.eq && q.eq[0] ? ' · ' + q.eq[0] : ''}</div>
                </div>`;
              }).join('');
              bankRowHtml = `<tr class="sum-bank-tr"><td colspan="6"><div class="sum-bp-box">
                <div class="sum-bp-hd">
                  <div class="hs-row-t"><b>📚 Kho câu chưa làm · ${esc(sk.code)}</b><span class="hs-row-sub">${esc(sk.title)}</span></div>
                  <div class="hs-row-acts">
                    <div class="hs-tabs">${lvsAvail.map((l) => `<button type="button" class="hs-tab${bpLv === l ? ' on' : ''}" data-a="sum-bp-lv" data-v="${esc(l)}">${esc(l)} (${unseenBankPool(sk.sec, sk.code, l).length})</button>`).join('')}</div>
                    <div class="hs-tabs">
                      <button type="button" class="hs-tab${bpSrc === 'all' ? ' on' : ''}" data-a="sum-bp-src" data-v="all">Tất cả (${poolAll.length})</button>
                      <button type="button" class="hs-tab${bpSrc === 'pp' ? ' on' : ''}" data-a="sum-bp-src" data-v="pp">Past paper</button>
                      <button type="button" class="hs-tab${bpSrc === 'book' ? ' on' : ''}" data-a="sum-bp-src" data-v="book">Sách</button>
                      <button type="button" class="hs-tab${bpSrc === 'gen' ? ' on' : ''}" data-a="sum-bp-src" data-v="gen">Sinh</button>
                    </div>
                    <button type="button" class="hs-link mut" data-a="sum-bank-pick" data-c="">Đóng ×</button>
                  </div>
                </div>
                <div class="sum-bp-grid">${cardsH || '<div class="hint" style="margin:0">Không còn câu chưa làm khớp bộ lọc này.</div>'}</div>
              </div></td></tr>`;
            }

            return `<tr class="sum-sk-tr${selEntry || selBank ? ' is-sel' : ''}" data-row-code="${esc(sk.code)}">
              <td class="col-sk"><div class="sum-sk-cell" data-pdrag="sum-skill" data-sec="${esc(sk.sec)}" data-code="${esc(sk.code)}" data-lv="${esc(sgHw.lv)}" data-n="${sgHw.count}" data-dlabel="${esc(sk.code)} (+${sgHw.count} câu)" title="Kéo dạng bài này sang cột BTVN để giao ${sgHw.count} câu gợi ý"><span class="hs-code" style="align-self:flex-start">${esc(sk.code)}</span><b>${esc(sk.title)}</b></div></td>
              ${lvCells}
              <td class="col-flg"><button type="button" class="sum-flg-ic${flg ? ' on' : ''}" data-a="sum-flag" data-v="${esc(sk.code)}" data-s="${esc(sk.sec)}" title="${flg ? 'Đang đánh dấu cần ôn — bấm để bỏ' : 'Đánh dấu dạng cần ôn lại'}">🚩</button></td>
              ${hwCellHtml}
            </tr>${detRowHtml}${bankRowHtml}`;
          }).join('');
          return `<tr class="sum-sec-tr"><td colspan="6"><span class="hs-code">Mục ${esc(sg.sec)}</span> ${esc(sg.secTitle)}</td></tr>${skRows}`;
        }).join('');
        const tableHtml = secGroups.length
          ? `<table class="sum-ptbl"><thead><tr><th class="col-sk">Dạng bài</th><th class="col-lv col-lv-Easy"><span class="chip Easy">Easy</span></th><th class="col-lv col-lv-Medium"><span class="chip Medium">Medium</span></th><th class="col-lv col-lv-Hard"><span class="chip Hard">Hard</span></th><th class="col-flg" title="Đánh dấu cần ôn lại">Ôn</th><th class="col-hw">📚 BTVN</th></tr></thead><tbody>${matrixRowsHtml}</tbody></table>`
          : '<div class="empty">Không có câu nào khớp bộ lọc.</div>';
        logBodyHtml = `${toolsHtml}${bankBarHtml}${legendHtml}${tableHtml}`;
      }
    }

    const hwBarHtml = tot ? sumHwBarHtml() : '';

    const recBadge = S.sessionStartedAt
      ? `<span class="sum-rec-badge">● Bản ghi chính thức · ${esc(fmtClockTime(S.sessionStartedAt))}${S.sessionEndedAt ? ' → ' + esc(fmtClockTime(S.sessionEndedAt)) : ''} · ${esc(fmtClk(S.sess))}</span>`
      : '<span class="sess-prep" style="margin-top:4px">Chưa bấm ▶ Vào buổi chính thức</span>';
    const resumeBtn = !S.sessionLive && S.sessionStartedAt
      ? '<button class="btn sm" data-a="session-resume" title="Quay lại tiếp tục ghi nhận trong buổi này">▶ Tiếp tục ghi</button>'
      : '';
    return `<div class="ovl"><div class="sum"><div style="display:flex;gap:10px;align-items:flex-start"><div><h2>Tổng kết buổi</h2>${recBadge}</div><span style="flex:1"></span>${resumeBtn}<button class="btn sm" data-a="sum-x">Đóng ✕</button></div>
      <div class="hint">Mọi câu đã thao tác đều được ghi lại theo chương, mục và mức độ.</div>
      ${tot ? `<div class="kpis"><div class="kpi"><b>${tot}</b><span>câu đã làm</span></div><div class="kpi"><b>${first}</b><span>đúng lần 1</span></div><div class="kpi"><b>${retry}</b><span>đúng sau thử/Hint</span></div><div class="kpi"><b>${sol}</b><span>xem lời giải</span></div><div class="kpi"><b>${skp}</b><span>bỏ qua</span></div><div class="kpi"><b>${hints}</b><span>lần Hint</span></div><div class="kpi"><b>${fmtT(dur)}</b><span>thời gian làm câu</span></div></div>` : '<div class="empty">Chưa có câu nào được làm trong buổi này.</div>'}
      ${flagBox}${learnSum()}${logBodyHtml}${hwBarHtml}
      ${commentBoxHtml}
      ${rep}
      <div class="acts" style="margin-top:10px"><button class="btn" data-a="copy">Sao chép tóm tắt</button><span class="sp"></span><button class="btn danger" data-a="reset">Hoàn tất &amp; sang buổi mới</button></div></div></div>${sumRetryModalHtml()}`;
  }

  // ---------- màn ngoài: kế hoạch buổi + bảng skill + chấm nhanh BTVN buổi trước ----------
  const normPlanItem = (p) => {
    const it = { code: p.code, sec: p.sec || (TYPE[p.code] || {}).sec || S.sec, min: p.min || 10 };
    if (Array.isArray(p.qids) && p.qids.length) it.qids = [...new Set(p.qids.map(String))];
    return it;
  };
  const planQidsOf = (code) => {
    const it = (S.plan || []).find((p) => p.code === code);
    return (it && Array.isArray(it.qids)) ? it.qids : [];
  };
  const planMin = () => S.plan.reduce((a, it) => a + it.min, 0);
  function addPlan(code, sec, min, atIdx) {
    if (S.plan.some((it) => it.code === code)) return false;
    const item = { code, sec: sec || (TYPE[code] || {}).sec || S.sec, min: min || 10 };
    if (typeof atIdx === 'number' && atIdx >= 0 && atIdx <= S.plan.length) S.plan.splice(atIdx, 0, item);
    else S.plan.push(item);
    return true;
  }
  const planElapsed = (code) => (S.log.filter((e) => e.code === code).reduce((a, e) => a + e.dur, 0) + ((S.learn[code] || {}).sec || 0)) / 60;
  const planDone = (it) => planElapsed(it.code) >= it.min || mastery(it.code).lvDone >= 2 || !!(S.manualDone && S.manualDone[it.code]);
  const insertAfterCurIdx = () => {
    if (S.stage !== 'run') return S.plan.length;
    const i = S.plan.findIndex((it) => it.code === S.code);
    return i >= 0 ? i + 1 : S.plan.length;
  };
  function addUpNext(code, sec, atIdx) {
    if (!code) return false;
    S.upNext = S.upNext || [];
    const ex = S.upNext.findIndex((it) => it.code === code);
    const item = { code, sec: sec || (TYPE[code] || {}).sec || S.sec };
    if (ex >= 0) {
      if (typeof atIdx !== 'number') return false;
      const [moved] = S.upNext.splice(ex, 1);
      const pos = ex < atIdx ? atIdx - 1 : atIdx;
      S.upNext.splice(Math.max(0, Math.min(S.upNext.length, pos)), 0, moved);
      return true;
    }
    if (typeof atIdx === 'number' && atIdx >= 0 && atIdx <= S.upNext.length) S.upNext.splice(atIdx, 0, item);
    else S.upNext.push(item);
    return true;
  }
  function addSecUpNext(sec, atIdx) {
    const s = secMeta(sec);
    if (!s) return;
    S.upNext = S.upNext || [];
    const add = s.types.filter((t) => !S.upNext.some((p) => p.code === t.code)).map((t) => ({ code: t.code, sec: s.sec }));
    if (!add.length) return;
    if (typeof atIdx === 'number' && atIdx >= 0 && atIdx <= S.upNext.length) S.upNext.splice(atIdx, 0, ...add);
    else S.upNext.push(...add);
  }
  function goUpNext(idx) {
    S.upNext = S.upNext || [];
    const i = typeof idx === 'number' ? idx : 0;
    const it = S.upNext[i];
    if (!it) {
      const nx = S.plan[S.plan.findIndex((p) => p.code === S.code) + 1];
      if (nx) goTo(nx.sec, nx.code, 'practise');
      return;
    }
    S.upNext.splice(i, 1);
    goTo(it.sec, it.code, 'practise');
  }
  function ppSuggest() {
    const inPlan = (c) => S.plan.some((it) => it.code === c), out = [];
    dueList().forEach((d) => { if (!inPlan(d.code)) out.push({ k: 'due', code: d.code, sec: d.sec, why: 'Sai ' + d.days + ' ngày trước (' + d.level + '), nên ôn lại' }); });
    const all = SECS.flatMap((s) => s.types.map((t) => ({ code: t.code, sec: s.sec })));
    all.filter((x) => { const m = mastery(x.code); return m.started && m.lvDone < 2 && !inPlan(x.code); }).slice(0, 3).forEach((x) => out.push({ k: 'wip', code: x.code, sec: x.sec, why: 'Đang làm dở, chưa vững' }));
    all.filter((x) => !mastery(x.code).started && !inPlan(x.code)).slice(0, 3).forEach((x) => out.push({ k: 'new', code: x.code, sec: x.sec, why: 'Dạng kế tiếp, chưa làm' }));
    return out.slice(0, 7);
  }
  let SKQ = '', DRAG = null;
  const fmtD = (ts) => { const d = new Date(ts); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  const weakItem = (x) => x.done < x.n || (x.done > 0 && x.right / x.done < 0.7) || (x.right / Math.max(1, x.n) < 0.7);
  function seedPrev() {
    const L = [
      [{ code: '14.5:CM', sec: '14.5' }, 4, 4, 3],
      [{ code: '14.6:QF', sec: '14.6' }, 4, 4, 4],
      [{ code: '14.6:QN', sec: '14.6' }, 4, 4, 2],
      [{ code: '14.6:HB', sec: '14.6' }, 4, 2, 1],
    ].filter((x) => TYPE[x[0].code]);
    return [{ date: Date.now() - 3 * 86400000, demo: true, items: L.map(([p, n, doneC, rightC]) => ({ code: p.code, sec: p.sec, n, done: doneC, right: rightC })) }];
  }
  function hwToPrev(hw) {
    const by = {}; hw.forEach((h) => { (by[h.code] = by[h.code] || { code: h.code, sec: h.sec, n: 0, done: 0, right: 0 }).n++; });
    return { date: Date.now(), demo: false, items: Object.values(by) };
  }
  function applySkFilter() {
    const toks = noAcc(SKQ).trim().split(/\s+/).filter(Boolean);
    document.querySelectorAll('.skg').forEach((g) => {
      let any = false;
      g.querySelectorAll('.skc').forEach((c) => { const m = toks.every((t) => c.dataset.q.includes(t)); c.style.display = m ? '' : 'none'; if (m) any = true; });
      g.style.display = !toks.length || any ? '' : 'none';
      if (toks.length) g.classList.add('open');
    });
    document.querySelectorAll('.gv-pick-row').forEach((row) => {
      const pf = GV.pickFilter || 'all';
      const fm = (row.dataset.fmatch || '').split(' ');
      const okFilter = pf === 'all' || fm.includes(pf);
      const okText = toks.length
        ? toks.every((t) => (row.dataset.q || '').includes(t))
        : (pf !== 'all' || row.dataset.sec === GV.pickSec);
      row.style.display = okFilter && okText ? '' : 'none';
    });
  }
  function skillBoard() {
    const inPlan = (c) => S.plan.some((it) => it.code === c);
    const groups = SECS.filter((s) => s.types.length).map((s) => {
      const open = S.skOpen[s.sec] !== undefined ? S.skOpen[s.sec] : s.sec === S.sec;
      const sc = secCls(s.sec);
      const chips = s.types.map((t) => {
        const mm = mastery(t.code), inp = inPlan(t.code), flg = isFlagged(t.code);
        return `<div class="skc${inp ? ' in' : ''}" draggable="${inp ? 'false' : 'true'}" data-drag="skill" data-code="${esc(t.code)}" data-sec="${esc(s.sec)}" data-q="${esc(noAcc(s.sec + ' ' + t.t + ' ' + (t.tv || '')))}"><i class="dot ${mm.cls}"></i><span><b>${esc(t.t)}</b>${flg ? ' <span class="flg-tag" title="Đã đánh dấu cần ôn lại">🚩</span>' : ''}<small>${esc(t.tv || '')}</small></span>${inp ? '<em>✓ trong KH</em>' : `<button class="ib sm" data-a="pp-add" data-v="${esc(t.code)}" data-s="${esc(s.sec)}" title="Thêm vào kế hoạch">+</button>`}</div>`;
      }).join('');
      return `<div class="skg${open ? ' open' : ''}"><div class="skh ${sc}" draggable="true" data-drag="sec" data-sec="${esc(s.sec)}" data-a="sk-toggle" data-v="${esc(s.sec)}" title="Bấm để mở / đóng · kéo để thả cả mục"><span class="car">▸</span><span class="sec-tag ${sc}">${esc(s.sec)}</span><b>${esc(s.title)}</b><small>${s.types.length} skill</small></div><div class="skl">${chips}</div></div>`;
    }).join('');
    return `<section class="pp-card sk"><h2>🧩 Bảng skill</h2><input id="skq" class="skq" placeholder="Lọc skill… (vd. quadratic)" value="${esc(SKQ)}" autocomplete="off"><div class="hint">Kéo skill hoặc cả mục sang Kế hoạch, hoặc bấm +.</div><div class="skgs">${groups}</div></section>`;
  }
  function prevHwCard() {
    const P = S.prevHw[0];
    if (!P) return '<section class="pp-card"><h2>📚 BTVN buổi trước</h2><div class="pp-empty">Chưa có BTVN của buổi trước.</div></section>';
    const n = P.items.reduce((a, x) => a + x.n, 0), doneC = P.items.reduce((a, x) => a + x.done, 0), rightC = P.items.reduce((a, x) => a + x.right, 0);
    const weak = P.items.filter(weakItem).filter((x) => !S.plan.some((it) => it.code === x.code));
    const rows = P.items.map((x, idx) => {
      const tm = TYPE[x.code] || { t: x.code, sec: x.sec }, wrong = Math.max(0, x.done - x.right), todo = Math.max(0, x.n - x.done);
      const sc = secCls(tm.sec || x.sec);
      const st = x.done === 0 ? 'todo' : weakItem(x) ? 'bad' : 'good', inp = S.plan.some((it) => it.code === x.code);
      return `<div class="pvr ${st}"><div class="pvt"><div style="display:flex;align-items:center;gap:6px"><span class="sec-tag ${sc}">${esc(tm.sec)}</span><b>${esc(tm.t)}</b></div><div class="pvb"><i class="r" style="width:${100 * x.right / Math.max(1, x.n)}%"></i><i class="w" style="width:${100 * wrong / Math.max(1, x.n)}%"></i></div><small>${x.right}/${x.n} đúng${wrong ? ' · ' + wrong + ' sai' : ''}${todo ? ' · ' + todo + ' chưa làm' : ''}</small><div class="pvr-ctrl"><span class="pvr-grp">Làm: <button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="done" data-d="-1" ${x.done <= 0 ? 'disabled' : ''}>−</button><b>${x.done}/${x.n}</b><button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="done" data-d="1" ${x.done >= x.n ? 'disabled' : ''}>+</button></span><span class="pvr-grp">Đúng: <button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="right" data-d="-1" ${x.right <= 0 ? 'disabled' : ''}>−</button><b>${x.right}/${x.done}</b><button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="right" data-d="1" ${x.right >= x.n ? 'disabled' : ''}>+</button></span></div></div>${inp ? '<em class="in">✓ trong KH</em>' : `<button class="btn sm${st !== 'good' ? ' pri' : ''}" data-a="pp-add" data-v="${esc(x.code)}" data-s="${esc(x.sec)}">+ Ôn lại</button>`}</div>`;
    }).join('');
    return `<section class="pp-card"><h2>📚 BTVN buổi trước <small>${fmtD(P.date)}${P.demo ? ' <span class="chip we">dữ liệu mẫu</span>' : ''}</small></h2>
      <div class="pp-hwline"><b>${doneC}/${n}</b> câu đã làm · <b>${rightC}</b> đúng${n - doneC ? ' · <span style="color:#b45309">' + (n - doneC) + ' chưa làm</span>' : ''}</div>${rows}
      <div class="acts" style="margin-top:8px"><button class="btn sm pri" data-a="pp-addweak" ${weak.length ? '' : 'disabled'}>+ Thêm ${weak.length} dạng còn yếu lên đầu kế hoạch</button></div></section>`;
  }
  function flaggedCard() {
    const pend = pendingFlags(), doneF = checkedFlags();
    if (!pend.length && !doneF.length) return '';
    const notInPlan = pend.filter((f) => !S.plan.some((it) => it.code === f.code));
    const rows = pend.map((f) => {
      const tm = TYPE[f.code] || { t: f.code, sec: f.sec }, sc = secCls(f.sec || tm.sec);
      const inp = S.plan.some((it) => it.code === f.code);
      return `<div class="flg-card"><div class="flg-h"><span class="sec-tag ${sc}">${esc(f.sec || tm.sec)}</span><b>${esc(tm.t)}</b><span class="chip ${esc(f.level || 'Easy')}">${esc(f.level || 'Easy')}</span></div>${f.note ? `<div class="hint" style="margin:4px 0 6px">📝 ${esc(f.note)}</div>` : '<div style="height:6px"></div>'}<div class="acts">${inp ? '<em class="in" style="font-size:12px;color:#15803d;font-weight:700">✓ trong KH</em>' : `<button class="btn sm pri" data-a="pp-add" data-v="${esc(f.code)}" data-s="${esc(f.sec || tm.sec)}">+ Vào KH</button>`}<button class="btn sm" data-a="flag-check" data-v="${esc(f.code)}">✓ Đã ổn</button></div></div>`;
    }).join('');
    return `<section class="pp-card" style="margin-bottom:12px;border-color:#fdba74;background:rgba(255,250,245,.92)"><h2>🚩 Dạng đánh dấu cần ôn (${pend.length})</h2>${rows || '<div class="hint">Tất cả dạng đánh dấu đều đã check ổn.</div>'}<div class="acts" style="margin-top:8px"><button class="btn sm pri" data-a="pp-addflagged" ${notInPlan.length ? '' : 'disabled'}>+ Thêm ${notInPlan.length} dạng lên đầu KH</button><button class="btn sm" data-a="panel" data-v="review">Xem / ghi chú (${pend.length + doneF.length})</button></div></section>`;
  }
  function buildSuggestedPhases(snap, sum, stu, sch, total) {
    const budget = total || S.total || 90;
    const todayISO = isoLocal(new Date());
    const todayCls = sch.find((it) => !it.done && it.dateISO === todayISO) || sch.find((it) => !it.done);
    const todaySecs = (todayCls && Array.isArray(todayCls.secs)) ? todayCls.secs : [];
    const etTopics = (stu && stu.entranceTest && stu.entranceTest.topics) || [];
    const etWeakSet = new Set(etTopics.filter((t) => t.pct < 70).map((t) => t.code));
    const etPassSecs = new Set();
    const etBySec = {};
    etTopics.forEach((t) => { (etBySec[t.sec] = etBySec[t.sec] || []).push(t.pct); });
    Object.entries(etBySec).forEach(([sec, arr]) => {
      if (arr.length && arr.every((p) => p >= 80)) etPassSecs.add(sec);
    });
    const secIdxOf = (sc) => SECS.findIndex((s) => s.sec === sc);
    let startIdx = -1;
    todaySecs.forEach((sc) => { const idx = secIdxOf(sc); if (idx > startIdx) startIdx = idx; });
    if (startIdx < 0 && sum && Array.isArray(sum.learned)) {
      sum.learned.forEach((r) => { const idx = secIdxOf(r.sec); if (idx > startIdx) startIdx = idx; });
    }
    if (startIdx < 0) startIdx = 0;

    const seen = new Set();
    let rem = budget;
    const phases = [
      { id: 'review', title: 'Chặng 1 · Ôn lỗi & Chữa BTVN', sub: 'Xử lý điểm vướng từ buổi trước', items: [] },
      { id: 'main', title: `Chặng 2 · Bài chính hôm nay${todaySecs.length ? ' (' + todaySecs.join(', ') + ')' : ''}`, sub: todayCls ? todayCls.note : 'Theo lộ trình chương trình', items: [] },
      { id: 'extra', title: 'Chặng 3 · Mở rộng / Dự phòng', sub: 'Khi còn thời gian cuối buổi', items: [] },
    ];
    const tryPush = (phase, code, sec, min, why) => {
      if (rem < 5 || !code || !TYPE[code] || seen.has(code)) return false;
      seen.add(code);
      const mins = rem >= min ? min : rem;
      rem -= mins;
      phase.items.push({ code, sec: sec || TYPE[code].sec, min: mins, why });
      return true;
    };
    const allPri = buildPriorityList(snap, sum, stu, sch);
    const revPri = allPri.filter((x) => x.kind !== 'et');
    revPri.slice(0, 3).forEach((x) => tryPush(phases[0], x.code, x.sec, 10, `${x.srcTag} · ${x.why}`));
    todaySecs.forEach((secCode) => {
      const sm = secMeta(secCode);
      if (!sm || !sm.types) return;
      const ordered = sm.types.slice().sort((a, b) => (etWeakSet.has(b.code) ? 1 : 0) - (etWeakSet.has(a.code) ? 1 : 0));
      ordered.forEach((t) => {
        const r = sum.map && sum.map[t.code];
        if (r && r.learned && r.pct !== null && r.pct >= 85 && !r.flagged && !etWeakSet.has(t.code)) return;
        const why = etWeakSet.has(t.code) ? 'Bài hôm nay · Đầu vào còn yếu' : 'Bài mới theo lịch hôm nay';
        tryPush(phases[1], t.code, secCode, 12, why);
      });
    });
    revPri.slice(3).forEach((x) => tryPush(phases[2], x.code, x.sec, 10, `${x.srcTag} · ${x.why}`));
    allPri.filter((x) => x.kind === 'et' && secIdxOf(x.sec) >= startIdx).forEach((x) => tryPush(phases[2], x.code, x.sec, 10, `${x.srcTag} · ${x.why}`));
    SECS.slice(startIdx).forEach((s) => {
      if (etPassSecs.has(s.sec)) return;
      s.types.forEach((t) => {
        if (rem < 5) return;
        const r = sum.map && sum.map[t.code];
        if (!r || !r.learned) tryPush(phases[2], t.code, s.sec, 10, `Bài mới tiếp theo · ${s.sec}`);
      });
    });
    if (phases[2].items.length < 1 && startIdx > 0) {
      SECS.slice(0, startIdx).forEach((s) => {
        if (etPassSecs.has(s.sec)) return;
        s.types.forEach((t) => {
          if (rem < 5) return;
          const r = sum.map && sum.map[t.code];
          if (!r || !r.learned) tryPush(phases[2], t.code, s.sec, 10, `Bài mới tiếp theo · ${s.sec}`);
        });
      });
    }
    return phases.filter((p) => p.items.length);
  }
  function autoFillPlan(replaceAll) {
    const total = S.total || 90;
    if (replaceAll) S.plan = [];
    let rem = Math.max(0, total - planMin());
    if (rem < 5) { toast = 'Kế hoạch đã đủ thời lượng buổi.'; return; }
    const stu = activeStudent(), sch = studentScheduleOf(stu), snap = gvSnap(), sum = buildSkillSummary(snap, sch);
    const phases = buildSuggestedPhases(snap, sum, stu, sch, total);
    let added = 0;
    phases.forEach((ph) => ph.items.forEach((c) => {
      if (rem < 5 || S.plan.some((it) => it.code === c.code)) return;
      const mins = rem >= c.min ? c.min : rem;
      addPlan(c.code, c.sec, mins);
      rem -= mins;
      added++;
    }));
    toast = added ? `Đã gợi ý ${added} dạng cho buổi ${total} phút.` : 'Không còn dạng mới để thêm.';
  }
  const SYLLABUS24 = Array.isArray(window.M3_SYLLABUS24) ? window.M3_SYLLABUS24 : [];
  function allSecCodesOfChapters(nums, exclude) {
    const numSet = new Set((nums || []).map(String)), exSet = new Set(exclude || []);
    const out = [];
    SYLLABUS24.forEach((ch) => {
      if (!numSet.has(String(ch.num))) return;
      (ch.secs || []).forEach((s) => { if (!exSet.has(s.sec)) out.push(s.sec); });
    });
    return out;
  }
  function defaultChProgressFor(stuId) {
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
    if (stuId === 'stu_phuc') return { doneSecs: allSecCodesOfChapters(range(1, 13), ['10.3', '10.4', '10.5']), reviewSecs: ['10.3', '10.4', '10.5'] };
    if (stuId === 'stu_giaminh') return { doneSecs: allSecCodesOfChapters(range(1, 11), ['5.3']), reviewSecs: ['5.3'] };
    if (stuId === 'stu_khanhlinh') return { doneSecs: allSecCodesOfChapters(range(1, 13)).concat(['15.1', '15.2']), reviewSecs: ['15.3'] };
    if (stuId === 'stu_baonam') return { doneSecs: allSecCodesOfChapters(range(1, 13).concat(range(15, 20))).concat(['21.1', '21.2', '21.3', '21.4', '24.1', '24.2']), reviewSecs: ['24.3'] };
    return { doneSecs: [], reviewSecs: [] };
  }
  function getStuChProgress(stu) {
    if (!stu) return { doneSecs: [], reviewSecs: [] };
    if (!stu.chProgress || !Array.isArray(stu.chProgress.doneSecs)) stu.chProgress = defaultChProgressFor(stu.id);
    if (!Array.isArray(stu.chProgress.reviewSecs)) stu.chProgress.reviewSecs = [];
    return stu.chProgress;
  }
  function chapterSummaryFor(ch, stu, sum) {
    const chNum = String(ch.num);
    if (LIVE_CH_NUMS().has(chNum)) {
      const bySecMap = {};
      const chPrefix = chNum + '.';
      const chSecs = (sum.bySec || []).filter((g) => String(g.sec).startsWith(chPrefix));
      chSecs.forEach((g) => { bySecMap[g.sec] = g; });
      const chItems = chSecs.flatMap((g) => g.items || []);
      const chLearned = chItems.filter((r) => r.learned);
      const chReview = chItems.filter((r) => r.needReview);
      const cp = getStuChProgress(stu), doneSet = new Set(cp.doneSecs), revSet = new Set(cp.reviewSecs);
      const hasLegacyChProg = !chLearned.length && (ch.secs || []).some((s) => doneSet.has(s.sec) || revSet.has(s.sec));
      if (hasLegacyChProg) {
        let doneN = 0, revN = 0;
        const segs = (ch.secs || []).map((s) => {
          if (revSet.has(s.sec)) { revN++; return 'warn'; }
          if (doneSet.has(s.sec)) { doneN++; return 'ok'; }
          return 'todo';
        });
        const totN = (ch.secs || []).length;
        const status = revN > 0 ? 'review' : (totN > 0 && doneN === totN) ? 'done' : doneN > 0 ? 'active' : 'todo';
        return { segs, status, countText: `${doneN}/${totN} mục`, reviewCount: revN, live: true };
      }
      const segs = (ch.secs || []).map((s) => {
        const g = bySecMap[s.sec];
        if (!g || !g.totalCount) return 'todo';
        if (g.items.some((r) => r.flagged)) return 'bad';
        if (g.items.some((r) => r.weak)) return 'warn';
        if (g.learnedCount === g.totalCount) return 'ok';
        if (g.learnedCount > 0) return 'act';
        return 'todo';
      });
      const status = chItems.length > 0 && chLearned.length === chItems.length && !chReview.length ? 'done'
        : chReview.length > 0 ? 'review'
        : chLearned.length > 0 ? 'active' : 'todo';
      return { segs, status, countText: `${chLearned.length}/${chItems.length} skill`, reviewCount: chReview.length, live: true };
    }
    const cp = getStuChProgress(stu), doneSet = new Set(cp.doneSecs), revSet = new Set(cp.reviewSecs);
    let doneN = 0, revN = 0;
    const segs = (ch.secs || []).map((s) => {
      if (revSet.has(s.sec)) { revN++; return 'warn'; }
      if (doneSet.has(s.sec)) { doneN++; return 'ok'; }
      return 'todo';
    });
    const totN = (ch.secs || []).length;
    const status = revN > 0 ? 'review' : (totN > 0 && doneN === totN) ? 'done' : doneN > 0 ? 'active' : 'todo';
    return { segs, status, countText: `${doneN}/${totN} mục`, reviewCount: revN, live: false };
  }
  function defaultRosterSeed() {
    const clone = (o) => JSON.parse(JSON.stringify(o));
    return {
      activeId: 'stu_phuc',
      list: [
        {
          id: 'stu_phuc', name: S.studentName || 'Phúc', grade: 'Lớp 9 · IGCSE 0580 Extended', target: 'Mục tiêu A/A*', color: '#2563eb',
          sec: '14.2', code: '14.2:NL', total: 90,
          teacherNote: 'Nền tảng tốt; cần nhắc đảo chiều dấu khi chia số âm và kiểm tra dấu Δ khi c < 0.',
          migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 },
          chProgress: defaultChProgressFor('stu_phuc'),
          entranceTest: ENTRANCE_TEST,
          plan: clone(S.plan || []), prevHw: clone((S.prevHw && S.prevHw.length) ? S.prevHw : seedPrev()),
          flags: clone(S.flags || {}), hw: clone(S.hw || []), log: clone(S.log || []),
          level: clone(S.level || {}), manualDone: clone(S.manualDone || {}),
          sessionLive: !!S.sessionLive, sessionPaused: !!S.sessionPaused, sessionStartedAt: +S.sessionStartedAt || 0, sessionEndedAt: +S.sessionEndedAt || 0, sess: +S.sess || 0, activeScheduleId: S.activeScheduleId || '', learn: clone(S.learn || {}), sessions: clone(S.sessions || []),
          schedule: null,
        },
        {
          id: 'stu_giaminh', name: 'Gia Minh', grade: 'Lớp 8 · IGCSE Core/Ext', target: 'Mục tiêu A', color: '#059669',
          sec: '14.2', code: '14.2:NL', total: 60, migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 },
          teacherNote: 'Tiếp thu nhanh dạng cơ bản; hay nhầm chấm tròn rỗng/đặc ở trục số hai đầu.',
          chProgress: defaultChProgressFor('stu_giaminh'),
          entranceTest: {
            title: 'Đánh giá đầu vào · IGCSE Core/Ext', date: '08/11/2026', dur: '45 phút', score: 18, total: 30, pct: 60, band: 'Trung bình Khá · Mục tiêu A',
            summary: 'Đọc trục số 1 đầu ổn; cần luyện thêm kẹp hai đầu & chuyển vế bất phương trình.',
            topics: [
              { sec: '14.2', code: '14.2:NL', label: '14.2 Trục số 1 đầu', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Nắm chắc ký hiệu' },
              { sec: '14.2', code: '14.2:IL', label: '14.2 Liệt kê số nguyên trên trục số', ok: 3, total: 6, pct: 50, lv: 'bad', note: 'Hay nhầm dấu < và ≤ ở hai đầu mút' },
              { sec: '14.2', code: '14.2:SL', label: '14.2 Giải một & hai bước', ok: 4, total: 6, pct: 67, lv: 'warn', note: 'Chậm bước chia hệ số âm' },
              { sec: '14.5', code: '14.5:CM', label: '14.5 Hoàn thiện bình phương', ok: 3, total: 6, pct: 50, lv: 'bad', note: 'Chưa học kỹ phần này' },
              { sec: '14.3', code: '14.3:VH', label: '14.3 Đường biên thẳng', ok: 3, total: 6, pct: 50, lv: 'bad', note: 'Sẽ học buổi tới' },
            ],
          },
          plan: [{ code: '14.2:NL', sec: '14.2', min: 20 }, { code: '14.2:IL', sec: '14.2', min: 20 }, { code: '14.2:SL', sec: '14.2', min: 20 }],
          prevHw: [{
            date: Date.now() - 2 * 86400000, demo: false,
            items: [
              { code: '14.2:NL', sec: '14.2', n: 4, done: 4, right: 4 },
              { code: '14.2:IL', sec: '14.2', n: 4, done: 4, right: 2 },
            ],
          }],
          flags: { '14.2:SL': { code: '14.2:SL', sec: '14.2', level: 'Medium', note: 'Nhầm đổi chiều dấu khi nhân/chia −2', at: Date.now() - 86400000, checked: false, checkedAt: 0 } },
          hw: [], log: [], level: {}, manualDone: {},
          sessionLive: false, sessionPaused: false, sessionStartedAt: 0, sessionEndedAt: 0, sess: 0, activeScheduleId: '', learn: {}, sessions: [],
          schedule: [
            {
              id: 'gm_p1', dateISO: isoLocal(dayOff(-2)), time: '17:30–18:30', dur: '60 phút', secs: ['14.2'],
              note: 'Biểu diễn trục số một đầu & hai đầu', done: true, kind: 'class',
              classwork: [
                { id: 'gm_cw1', code: '14.2:NL', sec: '14.2', qCount: 4, ok: 4, wrong: 0, mins: 10, qs: [{ n: 1, lv: 'Easy', ok: true, s: 70 }, { n: 2, lv: 'Easy', ok: true, s: 80 }, { n: 3, lv: 'Medium', ok: true, s: 95 }, { n: 4, lv: 'Medium', ok: true, s: 105 }] },
                { id: 'gm_cw2', code: '14.2:IL', sec: '14.2', qCount: 4, ok: 2, wrong: 2, mins: 14, qs: [{ n: 1, lv: 'Easy', ok: true, s: 90 }, { n: 2, lv: 'Medium', ok: false, s: 165, note: 'Nhầm chấm tròn rỗng/đặc' }, { n: 3, lv: 'Medium', ok: true, s: 135 }, { n: 4, lv: 'Hard', ok: false, s: 190, note: 'Đọc ngược hai cận' }] },
              ],
              hwItems: [
                { id: 'gm_hw0', label: 'BTVN 1 · 14.2:NL', code: '14.2:NL', sec: '14.2', title: 'Trục số một đầu', status: 'ok', mins: 8, note: 'Đúng 4/4 câu', qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 65 }, { n: 2, lv: 'Easy', st: 'ok', s: 75 }, { n: 3, lv: 'Medium', st: 'ok', s: 90 }, { n: 4, lv: 'Medium', st: 'ok', s: 95 }] },
                { id: 'gm_hw1', label: 'BTVN 2 · 14.2:IL', code: '14.2:IL', sec: '14.2', title: 'Trục số kẹp hai đầu & liệt kê nguyên', status: 'bad', mins: 10, note: 'Đúng 2/4 câu', qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 80 }, { n: 2, lv: 'Medium', st: 'bad', s: 155, note: 'Thiếu dấu =' }, { n: 3, lv: 'Medium', st: 'ok', s: 120 }, { n: 4, lv: 'Hard', st: 'bad', s: 185, note: 'Sai cận phải' }] },
              ],
            },
            { id: 'gm_u1', dateISO: isoLocal(dayOff(0)), time: '17:30–18:30', dur: '60 phút', secs: ['14.2'], note: 'Ôn 14.2:NL/IL (kẹp hai đầu) & học Giải 1–2 bước (14.2:SL)', done: false, kind: 'class' },
            { id: 'gm_u2', dateISO: isoLocal(dayOff(2)), time: '17:30–18:30', dur: '60 phút', secs: ['14.3'], note: 'Miền nghiệm trên mặt phẳng tọa độ', done: false, kind: 'class' },
          ],
        },
        {
          id: 'stu_khanhlinh', name: 'Khánh Linh', grade: 'Lớp 10 · IGCSE Extended', target: 'Mục tiêu A*', color: '#7c3aed',
          sec: '14.4', code: '14.4:FN', total: 75, migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 },
          teacherNote: 'Tư duy đại số nhanh; cần chú ý dạng tam thức bậc hai a ≠ 1 và kiểm tra nghiệm ngoại lai.',
          chProgress: defaultChProgressFor('stu_khanhlinh'),
          entranceTest: {
            title: 'Đánh giá đầu vào · IGCSE Extended', date: '05/11/2026', dur: '45 phút', score: 26, total: 30, pct: 87, band: 'Giỏi · Mục tiêu A*',
            summary: 'Vững bất phương trình & hoàn thiện bình phương; tập trung tối ưu tốc độ câu Hard Ch.14.6 & 14.7.',
            topics: [
              { sec: '14.2', code: '14.2:SL', label: '14.2 Bất phương trình', ok: 6, total: 6, pct: 100, lv: 'ok', note: 'Chắc' },
              { sec: '14.5', code: '14.5:CM', label: '14.5 Hoàn thiện bình phương', ok: 6, total: 6, pct: 100, lv: 'ok', note: 'Chắc' },
              { sec: '14.6', code: '14.6:QN', label: '14.6 Công thức nghiệm (a < 0)', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Làm tròn 3 s.f. tốt' },
              { sec: '14.4', code: '14.4:FN', label: '14.4 Phân tích tam thức a ≠ 1', ok: 4, total: 6, pct: 67, lv: 'warn', note: 'Cần nhanh hơn khi tách hệ số' },
              { sec: '14.7', code: '14.7:MS', label: '14.7 Phân thức đại số', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Khá tốt' },
            ],
          },
          plan: [{ code: '14.4:FN', sec: '14.4', min: 35 }, { code: '14.4:FA', sec: '14.4', min: 25 }, { code: '14.4:FC', sec: '14.4', min: 15 }],
          prevHw: [{
            date: Date.now() - 86400000, demo: false,
            items: [
              { code: '14.6:QN', sec: '14.6', n: 4, done: 4, right: 3 },
              { code: '14.4:FN', sec: '14.4', n: 4, done: 4, right: 2 },
            ],
          }],
          flags: { '14.4:FN': { code: '14.4:FN', sec: '14.4', level: 'Hard', note: 'Nhầm dấu khi đặt nhân tử chung có hệ số âm', at: Date.now() - 86400000, checked: false, checkedAt: 0 } },
          hw: [], log: [], level: {}, manualDone: {},
          sessionLive: false, sessionPaused: false, sessionStartedAt: 0, sessionEndedAt: 0, sess: 0, activeScheduleId: '', learn: {}, sessions: [],
          schedule: [
            {
              id: 'kl_p1', dateISO: isoLocal(dayOff(-1)), time: '20:45–22:00', dur: '75 phút', secs: ['14.6', '14.4'],
              note: 'Công thức nghiệm nâng cao & mở đầu tam thức a ≠ 1', done: true, kind: 'class',
              classwork: [
                { id: 'kl_cw1', code: '14.6:QN', sec: '14.6', qCount: 4, ok: 4, wrong: 0, mins: 11, qs: [{ n: 1, lv: 'Medium', ok: true, s: 120 }, { n: 2, lv: 'Medium', ok: true, s: 130 }, { n: 3, lv: 'Hard', ok: true, s: 170 }, { n: 4, lv: 'Hard', ok: true, s: 185 }] },
                { id: 'kl_cw2', code: '14.4:FN', sec: '14.4', qCount: 4, ok: 2, wrong: 2, mins: 15, qs: [{ n: 1, lv: 'Easy', ok: true, s: 95 }, { n: 2, lv: 'Medium', ok: false, s: 195, note: 'Nhầm cặp tích ac' }, { n: 3, lv: 'Hard', ok: true, s: 180 }, { n: 4, lv: 'Hard', ok: false, s: 220, note: 'Sai dấu ngoặc thứ hai' }] },
              ],
              hwItems: [
                { id: 'kl_hw1', label: 'BTVN 1 · 14.6:QN', code: '14.6:QN', sec: '14.6', title: 'Công thức nghiệm (a < 0)', status: 'bad', mins: 12, note: 'Đúng 3/4 câu', qs: [{ n: 1, lv: 'Medium', st: 'ok', s: 125 }, { n: 2, lv: 'Medium', st: 'ok', s: 140 }, { n: 3, lv: 'Hard', st: 'ok', s: 175 }, { n: 4, lv: 'Hard', st: 'bad', s: 210, note: 'Làm tròn 3 s.f.' }] },
                { id: 'kl_hw2', label: 'BTVN 2 · 14.4:FN', code: '14.4:FN', sec: '14.4', title: 'Phân tích tam thức a ≠ 1', status: 'bad', mins: 16, note: 'Đúng 2/4 câu', qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 90 }, { n: 2, lv: 'Medium', st: 'bad', s: 180, note: 'Nhầm dấu ac' }, { n: 3, lv: 'Hard', st: 'ok', s: 190 }, { n: 4, lv: 'Hard', st: 'bad', s: 240, note: 'Chưa rút thừa số âm' }] },
              ],
            },
            { id: 'kl_u1', dateISO: isoLocal(dayOff(0)), time: '20:45–22:00', dur: '75 phút', secs: ['14.4'], note: 'Chuyên đề phân tích tam thức a ≠ 1 & hệ số âm', done: false, kind: 'class' },
            { id: 'kl_u2', dateISO: isoLocal(dayOff(3)), time: '15:00–16:30', dur: '90 phút', secs: ['14.7'], note: 'Rút gọn & cộng phân thức đại số', done: false, kind: 'class' },
          ],
        },
        {
          id: 'stu_baonam', name: 'Bảo Nam', grade: 'Lớp 10 · Luyện đề 0580', target: 'Mục tiêu A*', color: '#d97706',
          sec: '14.7', code: '14.7:MS', total: 90,
          teacherNote: 'Phần phương trình vững; cần rà kỹ điều kiện mẫu số và đổi dấu bất phương trình chứa phân thức.',
          migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 },
          chProgress: defaultChProgressFor('stu_baonam'),
          entranceTest: {
            title: 'Đánh giá đầu vào · Luyện đề 0580', date: '04/11/2026', dur: '45 phút', score: 24, total: 30, pct: 80, band: 'Khá Giỏi · Mục tiêu A*',
            summary: 'Tốc độ tốt; mất điểm nhỏ ở phân thức đại số và bất phương trình chứa ẩn ở mẫu.',
            topics: [
              { sec: '14.2', code: '14.2:SL', label: '14.2 Bất phương trình', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Tốt' },
              { sec: '14.2', code: '14.2:FR', label: '14.2 Bất PT phân thức', ok: 4, total: 6, pct: 67, lv: 'warn', note: 'Hay quên quy đồng đúng dấu' },
              { sec: '14.6', code: '14.6:QN', label: '14.6 Công thức bậc hai', ok: 6, total: 6, pct: 100, lv: 'ok', note: 'Chắc' },
              { sec: '14.7', code: '14.7:MS', label: '14.7 Phân thức bậc hai', ok: 4, total: 6, pct: 67, lv: 'warn', note: 'Cần tách nhân tử trước khi rút' },
              { sec: '14.4', code: '14.4:FN', label: '14.4 Tam thức a ≠ 1', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Khá ổn' },
            ],
          },
          plan: [{ code: '14.2:FR', sec: '14.2', min: 30 }, { code: '14.7:MS', sec: '14.7', min: 30 }, { code: '14.7:FS', sec: '14.7', min: 30 }],
          prevHw: [{
            date: Date.now() - 2 * 86400000, demo: false,
            items: [
              { code: '14.2:FR', sec: '14.2', n: 4, done: 4, right: 2 },
              { code: '14.7:MS', sec: '14.7', n: 4, done: 3, right: 2 },
            ],
          }],
          flags: { '14.7:MS': { code: '14.7:MS', sec: '14.7', level: 'Hard', note: 'Rút gọn nhầm hạng tử tổng thay vì thừa số chung', at: Date.now() - 2 * 86400000, checked: false, checkedAt: 0 } },
          hw: [], log: [], level: {}, manualDone: {},
          sessionLive: false, sessionPaused: false, sessionStartedAt: 0, sessionEndedAt: 0, sess: 0, activeScheduleId: '', learn: {}, sessions: [],
          schedule: [
            {
              id: 'bn_p1', dateISO: isoLocal(dayOff(-2)), time: '20:30–22:00', dur: '90 phút', secs: ['14.2', '14.7'],
              note: 'Bất phương trình phân thức & rút gọn phân thức', done: true, kind: 'class',
              classwork: [
                { id: 'bn_cw1', code: '14.2:FR', sec: '14.2', qCount: 4, ok: 2, wrong: 2, mins: 14, qs: [{ n: 1, lv: 'Medium', ok: true, s: 145 }, { n: 2, lv: 'Medium', ok: false, s: 210, note: 'Nhân chéo quên đổi dấu' }, { n: 3, lv: 'Hard', ok: true, s: 195 }, { n: 4, lv: 'Hard', ok: false, s: 230, note: 'Sai bước rút gọn mẫu' }] },
              ],
              hwItems: [
                { id: 'bn_hw1', label: 'BTVN 1 · 14.2:FR', code: '14.2:FR', sec: '14.2', title: 'Bất phương trình phân thức', status: 'bad', mins: 14, note: 'Đúng 2/4 câu', qs: [{ n: 1, lv: 'Medium', st: 'ok', s: 150 }, { n: 2, lv: 'Medium', st: 'bad', s: 215, note: 'Quên xét dấu mẫu' }, { n: 3, lv: 'Hard', st: 'ok', s: 190 }, { n: 4, lv: 'Hard', st: 'bad', s: 245, note: 'Chưa loại giá trị biên' }] },
                { id: 'bn_hw2', label: 'BTVN 2 · 14.7:MS', code: '14.7:MS', sec: '14.7', title: 'Rút gọn phân thức bậc hai', status: 'bad', mins: 11, note: '1 câu chưa làm', qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 110 }, { n: 2, lv: 'Medium', st: 'bad', s: 195, note: 'Rút gọn nhầm hạng tử tổng' }, { n: 3, lv: 'Hard', st: 'ok', s: 185 }, { n: 4, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }] },
              ],
            },
            { id: 'bn_u1', dateISO: isoLocal(dayOff(1)), time: '19:00–20:30', dur: '90 phút', secs: ['14.7'], note: 'Luyện đề phân thức đại số Ch.14.7', done: false, kind: 'class' },
            { id: 'bn_u2', dateISO: isoLocal(dayOff(4)), time: '09:30–11:00', dur: '90 phút', secs: ['14.4', '14.7'], note: 'Tổng ôn Chương 14 & kiểm tra ngắn', done: false, kind: 'class' },
          ],
        },
      ],
    };
  }
  let ROSTER_INIT_DONE = false;
  function loadRoster() {
    if (ROSTER_CACHE) return ROSTER_CACHE;
    let r = null;
    try {
      const raw = localStorage.getItem(ROSTER_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.list) && o.list.length) r = o;
      }
    } catch (e) { /* bỏ qua */ }
    if (!r) {
      r = defaultRosterSeed();
      r.migr = { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 };
      r.planOrderVer = 4;
      try { localStorage.setItem(ROSTER_KEY, JSON.stringify(r)); } catch (e) { /* bỏ qua */ }
    } else {
      let dirty = false;
      const need15 = (r.planOrderVer || 0) < 3;
      r.migr = r.migr || {};
      const needAnyMigr = !r.migr.ch14_16 || !r.migr.ch21_24 || !r.migr.ch17_20 || !r.migr.ch01_04 || !r.migr.ch05_09 || !r.migr.ch10_13;
      if (need15 || needAnyMigr || (r.planOrderVer || 0) < 4) {
        r.list.forEach((stu) => {
          if (need15) migrateCh15V45(stu);
          runAllBatchMigrators(stu);
        });
        Object.assign(r.migr, { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 });
        r.planOrderVer = 4;
        dirty = true;
      }
      if (dirty) try { localStorage.setItem(ROSTER_KEY, JSON.stringify(r)); } catch (e) { /* bỏ qua */ }
    }
    const qStu = QSP.get('stu');
    if (!ROSTER_INIT_DONE && qStu && r.list.some((x) => x.id === qStu)) r.activeId = qStu;
    if (!r.list.some((x) => x.id === r.activeId)) r.activeId = r.list[0].id;
    ROSTER_CACHE = r;
    const act = r.list.find((x) => x.id === r.activeId);
    if (!ROSTER_INIT_DONE && act && qStu) applyStudentToS(act, false);
    ROSTER_INIT_DONE = true;
    return ROSTER_CACHE;
  }
  function saveRoster(r) {
    if (r) ROSTER_CACHE = r;
    if (!ROSTER_CACHE) return;
    safeSetItem(ROSTER_KEY, JSON.stringify(ROSTER_CACHE));
  }
  function syncActiveToRoster() {
    if (ROLE !== 'gv') return;
    const r = ROSTER_CACHE || loadRoster();
    const stu = r.list.find((x) => x.id === r.activeId);
    if (!stu) return;
    const clone = (o) => JSON.parse(JSON.stringify(o));
    stu.name = S.studentName || stu.name;
    stu.plan = clone(S.plan || []);
    stu.log = clone(S.log || []);
    stu.prevHw = clone((S.prevHw && S.prevHw.length) ? S.prevHw : []);
    stu.hw = clone(S.hw || []);
    stu.flags = clone(S.flags || {});
    stu.level = clone(S.level || {});
    stu.manualDone = clone(S.manualDone || {});
    stu.total = S.total || 90;
    stu.sec = S.sec || stu.sec;
    stu.code = S.code || stu.code;
    stu.sessionLive = !!S.sessionLive;
    stu.sessionPaused = !!(S.sessionLive && S.sessionPaused);
    stu.sessionStartedAt = +S.sessionStartedAt || 0;
    stu.sessionEndedAt = +S.sessionEndedAt || 0;
    stu.pausedMs = +S.pausedMs || 0;
    stu.pausedAt = +S.pausedAt || 0;
    stu.appActiveSec = +S.appActiveSec || 0;
    stu.sess = +S.sess || 0;
    stu.activeScheduleId = S.activeScheduleId || '';
    stu.learn = clone(S.learn || {});
    stu.sessions = clone(S.sessions || []);
    stu.detourFrom = S.detourFrom ? clone(S.detourFrom) : null;
    stu.sessionComment = S.sessionComment || '';
    stu.shareCommentPh = S.shareCommentPh !== false;
    stu.adaptLv = clone(S.adaptLv || {});
    stu.adaptAt = clone(S.adaptAt || {});
    saveRoster(r);
  }
  function applyStudentToS(stu, persist) {
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const isPhuc = !stu || stu.id === 'stu_phuc';
    const sameDay = !!(stu.sessionStartedAt && isoLocal(new Date(stu.sessionStartedAt)) === isoLocal(new Date()));
    const liveToday = !!(stu.sessionLive && sameDay);
    S.studentId = (stu && stu.id) || 'stu_phuc';
    S.studentName = stu.name || 'Phúc';
    S.plan = clone(stu.plan || []);
    S.log = clone(stu.log || []);
    S.prevHw = (stu.prevHw && stu.prevHw.length) ? clone(stu.prevHw) : (isPhuc ? seedPrev() : []);
    S.hw = clone(stu.hw || []);
    S.flags = clone(stu.flags || {});
    S.level = clone(stu.level || {});
    S.manualDone = clone(stu.manualDone || {});
    S.total = stu.total || 90;
    S.sec = liveToday && stu.sec ? stu.sec : ((stu.plan && stu.plan[0] && stu.plan[0].sec) || stu.sec || '14.2');
    S.code = liveToday && stu.code ? stu.code : ((stu.plan && stu.plan[0] && stu.plan[0].code) || stu.code || '14.2:NL');
    S.sessionLive = liveToday;
    S.sessionPaused = !!(liveToday && stu.sessionPaused);
    S.sessionStartedAt = sameDay ? (+stu.sessionStartedAt || 0) : 0;
    S.sessionEndedAt = +stu.sessionEndedAt || 0;
    S.pausedMs = sameDay ? (+stu.pausedMs || 0) : 0;
    S.pausedAt = liveToday && S.sessionPaused ? (+stu.pausedAt || Date.now()) : 0;
    S.appActiveSec = sameDay ? (+stu.appActiveSec || 0) : 0;
    S.sess = sameDay ? (+stu.sess || 0) : 0;
    S.activeScheduleId = sameDay ? (stu.activeScheduleId || '') : '';
    S.learn = clone(stu.learn || {});
    S.sessions = clone(stu.sessions || []);
    S.detourFrom = stu.detourFrom ? clone(stu.detourFrom) : null;
    S.sessionComment = sameDay ? (stu.sessionComment || '') : '';
    S.shareCommentPh = stu.shareCommentPh !== false;
    S.adaptLv = clone(stu.adaptLv || {});
    S.adaptAt = clone(stu.adaptAt || {});
    S.pad = false;
    cur = null; EX = null; showSum = false;
    padStrokes = {}; Q_HIST = []; Q_HIST_POS = -1; PREVIEW_POS = {}; PAT_POS = {}; C15_POS = {}; C15_STAT = {}; C15_READY_BANNER = {}; CH15_SIDE_OPEN = false; PREP_LOG = []; WE_BANK = {};
    if (persist) {
      S.cur = null; safeSetItem(KEY, JSON.stringify(S));
    }
  }
  function switchStudent(id, openView) {
    const r = loadRoster();
    if (r.activeId !== id) {
      if (r.activeId) {
        if (S.sessionLive && S.sync) bcast({ t: 'idle', reason: 'switch', plan: planPayload(), follow: S.followSync !== false, sessionLive: false, sessionPaused: false, sessionId: '' });
        STU_LIVE_MEM[r.activeId] = {
          cur, EX, showSum, pad: S.pad, pane: S.pane, sec: S.sec, code: S.code, detourFrom: S.detourFrom,
          padStrokes, Q_HIST, Q_HIST_POS, PREVIEW_POS, PAT_POS, C15_POS, C15_STAT, CH15_SIDE_OPEN, PREP_LOG, WE_BANK,
        };
      }
      syncActiveToRoster();
      const target = r.list.find((x) => x.id === id);
      if (!target) return null;
      r.activeId = id;
      saveRoster(r);
      applyStudentToS(target, true);
      const mem = STU_LIVE_MEM[id];
      if (mem && S.sessionLive) {
        cur = mem.cur; EX = mem.EX; showSum = !!mem.showSum;
        S.pad = !!mem.pad; S.pane = mem.pane || S.pane; S.sec = mem.sec || S.sec; S.code = mem.code || S.code;
        S.detourFrom = mem.detourFrom || S.detourFrom;
        padStrokes = mem.padStrokes || {}; Q_HIST = mem.Q_HIST || []; Q_HIST_POS = mem.Q_HIST_POS != null ? mem.Q_HIST_POS : -1;
        PREVIEW_POS = mem.PREVIEW_POS || {}; PAT_POS = mem.PAT_POS || {}; C15_POS = mem.C15_POS || {}; C15_STAT = mem.C15_STAT || {}; CH15_SIDE_OPEN = !!mem.CH15_SIDE_OPEN; PREP_LOG = mem.PREP_LOG || []; WE_BANK = mem.WE_BANK || {};
      }
    }
    if (openView) {
      GV.view = 'student';
      GV.tab = 'today';
      GV.stuMenuOpen = false;
      GV.addStuForm = false;
      GV.editPrevHw = false;
      GV.schForm = false;
      GV.schPrefillNote = '';
      GV.skSearch = '';
      SKQ = '';
      PA4.detailCode = null;
      PA4.pinQ = null;
      GV.skSel = null;
      GV.schOpen = null;
      GV.secMore = {};
      GV.briefIdx = 0;
      GV.planDetailCode = null;
      GV.planPickCode = null;
      GV.pickFilter = 'all';
      GV.prevHwTab = 'latest';
      GV.srcTab = 'suggest';
      GV.srcDetailCode = null;
      GV.srcExpandAll = false;
    }
    return r.list.find((x) => x.id === r.activeId);
  }
  function activeStudent() {
    const r = loadRoster();
    return r.list.find((x) => x.id === r.activeId) || r.list[0];
  }
  function studentSnap(stu) {
    if (!stu) return gvSnap();
    const r = loadRoster();
    if (stu.id === r.activeId) return gvSnap();
    const isPhuc = stu.id === 'stu_phuc';
    return {
      studentName: stu.name || 'Học sinh',
      sessionStartedAt: +stu.sessionStartedAt || 0,
      log: stu.log || [],
      prevHw: (stu.prevHw && stu.prevHw.length) ? stu.prevHw : (isPhuc ? seedPrev() : []),
      hw: stu.hw || [],
      flags: stu.flags || {},
      planSecs: [...new Set((stu.plan || []).map((p) => p && p.sec).filter(Boolean))],
      plan: stu.plan || [],
      manualDone: stu.manualDone || {},
    };
  }
  function studentScheduleOf(stu) {
    const snap = studentSnap(stu);
    if (!stu || stu.id === 'stu_phuc') return loadSchedule(snap);
    if (!Array.isArray(stu.schedule)) stu.schedule = [];
    return stu.schedule.slice().sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
  }
  function saveStudentScheduleOf(stu, list) {
    if (!stu || stu.id === 'stu_phuc') { saveSchedule(list); return; }
    stu.schedule = (list || []).slice();
    saveRoster();
  }
  function slotPlanOf(stu, item) {
    if (item && Array.isArray(item.plan) && item.plan.length) return item.plan;
    const r = ROSTER_CACHE || loadRoster();
    if (stu && r && stu.id === r.activeId && Array.isArray(S.plan) && S.plan.length) return S.plan;
    if (stu && Array.isArray(stu.plan) && stu.plan.length) return stu.plan;
    return [];
  }
  function syncPlanToTargetSlot() {
    if (ROLE !== 'gv') return;
    const stu = activeStudent();
    if (!stu) return;
    const sch = studentScheduleOf(stu), todayISO = isoLocal(new Date());
    const slot = (GV.prepSlotId && sch.find((x) => !x.done && x.id === GV.prepSlotId))
      || sch.find((x) => !x.done && x.dateISO === todayISO)
      || sch.find((x) => !x.done);
    if (!slot) return;
    slot.plan = (S.plan || []).map(normPlanItem);
    const secs = [...new Set(slot.plan.map((p) => p.sec).filter(Boolean))];
    if (secs.length) slot.secs = secs;
    saveStudentScheduleOf(stu, sch);
  }
  function buildSkillSummaryFor(stu) {
    return buildSkillSummary(studentSnap(stu), studentScheduleOf(stu));
  }
  function latestHwStatsFor(stu, snap, sch) {
    const list = (sch || studentScheduleOf(stu) || []).filter((it) => it && it.done && it.hwItems && it.hwItems.length)
      .slice().sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
    if (list.length) {
      const hws = list[0].hwItems;
      let done = 0, right = 0, total = 0;
      hws.forEach((h) => {
        const qs = h.qs || [];
        total += qs.length;
        done += qs.filter((q) => q.st === 'ok' || q.st === 'bad').length;
        right += qs.filter((q) => q.st === 'ok').length;
      });
      return { done, right, total, source: 'sch', dateISO: list[0].dateISO, hwItems: hws };
    }
    const p0 = snap && snap.prevHw && snap.prevHw[0];
    if (p0 && p0.items && p0.items.length) {
      return {
        done: p0.items.reduce((a, x) => a + (x.done || 0), 0),
        right: p0.items.reduce((a, x) => a + (x.right || 0), 0),
        total: p0.items.reduce((a, x) => a + (x.n || 0), 0),
        source: 'prevHw',
        items: p0.items,
      };
    }
    return { done: 0, right: 0, total: 0, source: 'none', items: [] };
  }
  function allCalendarEvents() {
    const r = loadRoster();
    const evs = [];
    r.list.forEach((stu) => {
      studentScheduleOf(stu).forEach((item) => evs.push({ stu, item }));
    });
    return evs.sort((a, b) => String(a.item.dateISO).localeCompare(String(b.item.dateISO)) || String(a.item.time).localeCompare(String(b.item.time)));
  }
  function gvSnap() {
    const r = ROSTER_CACHE || loadRoster();
    const isPhuc = !r || r.activeId === 'stu_phuc';
    return {
      studentName: S.studentName || 'Phúc',
      sessionStartedAt: +S.sessionStartedAt || 0,
      log: S.log || [],
      prevHw: (S.prevHw && S.prevHw.length) ? S.prevHw : (isPhuc ? seedPrev() : []),
      hw: S.hw || [],
      flags: S.flags || {},
      planSecs: [...new Set((S.plan || []).map((p) => p && p.sec).filter(Boolean))],
      plan: S.plan || [],
      manualDone: S.manualDone || {},
    };
  }
  const UNTESTED_ET = { title: 'Đánh giá đầu vào', date: '', dur: '', score: null, total: 30, pct: null, band: 'Chưa đánh giá', summary: 'Chưa có bài kiểm tra đầu vào cho học sinh này.', topics: [] };
  function entranceTestFor(stu) {
    if (stu && stu.entranceTest && stu.entranceTest.total && typeof stu.entranceTest.score === 'number') return stu.entranceTest;
    if (!stu || stu.id === 'stu_phuc') return ENTRANCE_TEST;
    return UNTESTED_ET;
  }
  function gvPortalNavHtml(roster) {
    const todayISO = isoLocal(new Date());
    const evs = allCalendarEvents();
    const todayCount = evs.filter((e) => !e.item.done && e.item.dateISO === todayISO).length;
    const d0 = parseISO(todayISO), dow = (d0.getDay() + 6) % 7;
    const mon = new Date(d0); mon.setDate(d0.getDate() - dow);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const monISO = isoLocal(mon), sunISO = isoLocal(sun);
    const weekCount = evs.filter((e) => e.item.dateISO >= monISO && e.item.dateISO <= sunISO).length;
    let totalAlerts = 0;
    roster.list.forEach((stu) => { totalAlerts += buildSkillSummaryFor(stu).review.length; });
    return `<nav class="gv-pnav" aria-label="Portal chung giáo viên">
      <div class="gv-pbrand"><b>Portal Giáo viên</b><small>${viDayName(todayISO)} · ${fmtISO(todayISO)} · IGCSE 0580</small></div>
      <div class="hs-tabs" role="tablist">
        <button type="button" class="hs-tab${GV.view === 'overview' ? ' on' : ''}" data-a="gv-view" data-v="overview">Tổng quan hôm nay${todayCount ? `<span class="hs-cnt">${todayCount}</span>` : ''}</button>
        <button type="button" class="hs-tab${GV.view === 'students' ? ' on' : ''}" data-a="gv-view" data-v="students">Học sinh <span class="hs-cnt">${roster.list.length}</span></button>
        <button type="button" class="hs-tab${GV.view === 'calendar' ? ' on' : ''}" data-a="gv-view" data-v="calendar">Lịch dạy tuần <span class="hs-cnt">${weekCount}</span></button>
        <button type="button" class="hs-tab${GV.view === 'all_hw' ? ' on' : ''}" data-a="gv-view" data-v="all_hw">BTVN &amp; Sổ PH${totalAlerts ? `<span class="hs-cnt">${totalAlerts}</span>` : ''}</button>
      </div>
      <div class="hs-row-acts" style="margin-left:auto">
        <div class="lay-sw" role="group" aria-label="Cỡ chữ hiển thị">${[100, 115, 130].map((sc) => `<button type="button" class="${(S.uiScale || 100) === sc ? 'on' : ''}" data-a="ui-scale" data-v="${sc}">${sc}%</button>`).join('')}</div>
        <button type="button" class="btn pri sm" data-a="gv-addstu-toggle">${GV.addStuForm ? 'Đóng' : '+ Thêm học sinh'}</button>
      </div>
    </nav>`;
  }
  function gvAddStuCardHtml() {
    if (!GV.addStuForm) return '';
    return `<section class="gv-addstu-card" aria-label="Thêm học sinh mới">
      <label class="gv-addstu-field">Tên học sinh<input type="text" id="gvNewStuName" placeholder="vd. Minh Anh"></label>
      <label class="gv-addstu-field">Lớp / Chương trình<input type="text" id="gvNewStuGrade" value="Lớp 9 · IGCSE 0580"></label>
      <label class="gv-addstu-field">Mục tiêu<input type="text" id="gvNewStuTarget" value="Mục tiêu A/A*"></label>
      <div class="hs-row-acts">
        <button type="button" class="btn pri sm" data-a="gv-addstu-save">Lưu &amp; mở hồ sơ</button>
        <button type="button" class="hs-qbtn" data-a="gv-addstu-toggle">Hủy</button>
      </div>
    </section>`;
  }
  function gvEditStuCardHtml(roster) {
    if (!GV.editStuId) return '';
    const r = roster || loadRoster();
    const s = r.list.find((x) => x.id === GV.editStuId);
    if (!s) return '';
    const canDel = r.list.length > 1;
    const isDelAsk = GV.delStuConfirm === s.id;
    return `<section class="gv-addstu-card" aria-label="Sửa thông tin học sinh">
      <label class="gv-addstu-field">Tên học sinh<input type="text" id="stuInp" value="${esc(s.name || '')}" maxlength="40"></label>
      <label class="gv-addstu-field">Lớp / Chương trình<input type="text" id="gvEditStuGrade" value="${esc(s.grade || '')}"></label>
      <label class="gv-addstu-field">Mục tiêu<input type="text" id="gvEditStuTarget" value="${esc(s.target || '')}"></label>
      <label class="gv-addstu-field" style="flex:1 1 240px">Ghi chú giáo viên<input type="text" id="gvEditStuNote" value="${esc(s.teacherNote || '')}" placeholder="Lưu ý hoặc nhận xét…"></label>
      <div class="hs-row-acts">
        <button type="button" class="btn pri sm" data-a="gv-stu-edit-save" data-v="${esc(s.id)}">Lưu thay đổi</button>
        <button type="button" class="hs-qbtn" data-a="gv-stu-edit-cancel">Hủy</button>
        ${canDel ? (isDelAsk
          ? `<button type="button" class="btn danger sm" data-a="gv-stu-del-confirm" data-v="${esc(s.id)}">Xác nhận xóa ${esc(s.name)}</button>`
          : `<button type="button" class="hs-link mut" data-a="gv-stu-del-ask" data-v="${esc(s.id)}">Xóa HS</button>`) : ''}
      </div>
    </section>`;
  }
  function buildRosterMetrics(roster, todayISO) {
    let totalReview = 0, hwDoneSum = 0, hwTotSum = 0;
    const stuData = roster.list.map((stu) => {
      const snap = studentSnap(stu);
      const sch = studentScheduleOf(stu);
      const sum = buildSkillSummary(snap, sch);
      const hwSt = latestHwStatsFor(stu, snap, sch);
      const hd = hwSt.done, ht = hwSt.total;
      totalReview += sum.review.length;
      hwDoneSum += hd; hwTotSum += ht;
      const nextCls = sch.find((x) => !x.done && x.dateISO >= todayISO) || sch.find((x) => !x.done);
      const hasToday = sch.some((x) => x.dateISO === todayISO);
      return { stu, snap, sum, hd, ht, nextCls, hasToday };
    });
    return { stuData, totalReview, hwDoneSum, hwTotSum };
  }
  function gvRosterGridHtml(roster, stuData, todayISO, headingText) {
    const rf = GV.rosterFilter || 'all';
    const rq = noAcc(GV.rosterSearch || '').trim();
    const todayCnt = stuData.filter((x) => x.hasToday).length;
    const weakCnt = stuData.filter((x) => x.sum.review.length > 0).length;
    const rosterCards = stuData.map(({ stu, sum, hd, ht, nextCls, hasToday }) => {
      const et = entranceTestFor(stu);
      const totQ = sum.all.reduce((a, r) => a + r.n, 0), totOk = sum.all.reduce((a, r) => a + r.ok, 0);
      const acc = totQ ? Math.round((totOk * 100) / totQ) : null;
      const matchF = rf === 'all' || (rf === 'today' && hasToday) || (rf === 'weak' && sum.review.length > 0);
      const qStr = noAcc(`${stu.name} ${stu.grade} ${stu.target || ''} ${stu.teacherNote || ''}`);
      const matchQ = !rq || qStr.includes(rq);
      const hide = (matchF && matchQ) ? '' : ' style="display:none"';
      return `<div class="gv-rcard" data-rf="${matchF ? '1' : '0'}" data-q="${esc(qStr)}" style="border-left:3.5px solid ${esc(stu.color || '#2563eb')}${matchF && matchQ ? '' : ';display:none'}"${hide ? '' : ''}>
        <div class="hs-card-h">
          <div class="hs-row-t" style="gap:8px;--stu-c:${esc(stu.color || '#2563eb')}">
            <span class="gv-ava">${esc((stu.name || 'H').slice(0, 1).toUpperCase())}</span>
            <div><b>${esc(stu.name)}</b><div class="hs-row-sub">${esc(stu.grade)} · ${esc(stu.target || '')}</div></div>
          </div>
          ${sum.review.length ? `<span class="hs-tag warn">${sum.review.length} cần ôn</span>` : '<span class="hs-tag ok">Ổn định</span>'}
        </div>
        <div class="gv-rstats">
          <span>Đã học: <b>${sum.learned.length}/${sum.total}</b></span>
          <span>Đúng: <b>${acc !== null ? acc + '%' : '—'}</b></span>
          <span>BTVN trước: <b>${ht ? `${hd}/${ht}` : '—'}</b></span>
          <span>Đầu vào: <b>${et.score != null ? `${et.score}/${et.total}` : 'Chưa đánh giá'}</b></span>
        </div>
        <div class="hs-row-sub">${nextCls ? `Buổi tới: <b>${nextCls.dateISO === todayISO ? 'Hôm nay' : fmtISO(nextCls.dateISO)}</b> · ${esc(nextCls.time)} (${esc((nextCls.secs || []).join(', '))})` : 'Chưa xếp lịch sắp tới'}</div>
        ${stu.teacherNote ? `<div class="hs-row-sub" style="color:#475569">📝 ${esc(stu.teacherNote)}</div>` : ''}
        <div class="hs-row-acts" style="margin-top:auto;padding-top:4px">
          <button type="button" class="hs-qbtn" data-a="gv-stu-select" data-v="${esc(stu.id)}">Mở không gian riêng ›</button>
          <button type="button" class="hs-qbtn" data-a="gv-stu-edit" data-v="${esc(stu.id)}" title="Sửa hồ sơ học sinh">✎ Sửa</button>
          ${hasToday ? `<button type="button" class="hs-join-btn" style="margin-left:auto" data-a="gv-stu-go" data-v="${esc(stu.id)}">Vào buổi ›</button>` : ''}
        </div>
      </div>`;
    }).join('');
    const anyVis = stuData.some(({ stu, sum, hasToday }) => {
      const matchF = rf === 'all' || (rf === 'today' && hasToday) || (rf === 'weak' && sum.review.length > 0);
      const qStr = noAcc(`${stu.name} ${stu.grade} ${stu.target || ''} ${stu.teacherNote || ''}`);
      return matchF && (!rq || qStr.includes(rq));
    });
    return `<section class="hs-card">
      <div class="hs-card-h">
        <div><h2>${esc(headingText || `Danh sách học sinh (${roster.list.length})`)}</h2><small>Bấm từng em để mở không gian chuẩn bị bài &amp; lộ trình riêng (100% full-width)</small></div>
      </div>
      <div class="gv-roster-tools">
        <div class="hs-tabs">
          <button type="button" class="hs-tab${rf === 'all' ? ' on' : ''}" data-a="gv-roster-filter" data-v="all">Tất cả (${stuData.length})</button>
          <button type="button" class="hs-tab${rf === 'today' ? ' on' : ''}" data-a="gv-roster-filter" data-v="today">Hôm nay (${todayCnt})</button>
          <button type="button" class="hs-tab${rf === 'weak' ? ' on' : ''}" data-a="gv-roster-filter" data-v="weak">Cần ôn (${weakCnt})</button>
        </div>
        <input type="text" id="gvRosterSearch" class="hs-sk-search" style="max-width:290px" value="${esc(GV.rosterSearch || '')}" placeholder="Tìm học sinh theo tên, lớp…" autocomplete="off">
      </div>
      <div class="gv-roster-grid">${rosterCards}</div>
      <div id="gvRosterEmpty" class="gv-empty" style="${anyVis ? 'display:none' : ''}">Không tìm thấy học sinh phù hợp bộ lọc.</div>
    </section>`;
  }
  function gvStudentsHtml(roster) {
    const todayISO = isoLocal(new Date());
    const { stuData } = buildRosterMetrics(roster, todayISO);
    const todayCnt = stuData.filter((x) => x.hasToday).length;
    const weakCnt = stuData.filter((x) => x.sum.review.length > 0).length;
    return `<section class="gv-hero">
      <div>
        <h1>Danh sách học sinh (${roster.list.length})</h1>
        <div class="gv-hero-meta"><span><b>${todayCnt}</b> em có lịch hôm nay</span><span>· <b>${weakCnt}</b> em có kỹ năng cần ôn</span><span>· Bấm chọn 1 em để vào phòng riêng của em đó</span></div>
      </div>
      <div class="hs-row-acts">
        <button type="button" class="btn pri sm" data-a="gv-view" data-v="calendar">+ Đặt buổi dạy</button>
      </div>
    </section>
    ${gvRosterGridHtml(roster, stuData, todayISO, `Tất cả học sinh (${roster.list.length})`)}`;
  }
  function gvOverviewHtml(roster) {
    const todayISO = isoLocal(new Date());
    const evs = allCalendarEvents();
    const todaySlots = evs.filter((e) => e.item.dateISO === todayISO);
    const d0 = parseISO(todayISO), dow = (d0.getDay() + 6) % 7;
    const mon = new Date(d0); mon.setDate(d0.getDate() - dow);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const weekCnt = evs.filter((e) => e.item.dateISO >= isoLocal(mon) && e.item.dateISO <= isoLocal(sun)).length;
    const { stuData, totalReview, hwDoneSum, hwTotSum } = buildRosterMetrics(roster, todayISO);

    const alerts = [];
    stuData.forEach(({ stu, sum, hd, ht }) => {
      const todayPending = todaySlots.find((e) => e.stu.id === stu.id && !e.item.done);
      const hasSlotPlan = !!(todayPending && Array.isArray(todayPending.item.plan) && todayPending.item.plan.length);
      if (ht > 0 && hd < ht) {
        alerts.push({
          stu,
          tag: `BTVN ${hd}/${ht}`,
          msg: `Còn ${ht - hd} câu BTVN buổi trước chưa hoàn thành`,
          actLbl: 'Xem BTVN ›',
          actA: 'gv-hw-stu-jump',
          actV: stu.id,
        });
      }
      if (sum.review.length) {
        alerts.push({
          stu,
          tag: `${sum.review.length} kỹ năng yếu`,
          msg: `Cần củng cố: ${sum.review.slice(0, 3).map((r) => r.code).join(', ')}`,
          actLbl: 'Vào hồ sơ ›',
          actA: 'gv-stu-select',
          actV: stu.id,
        });
      }
      if (todayPending && !hasSlotPlan) {
        alerts.push({
          stu,
          tag: `Chưa soạn bài (${todayPending.item.time.split('–')[0]})`,
          msg: `Ca hôm nay ${(todayPending.item.secs || []).join(', ') || ''} chưa gắn giáo án chi tiết`,
          actLbl: 'Soạn nhanh ›',
          actA: 'gv-cal-prep-auto',
          actV: `${stu.id}|${todayPending.item.id}`,
        });
      }
    });
    const alertsCardHtml = `<section class="hs-card gv-alerts-card">
      <div class="hs-card-h">
        <h2>🔔 Cần chú ý hôm nay <small>${alerts.length ? `${alerts.length} đầu việc cần lưu ý` : 'Mọi học sinh đang ổn định'}</small></h2>
        <button type="button" class="hs-link" data-a="gv-view" data-v="students">Xem đủ ${roster.list.length} học sinh ›</button>
      </div>
      <div class="gv-alerts-list">${alerts.length ? alerts.slice(0, 8).map((al) => `<div class="gv-alert-row" style="--stu-c:${esc(al.stu.color || '#f59e0b')}">
        <div class="gv-alert-m">
          <span class="gv-ava">${esc((al.stu.name || 'H').slice(0, 1).toUpperCase())}</span>
          <div style="min-width:0">
            <div class="hs-row-t"><b>${esc(al.stu.name)}</b><span class="hs-tag warn">${esc(al.tag)}</span></div>
            <div class="hs-row-sub">${esc(al.msg)}</div>
          </div>
        </div>
        <button type="button" class="hs-qbtn" data-a="${esc(al.actA)}" data-v="${esc(al.actV)}">${esc(al.actLbl)}</button>
      </div>`).join('') : '<div class="gv-empty">Không có cảnh báo BTVN tồn hay lịch chưa soạn trong hôm nay.</div>'}</div>
    </section>`;

    const slotRows = todaySlots.map(({ stu, item }) => {
      const sd = stuData.find((x) => x.stu.id === stu.id);
      const topicTxt = (item.secs || []).map((s) => `${s} ${(secMeta(s) || {}).title || ''}`).join(' · ');
      const weakNote = sd && sd.sum.review.length ? `Cần ôn: ${sd.sum.review.slice(0, 2).map((x) => x.code).join(', ')}` : 'Ổn định';
      const slotPlan = slotPlanOf(stu, item);
      const prepBadge = item.done
        ? '<span class="hs-tag ok">Đã dạy</span>'
        : slotPlan.length
          ? `<span class="hs-tag ok">Đã soạn ${slotPlan.length} dạng</span>`
          : '<span class="hs-tag warn">Chưa soạn</span>';
      return `<div class="gv-slot${!item.done ? ' now' : ''}" style="--stu-c:${esc(stu.color || '#2563eb')}">
        <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:220px">
          <div class="gv-slot-time">${esc(item.time)}</div>
          <span class="gv-ava">${esc((stu.name || 'H').slice(0, 1).toUpperCase())}</span>
          <div style="min-width:0">
            <div class="hs-row-t"><b>${esc(stu.name)}</b><span class="hs-tag">${esc(topicTxt || 'Tự chọn')}</span>${prepBadge}</div>
            <div class="hs-row-sub">${esc(item.note || '')}${item.note ? ' · ' : ''}${esc(weakNote)}</div>
          </div>
        </div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="gv-cal-prep" data-v="${esc(stu.id + '|' + item.id)}">Chuẩn bị</button>
          <button type="button" class="btn pri sm" data-a="gv-stu-go" data-v="${esc(stu.id)}" data-sch="${esc(item.id)}">▶ Vào buổi</button>
        </div>
      </div>`;
    }).join('');

    return `<section class="gv-hero">
      <div>
        <h1>Tổng quan giảng dạy · ${viDayName(todayISO)} ${fmtISO(todayISO)}</h1>
        <div class="gv-hero-meta">
          <span>Hôm nay có <b>${todaySlots.filter((x) => !x.item.done).length}</b> ca sắp dạy (${todaySlots.length} ca cả ngày)</span>
          <span>· Quản lý <b>${roster.list.length}</b> học sinh IGCSE 0580</span>
        </div>
      </div>
      <div class="hs-row-acts">
        <button type="button" class="hs-qbtn" data-a="gv-view" data-v="students">Quản lý HS (${roster.list.length})</button>
        <button type="button" class="btn pri sm" data-a="gv-view" data-v="calendar">+ Đặt buổi dạy</button>
      </div>
    </section>
    <section class="hs-kpi-grid" aria-label="Chỉ số toàn lớp">
      <div class="hs-kpi"><small>Ca dạy hôm nay</small><b>${todaySlots.length}</b><div class="hs-kpi-sub">${todaySlots.filter((x) => !x.item.done).length} ca chưa dạy</div></div>
      <div class="hs-kpi"><small>Học sinh đang dạy</small><b>${roster.list.length}</b><div class="hs-kpi-sub">${weekCnt} ca trong tuần này</div></div>
      <div class="hs-kpi"><small>Dạng cần ôn (tổng)</small><b>${totalReview}</b><div class="hs-kpi-sub">Trên toàn bộ học sinh</div></div>
      <div class="hs-kpi"><small>BTVN gần nhất</small><b>${hwTotSum ? `${hwDoneSum}/${hwTotSum}` : '—'}</b><div class="hs-kpi-sub">${hwTotSum ? Math.round((hwDoneSum * 100) / hwTotSum) + '% hoàn thành' : 'Chưa giao'}</div></div>
    </section>
    ${alertsCardHtml}
    <section class="hs-card">
      <div class="hs-card-h">
        <h2>Lịch dạy hôm nay theo giờ</h2>
        <button type="button" class="hs-link" data-a="gv-view" data-v="calendar">Xem cả tuần ›</button>
      </div>
      <div class="gv-timeline">${slotRows || '<div class="gv-empty">Hôm nay chưa có ca dạy nào — bấm <b>+ Đặt buổi dạy</b> để thêm.</div>'}</div>
    </section>`;
  }
  function gvCalendarHtml(roster) {
    const todayISO = isoLocal(new Date());
    const d0 = parseISO(todayISO), dow = (d0.getDay() + 6) % 7;
    const mon = new Date(d0); mon.setDate(d0.getDate() - dow + (GV.calWeekOff || 0) * 7);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const dd = new Date(mon); dd.setDate(mon.getDate() + i);
      return isoLocal(dd);
    });
    const monISO = weekDays[0], sunISO = weekDays[6];
    const allEvs = allCalendarEvents().filter((e) => (GV.calStu === 'all' || e.stu.id === GV.calStu) && e.item.dateISO >= monISO && e.item.dateISO <= sunISO);

    let selPair = null;
    if (GV.calSel) {
      const [sid, eid] = String(GV.calSel).split('|');
      selPair = allEvs.find((e) => e.stu.id === sid && e.item.id === eid) || null;
    }
    if (!selPair && allEvs.length) {
      selPair = allEvs.find((e) => e.item.dateISO === todayISO && !e.item.done) || allEvs.find((e) => !e.item.done) || allEvs[0];
    }

    const colsHtml = weekDays.map((iso) => {
      const isToday = iso === todayISO;
      const dayEvs = allEvs.filter((e) => e.item.dateISO === iso);
      const cards = dayEvs.map(({ stu, item }) => {
        const isSel = selPair && selPair.stu.id === stu.id && selPair.item.id === item.id;
        const hasPlan = !!(Array.isArray(item.plan) && item.plan.length);
        const stCls = item.done ? 'is-done' : hasPlan ? 'is-ready' : 'is-todo';
        const stSym = item.done ? '✓' : hasPlan ? `● ${item.plan.length}` : '○';
        return `<button type="button" class="gv-ev${item.done ? ' done' : ''}${isSel ? ' sel' : ''}" style="--stu-c:${esc(stu.color || '#2563eb')}" data-a="gv-cal-pick" data-v="${esc(stu.id + '|' + item.id)}">
          <div class="gv-ev-t"><span>${esc(item.time.split('–')[0])}</span><span class="gv-ev-st ${stCls}">${stSym}</span></div>
          <div class="gv-ev-stu">${esc(stu.name)}</div>
          <div class="gv-ev-sub">${esc((item.secs || []).join(' · ') || 'Chuyên đề')}</div>
        </button>`;
      }).join('');
      return `<div class="gv-cal-col${isToday ? ' today' : ''}">
        <div class="gv-cal-chd"><span>${shortDay(iso)}</span><span>${fmtISO(iso)}</span></div>
        ${cards || '<div class="hs-row-sub" style="text-align:center;padding:18px 2px">Trống</div>'}
      </div>`;
    }).join('');

    const stuFilterBtns = `<button type="button" class="hs-tab${GV.calStu === 'all' ? ' on' : ''}" data-a="gv-cal-stu" data-v="all">Tất cả (${roster.list.length})</button>`
      + roster.list.map((s) => `<button type="button" class="hs-tab${GV.calStu === s.id ? ' on' : ''}" data-a="gv-cal-stu" data-v="${esc(s.id)}">${esc(s.name)}</button>`).join('');

    const liveSecs = SECS.filter((s) => s.types && s.types.length);
    const bookForm = GV.calForm ? `<div class="hs-sch-form" style="margin-top:8px">
      <label>Học sinh<select id="gvCalStu">${roster.list.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
      <label>Ngày dạy<input type="date" id="gvCalDate" value="${esc(todayISO)}"></label>
      <label>Khung giờ<input type="text" id="gvCalTime" value="19:00–20:30"></label>
      <label>Chủ đề chính<select id="gvCalSec">${liveSecs.map((s) => `<option value="${esc(s.sec)}">${esc(s.sec)} · ${esc(s.title)}</option>`).join('')}</select></label>
      <label>Ghi chú<input type="text" id="gvCalNote" placeholder="Nội dung dự kiến…"></label>
      <div style="display:flex;align-items:flex-end;gap:6px"><button type="button" class="btn pri sm" data-a="gv-cal-add">Lưu buổi</button><button type="button" class="hs-qbtn" data-a="gv-cal-form-toggle">Hủy</button></div>
    </div>` : '';

    let detailHtml = '';
    if (selPair) {
      const { stu, item } = selPair;
      const cwList = item.classwork || [], hwList = item.hwItems || [];
      const cwRows = cwList.map((cw) => {
        const balls = (cw.qs || []).map((q) => `<div class="hs-pilw"><button type="button" class="hs-qball ${q.ok ? 'ok' : 'bad'}">${q.n}</button><div class="hs-pill-pop" role="tooltip"><div class="hs-pop-hd"><span>${esc(cw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${q.ok ? 'Đúng' : 'Sai'} · ${q.s ? fmtSec(q.s) : 'chưa ghi nhận'}</span></div>${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}</div></div>`).join('');
        return `<div class="hs-qrow"><div class="hs-qrow-info"><span class="hs-code">${esc(cw.code)}</span><span>${esc((TYPE[cw.code] || {}).t || cw.code)}</span><span class="hs-qrow-meta">${cw.ok}/${cw.qCount} đúng · ${cw.mins}p</span></div><div class="hs-qballs">${balls}</div></div>`;
      }).join('');
      const hwRows = hwList.map((hw) => {
        const qs = hw.qs || [], okN = qs.filter((q) => q.st === 'ok').length;
        const balls = qs.map((q) => `<div class="hs-pilw"><button type="button" class="hs-qball ${q.st}">${q.n}</button><div class="hs-pill-pop" role="tooltip"><div class="hs-pop-hd"><span>${esc(hw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm'}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}</div></div>`).join('');
        return `<div class="hs-qrow"><div class="hs-qrow-info"><span class="hs-code">${esc(hw.code)}</span><span>${esc(hw.title)}</span><span class="hs-qrow-meta">${okN}/${qs.length} đúng</span></div><div class="hs-qballs">${balls}</div></div>`;
      }).join('');
      const keyVal = `${stu.id}|${item.id}`;
      const isEdit = GV.calEditKey === keyVal;
      const editFormHtml = isEdit ? `<div class="hs-sch-form" style="margin-top:6px">
        <label>Ngày dạy<input type="date" id="gvCalEditDate" value="${esc(item.dateISO)}"></label>
        <label>Khung giờ<input type="text" id="gvCalEditTime" value="${esc(item.time)}"></label>
        <label>Chủ đề chính<select id="gvCalEditSec">${liveSecs.map((s) => `<option value="${esc(s.sec)}"${(item.secs && item.secs[0] === s.sec) ? ' selected' : ''}>${esc(s.sec)} · ${esc(s.title)}</option>`).join('')}</select></label>
        <label>Ghi chú<input type="text" id="gvCalEditNote" value="${esc(item.note || '')}"></label>
        <div style="display:flex;align-items:flex-end;gap:6px"><button type="button" class="btn pri sm" data-a="gv-cal-edit-save" data-v="${esc(keyVal)}">Lưu</button><button type="button" class="hs-qbtn" data-a="gv-cal-edit-cancel">Hủy</button></div>
      </div>` : '';
      const slotPlan = slotPlanOf(stu, item);
      const prepBoxHtml = !item.done ? `<div class="gv-cal-prep">
        <div class="gv-cal-prep-row">
          <b>📋 Chuẩn bị giáo án ca này:</b>
          <span>${slotPlan.length ? `${slotPlan.length} dạng · ${slotPlan.reduce((a, p) => a + (p.min || 10), 0)} phút` : 'Chưa gắn giáo án cụ thể cho ca này'}</span>
          <div class="hs-row-acts" style="margin-left:auto">
            <button type="button" class="hs-qbtn" data-a="gv-cal-prep" data-v="${esc(keyVal)}">Soạn bài cho ca này ›</button>
            <button type="button" class="hs-qbtn" data-a="gv-cal-prep-auto" data-v="${esc(keyVal)}">⚡ Tự điền giáo án</button>
          </div>
        </div>
        ${slotPlan.length ? `<div class="gv-cal-chips">${slotPlan.map((p) => `<span class="gv-cal-chip">${esc(p.code)} · ${esc((TYPE[p.code] || {}).t || p.code)} (${p.min || 10}p)</span>`).join('')}</div>` : ''}
      </div>` : '';
      detailHtml = `<div class="gv-ev-detail">
        <div class="hs-skd-hd">
          <div class="hs-row-t" style="--stu-c:${esc(stu.color || '#2563eb')}">
            <span class="gv-ava">${esc((stu.name || 'H').slice(0, 1).toUpperCase())}</span>
            <b>${esc(stu.name)}</b>
            <span>· ${esc(viDayName(item.dateISO))} ${esc(fmtISO(item.dateISO))} (${esc(item.time)})</span>
            <span class="hs-code">${esc((item.secs || []).join(' · '))}</span>
            ${item.done ? '<span class="hs-tag ok">Đã dạy</span>' : '<span class="hs-tag warn">Sắp dạy</span>'}
          </div>
          <div class="hs-row-acts">
            <button type="button" class="hs-qbtn" data-a="gv-stu-select" data-v="${esc(stu.id)}">Hồ sơ ${esc(stu.name)}</button>
            <button type="button" class="hs-qbtn" data-a="gv-cal-edit" data-v="${esc(keyVal)}">${isEdit ? 'Đóng sửa' : '✎ Sửa lịch'}</button>
            <button type="button" class="hs-qbtn" data-a="gv-cal-done" data-v="${esc(keyVal)}">${item.done ? 'Mở lại' : 'Đánh dấu đã dạy'}</button>
            ${!item.done && item.dateISO === todayISO ? `<button type="button" class="btn pri sm" data-a="gv-stu-go" data-v="${esc(stu.id)}" data-sch="${esc(item.id)}">▶ Vào buổi dạy</button>` : ''}
            <button type="button" class="hs-link mut" data-a="gv-cal-del" data-v="${esc(keyVal)}">Xóa</button>
          </div>
        </div>
        ${editFormHtml}
        ${item.note ? `<div class="hs-row-sub">${esc(item.note)}</div>` : ''}
        ${item.teacherComment ? `<div class="ph-sess-comment"><b>Nhận xét buổi:</b> ${esc(item.teacherComment)}</div>` : ''}
        ${prepBoxHtml}
        ${!cwRows && item.done && item.zeroQNote ? `<div class="hs-row-sub">${esc(item.zeroQNote)}</div>` : ''}
        ${cwRows ? `<div><div class="hs-skd-sec-lbl">Trên lớp</div><div class="hs-qlist">${cwRows}</div></div>` : ''}
        ${hwRows ? `<div><div class="hs-skd-sec-lbl">BTVN buổi này</div><div class="hs-qlist">${hwRows}</div></div>` : ''}
      </div>`;
    }

    return `<section class="gv-hero">
      <div>
        <h1>Lịch dạy tuần · ${fmtISO(monISO)} – ${fmtISO(sunISO)}</h1>
        <div class="gv-hero-meta"><span>Tổng hợp tất cả ca dạy của <b>${roster.list.length}</b> học sinh · ${allEvs.length} ca trong tuần</span></div>
      </div>
      <div class="hs-row-acts">
        <button type="button" class="hs-qbtn" data-a="gv-cal-wk" data-v="-1">‹ Tuần trước</button>
        <button type="button" class="hs-qbtn" data-a="gv-cal-wk" data-v="0">Tuần này</button>
        <button type="button" class="hs-qbtn" data-a="gv-cal-wk" data-v="1">Tuần sau ›</button>
        <button type="button" class="btn pri sm" data-a="gv-cal-form-toggle">${GV.calForm ? 'Đóng' : '+ Đặt buổi dạy'}</button>
      </div>
    </section>
    <section class="hs-card">
      <div class="hs-sch-head">
        <div class="hs-tabs">${stuFilterBtns}</div>
      </div>
      ${bookForm}
      <div class="gv-cal-wrap"><div class="gv-cal-grid">${colsHtml}</div></div>
      ${detailHtml}
    </section>`;
  }
  function gvAllHwHtml(roster) {
    const f = GV.hwStuFilter || 'all';
    const stuTabs = `<button type="button" class="hs-tab${f === 'all' ? ' on' : ''}" data-a="gv-hw-stu-filter" data-v="all">Tất cả (${roster.list.length})</button>`
      + roster.list.map((s) => `<button type="button" class="hs-tab${f === s.id ? ' on' : ''}" data-a="gv-hw-stu-filter" data-v="${esc(s.id)}">${esc(s.name)}</button>`).join('');
    const cards = roster.list.filter((s) => f === 'all' || s.id === f).map((stu) => {
      const snap = studentSnap(stu), sch = studentScheduleOf(stu);
      const hwSt = latestHwStatsFor(stu, snap, sch);
      const hwCur = snap.hw || [];
      let itemsHtml = '';
      if (hwSt.source === 'sch' && hwSt.hwItems && hwSt.hwItems.length) {
        itemsHtml = hwSt.hwItems.map((h) => {
          const qs = h.qs || [], totN = qs.length || 4, dn = qs.filter((q) => q.st === 'ok' || q.st === 'bad').length, okN = qs.filter((q) => q.st === 'ok').length;
          const st = dn === 0 ? 'warn' : (okN / Math.max(1, dn) < 0.7 || dn < totN) ? 'bad' : 'ok';
          const tm = TYPE[h.code] || { t: h.title || h.code };
          const inp = (stu.id === roster.activeId ? S.plan : (stu.plan || [])).some((p) => p.code === h.code);
          return `<div class="gv-pvr">
            <div style="min-width:0;flex:1">
              <div class="hs-row-t"><span class="hs-dot ${st}"></span><span class="hs-code">${esc(h.code)}</span><b>${esc(tm.t)}</b></div>
              <div class="hs-row-sub">${okN}/${totN} đúng · ${dn}/${totN} đã làm</div>
            </div>
            ${inp ? '<span class="hs-tag ok">Trong KH</span>' : `<button type="button" class="hs-qbtn" data-a="gv-hw-add-stu" data-stu="${esc(stu.id)}" data-s="${esc(h.sec)}" data-v="${esc(h.code)}">+ Vào KH ${esc(stu.name)}</button>`}
          </div>`;
        }).join('');
      } else if (hwSt.source === 'prevHw' && hwSt.items && hwSt.items.length) {
        itemsHtml = hwSt.items.map((x) => {
          const tm = TYPE[x.code] || { t: x.code }, wk = weakItem(x);
          const inp = (stu.id === roster.activeId ? S.plan : (stu.plan || [])).some((p) => p.code === x.code);
          return `<div class="gv-pvr">
            <div style="min-width:0;flex:1">
              <div class="hs-row-t"><span class="hs-dot ${x.done === 0 ? 'warn' : wk ? 'bad' : 'ok'}"></span><span class="hs-code">${esc(x.code)}</span><b>${esc(tm.t)}</b></div>
              <div class="hs-row-sub">${x.right}/${x.n} đúng · ${x.done}/${x.n} đã làm</div>
            </div>
            ${inp ? '<span class="hs-tag ok">Trong KH</span>' : `<button type="button" class="hs-qbtn" data-a="gv-hw-add-stu" data-stu="${esc(stu.id)}" data-s="${esc(x.sec)}" data-v="${esc(x.code)}">+ Vào KH ${esc(stu.name)}</button>`}
          </div>`;
        }).join('');
      } else {
        itemsHtml = '<div class="gv-empty">Chưa có BTVN buổi trước.</div>';
      }
      return `<section class="hs-card" style="border-left:3.5px solid ${esc(stu.color || '#2563eb')}">
        <div class="hs-card-h">
          <div class="hs-row-t" style="--stu-c:${esc(stu.color || '#2563eb')}"><span class="gv-ava">${esc((stu.name || 'H').slice(0, 1).toUpperCase())}</span><b>${esc(stu.name)}</b><span class="hs-row-sub">· Đang giao ${hwCur.length} câu</span></div>
          <button type="button" class="hs-link" data-a="gv-stu-select" data-v="${esc(stu.id)}">Mở hồ sơ & Báo cáo ›</button>
        </div>
        <div>${itemsHtml}</div>
      </section>`;
    }).join('');
    return `<section class="gv-hero">
      <div><h1>BTVN &amp; Sổ liên lạc PH toàn lớp</h1><div class="gv-hero-meta"><span>Theo dõi mức hoàn thành BTVN, đưa nhanh dạng yếu vào kế hoạch và mở Báo cáo / Sổ Phụ huynh của từng em</span></div></div>
      <div class="hs-tabs">${stuTabs}</div>
    </section>
    <div class="gv-roster-grid">${cards}</div>`;
  }
  function gvNavHtml(sum, stu, roster) {
    const todayISO = isoLocal(new Date());
    const swPop = (!EDIT_STU && GV.stuMenuOpen) ? `<div class="gv-sw-pop" role="dialog" aria-label="Đổi học sinh">
      <input type="text" id="gvSwSearch" class="hs-sk-search" style="width:100%;min-width:0;box-sizing:border-box;height:28px" placeholder="Tìm nhanh học sinh…" autocomplete="off">
      <div class="gv-sw-list">${(roster && roster.list ? roster.list : []).map((s) => {
        const isCur = stu && s.id === stu.id;
        const sSum = buildSkillSummaryFor(s);
        const sSch = studentScheduleOf(s);
        const nxt = sSch.find((x) => !x.done && x.dateISO >= todayISO) || sSch.find((x) => !x.done);
        const sub = nxt ? `${nxt.dateISO === todayISO ? 'Hôm nay' : fmtISO(nxt.dateISO)} · ${nxt.time.split('–')[0]}` : s.grade;
        return `<button type="button" class="gv-sw-item${isCur ? ' on' : ''}" style="--stu-c:${esc(s.color || '#2563eb')}" data-a="gv-stu-select" data-v="${esc(s.id)}" data-q="${esc(noAcc(`${s.name} ${s.grade}`))}">
          <span class="gv-stu-left">
            <span class="gv-ava">${esc((s.name || 'H').slice(0, 1).toUpperCase())}</span>
            <span class="gv-stu-txt"><b>${esc(s.name)}</b><small>${esc(sub)}</small></span>
          </span>
          ${sSum.review.length ? `<span class="hs-dot warn" title="${sSum.review.length} dạng cần ôn"></span>` : '<span style="color:#16a34a;font-size:11px">✓</span>'}
        </button>`;
      }).join('')}</div>
      <div class="gv-sw-foot">
        <button type="button" class="hs-link" data-a="gv-sw-add">+ Thêm HS mới</button>
        <button type="button" class="hs-link" data-a="gv-view" data-v="students">Tất cả (${roster && roster.list ? roster.list.length : 0}) ›</button>
      </div>
    </div>` : '';
    const stuHtml = EDIT_STU
      ? `<input id="stuInp" class="stu-inp" value="${esc(S.studentName || 'Phúc')}" maxlength="40" autocomplete="off">`
      : `<div class="gv-sw-wrap">
          <button type="button" class="gv-sw-btn${GV.stuMenuOpen ? ' on' : ''}" style="--stu-c:${esc((stu && stu.color) || '#2563eb')}" data-a="gv-sw-toggle" title="Chuyển nhanh sang học sinh khác">
            <span class="gv-ava">${esc((S.studentName || 'P').slice(0, 1).toUpperCase())}</span>
            <span>${esc(S.studentName || 'Phúc')}</span>
            <span style="font-size:10px;color:#64748b">▾</span>
          </button>
          <button type="button" class="gv-edit-ico" data-a="edit-stu" title="Đổi tên học sinh">✎</button>
          ${swPop}
        </div>`;
    const hwCnt = S.hw.length ? `<span class="hs-cnt">${S.hw.length}</span>` : '';
    return `<nav class="gv-nav" aria-label="Không gian riêng của ${esc(S.studentName || 'Phúc')}">
      <div class="hs-row-t" style="gap:6px;--stu-c:${esc((stu && stu.color) || '#2563eb')}">
        <button type="button" class="gv-back-btn" data-a="gv-view" data-v="overview" title="Quay về Portal chung quản lý tất cả học sinh">← Portal GV</button>
        <span class="gv-nav-sep" aria-hidden="true"></span>
        ${stuHtml}
        <span class="hs-row-sub gv-nav-grade" style="white-space:nowrap">${esc((stu && stu.grade) || 'IGCSE 0580')}</span>
      </div>
      <div class="hs-tabs" role="tablist">
        <button type="button" class="hs-tab${GV.tab === 'today' ? ' on' : ''}" data-a="gv-tab" data-v="today">Buổi hôm nay</button>
        <button type="button" class="hs-tab${GV.tab === 'progress' ? ' on' : ''}" data-a="gv-tab" data-v="progress">Tiến độ <span class="hs-cnt">${sum.learned.length}/${sum.total}</span></button>
        <button type="button" class="hs-tab${GV.tab === 'schedule' ? ' on' : ''}" data-a="gv-tab" data-v="schedule">Lịch riêng</button>
        <button type="button" class="hs-tab${GV.tab === 'hw' ? ' on' : ''}" data-a="gv-tab" data-v="hw">BTVN &amp; Báo cáo${hwCnt}</button>
      </div>
      <div class="hs-row-acts" style="margin-left:auto">
        <button type="button" class="hs-qbtn" data-a="open-hs" title="Mở cửa sổ màn hình học sinh của ${esc(S.studentName || 'Phúc')}">🖥 Màn HS</button>
        <button type="button" class="hs-qbtn" data-a="open-ph" title="Xem Sổ liên lạc Phụ huynh của ${esc(S.studentName || 'Phúc')}">👨‍👩‍👦 Màn PH</button>
        <button type="button" class="hs-join-btn" data-a="pp-go">${S.sessionLive ? '▶ Tiếp tục buổi ›' : '▶ Vào buổi ›'}</button>
      </div>
    </nav>`;
  }
  function miniQballsHtml(qs, code) {
    if (!Array.isArray(qs) || !qs.length) return '';
    return `<div class="hs-qballs gv-pvh-balls">${qs.map((q) => {
      const st = q.st || (q.ok ? 'ok' : 'bad');
      const stLbl = st === 'ok' ? 'Đúng' : st === 'bad' ? 'Sai' : 'Chưa làm';
      return `<div class="hs-pilw">
        <button type="button" class="hs-qball ${esc(st)}">${q.n}</button>
        <div class="hs-pill-pop" role="tooltip">
          <div class="hs-pop-hd"><span>${esc(code)} · Câu ${q.n} (${esc(q.lv || 'Med')})</span><span>${stLbl}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>
          ${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}
        </div>
      </div>`;
    }).join('')}</div>`;
  }
  function pa4QballsHtml(qs, sec, code, ssLabel, ssIdx, ssId) {
    if (!Array.isArray(qs) || !qs.length) return '';
    const ch15 = isCh15Code(code);
    const useSec = sec || (TYPE[code] && TYPE[code].sec) || '';
    const T = ch15 ? findT(useSec, code) : null;
    return `<div class="hs-qballs pa4-qballs">${qs.map((q) => {
      const st = q.st || (q.ok ? 'ok' : 'bad');
      const pk = `${code}|${ssIdx}|${q.n}`;
      const isPin = PA4.pinQ && PA4.pinQ.pk === pk;
      const stLbl = st === 'ok' ? 'Đúng' : st === 'bad' ? 'Sai' : 'Chưa làm';
      const inf = ch15 ? ch15StepInfoOfQ(T, code, q.qid || q.id || '', q.stepId, q.stepLbl) : null;
      const stepLbl = inf ? inf.label : '';
      const stepTag = inf ? inf.tag : '';
      const stepId = inf ? inf.id : '';
      const stepIdx = inf ? inf.idx : -1;
      const tip = ch15
        ? `${code} · Câu ${q.n}${stepLbl ? ' (' + stepLbl + ')' : ''} · ${stLbl}${q.note ? ' — ' + q.note : ''} — Bấm để xem & mở lên bảng`
        : `${code} · Câu ${q.n} (${q.lv || 'Med'}) · ${stLbl} — Bấm để xem & mở lên bảng`;
      const body = stepTag ? `${q.n}<small class="pa4-qb-tag">·${esc(stepTag)}</small>` : `${q.n}`;
      return `<button type="button" class="hs-qball ${esc(st)}${stepTag ? ' has-tag' : ''}${isPin ? ' pin' : ''}" data-a="pa4-qball" data-pk="${esc(pk)}" data-c="${esc(code)}" data-s="${esc(sec)}" data-qn="${q.n}" data-lv="${esc(q.lv || 'Medium')}" data-st="${esc(st)}" data-sec="${q.s || 0}" data-lbl="${esc(ssLabel || '')}" data-note="${esc(q.note || '')}" data-qid="${esc(q.qid || q.id || '')}" data-ssid="${esc(ssId || '')}" data-aid="${esc(q.attemptId || '')}" data-step-lbl="${esc(stepLbl)}" data-step-id="${esc(stepId)}" data-step-idx="${stepIdx}" title="${esc(tip)}">${body}</button>`;
    }).join('')}</div>`;
  }
  function doneSessionsOf(sch) {
    return (sch || []).filter((it) => it && it.done && ((it.classwork && it.classwork.length) || (it.hwItems && it.hwItems.length)))
      .slice().sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
  }
  function hwMapFromSch(sch) {
    const out = {};
    doneSessionsOf(sch).forEach((it) => {
      (it.hwItems || []).forEach((hw) => {
        if (hw && hw.code && !out[hw.code]) out[hw.code] = Object.assign({ dateISO: it.dateISO }, hw);
      });
    });
    return out;
  }
  function skillPrepInfo(code, sum, stu, sch) {
    const r = (sum && sum.map && sum.map[code]) || null;
    const tm = TYPE[code] || { t: code, tv: '', sec: '' };
    const flgObj = S.flags && S.flags[code] && !S.flags[code].checked ? S.flags[code] : null;
    const etTopic = ((stu && stu.entranceTest && stu.entranceTest.topics) || []).find((t) => t.code === code) || null;
    const hwLatest = hwMapFromSch(sch)[code] || null;
    const hwTodo = hwLatest && Array.isArray(hwLatest.qs) ? hwLatest.qs.filter((q) => q.st === 'todo').length : 0;
    const hwTot = hwLatest && Array.isArray(hwLatest.qs) ? hwLatest.qs.length : 0;
    const ch15 = isCh15Code(code);
    const ch15Pat = ch15 ? ch15SkillPatSummary((tm && tm.sec) || '', code, r) : null;
    let cueStepIdx = null;
    const lvText = ch15Pat
      ? ch15Pat.steps.filter((b) => b.n > 0).map((b) => `${b.tag} ${b.ok}/${b.n}`).join(' · ')
      : ch15 ? '' : (r ? ['Easy', 'Medium', 'Hard']
        .map((l) => r.byLv[l] && r.byLv[l].n ? `${l[0]} ${r.byLv[l].ok}/${r.byLv[l].n}` : '')
        .filter(Boolean).join(' · ') : '');
    const lastSess = r && r.sessions && r.sessions.length ? r.sessions[r.sessions.length - 1] : null;
    const lastText = lastSess ? `${lastSess.label} (${lastSess.ok}/${lastSess.n}${lastSess.mins ? ' · ' + lastSess.mins + 'p' : ''})` : '';
    const noteSeen = new Set();
    const notes = [];
    const pushN = (txt) => {
      const t = String(txt || '').trim();
      if (t && !noteSeen.has(t)) { noteSeen.add(t); notes.push(t); }
    };
    if (flgObj && flgObj.note) pushN('GV nhắc: ' + flgObj.note);
    if (r && r.notes) r.notes.forEach(pushN);
    if (hwLatest && hwLatest.status === 'bad' && hwLatest.note) pushN(hwLatest.note);
    if (etTopic && etTopic.pct < 70 && etTopic.note) pushN('Đầu vào: ' + etTopic.note);
    const hasPendingHw = (hwTot > 0 && hwTodo === hwTot) || !!(hwLatest && hwLatest.status === 'todo');
    let dot = 'mut', badge = 'Chưa học', role = { cls: 'new', label: '✨ Bài mới' }, startCue = 'Kiến thức mới';
    if (r && r.learned) {
      const pctTxt = r.pct !== null ? `${r.pct}%` : '—';
      badge = `${pctTxt} · ${r.ok}/${r.n}`;
      if (flgObj || r.weak || (r.pct !== null && r.pct < 70)) {
        dot = (flgObj || (r.pct !== null && r.pct < 55)) ? 'bad' : 'warn';
        role = { cls: 'review', label: '🔁 Ôn lỗi' };
        startCue = (r.pct !== null && r.pct < 50) ? 'Củng cố kiến thức nền' : (ch15 ? 'Chữa câu sai theo từng dạng' : 'Chữa lỗi cũ → Medium');
      } else {
        dot = 'ok';
        badge = `✓ ${pctTxt} · ${r.ok}/${r.n}`;
        role = { cls: 'levelup', label: '📈 Nâng mức' };
        startCue = ch15 ? 'Luyện đủ các dạng & câu nâng cao' : (r.byLv && r.byLv.Hard && r.byLv.Hard.n >= 2 ? 'Đã vững · ôn nhanh Hard' : 'Luyện tiếp Medium/Hard');
      }
      if (hasPendingHw) {
        role = { cls: 'hw', label: '📝 Chữa BTVN' };
        startCue = `Chữa BTVN (${hwTodo} câu chưa làm)`;
      }
    } else if (hasPendingHw) {
      dot = 'warn';
      badge = `⏳ BTVN 0/${hwTot || '?'}`;
      role = { cls: 'hw', label: '📝 Chữa BTVN' };
      startCue = 'Kiểm tra lý thuyết & BTVN tồn';
    } else if (etTopic) {
      dot = etTopic.lv === 'bad' ? 'bad' : etTopic.lv === 'warn' ? 'warn' : 'ok';
      badge = `📌 Đầu vào ${etTopic.pct}%`;
      role = etTopic.pct < 70 ? { cls: 'new', label: '⚠ Bài mới ưu tiên' } : { cls: 'new', label: '✨ Bài mới' };
      startCue = etTopic.pct < 70 ? 'Đầu vào yếu → giảng kỹ Learn' : 'Kiến thức mới';
    }
    if (ch15Pat && ch15Pat.steps.length && !hasPendingHw) {
      const badSteps = ch15Pat.steps.filter((b) => b.st === 'bad' || b.st === 'warn');
      const todoSteps = ch15Pat.steps.filter((b) => b.st === 'todo');
      const okCount = ch15Pat.steps.filter((b) => b.st === 'ok').length;
      if (badSteps.length) {
        cueStepIdx = badSteps[0].idx;
        startCue = 'Cần củng cố: ' + badSteps.map((b) => b.label).join(', ');
      } else if (r && r.learned && todoSteps.length) {
        cueStepIdx = todoSteps[0].idx;
        startCue = `Đã qua ${okCount}/${ch15Pat.steps.length} dạng · Tiếp: ${todoSteps[0].label}`;
      } else if (r && r.learned) {
        startCue = `Đã vững cả ${ch15Pat.steps.length}/${ch15Pat.steps.length} dạng`;
      } else if (!etTopic || etTopic.pct >= 70) {
        cueStepIdx = 0;
        startCue = `${ch15Pat.steps.length} dạng: ${ch15Pat.steps.map((b) => b.label).join(' · ')}`;
      }
    }
    const filterTags = ['all'];
    if (dot === 'bad' || dot === 'warn' || flgObj || (r && r.needReview) || (etTopic && etTopic.pct < 70)) filterTags.push('weak');
    if (hasPendingHw || (r && r.prevWeak)) filterTags.push('hw');
    if (!r || !r.learned) filterTags.push('new');
    else if (dot === 'ok') filterTags.push('ok');
    return { code, tm, r, dot, badge, role, startCue, lvText, lastText, notes, hwTodo, hwTot, flgObj, etTopic, filterTags, ch15Pat, cueStepIdx };
  }
  function buildPriorityList(snap, sum, stu, sch) {
    const map = {};
    const doneHws = doneSessionsOf(sch);
    const lastHwList = (doneHws[0] && doneHws[0].hwItems) || [];
    const pushP = (code, sec, kind, rank, srcTag, why) => {
      if (!code || !TYPE[code] || map[code]) return;
      map[code] = { code, sec: sec || TYPE[code].sec || S.sec, kind, rank, srcTag, why };
    };
    pendingFlags().forEach((f) => pushP(f.code, f.sec, 'flag', 0, '🚩 GV đánh dấu', f.note ? `GV nhắc: ${f.note}` : `Đánh dấu (${f.level || 'Medium'})`));
    lastHwList.forEach((h) => {
      const qs = h.qs || [], doneN = qs.filter((q) => q.st === 'ok' || q.st === 'bad').length, okN = qs.filter((q) => q.st === 'ok').length;
      if (h.status === 'todo' || doneN === 0) pushP(h.code, h.sec, 'hw', 1, '📝 BTVN tồn', `Chưa làm ${qs.length} câu (${fmtISO(doneHws[0].dateISO)})`);
      else if (h.status === 'bad' || (doneN > 0 && okN / doneN < 0.7)) pushP(h.code, h.sec, 'hw', 1, `📝 BTVN ${okN}/${qs.length}`, h.note || 'Còn câu sai trong BTVN');
    });
    const P0 = S.prevHw && S.prevHw[0];
    if (P0 && P0.items) {
      P0.items.filter(weakItem).forEach((x) => pushP(x.code, x.sec, 'weak', 2, `📋 BTVN ${x.right}/${x.n}`, x.done < x.n ? `${x.n - x.done} câu chưa làm` : `Đúng ${x.right}/${x.done} câu`));
    }
    (sum && sum.review ? sum.review.slice() : []).sort((a, b) => (a.pct ?? 999) - (b.pct ?? 999)).forEach((r) => {
      pushP(r.code, r.sec, 'weak', 3, `📉 ${r.pct !== null ? r.pct + '%' : 'Cần ôn'} (${r.ok}/${r.n})`, (r.notes && r.notes[0]) || 'Độ chính xác dưới 70%');
    });
    ((stu && stu.entranceTest && stu.entranceTest.topics) || []).filter((t) => t.pct < 70).forEach((t) => {
      pushP(t.code, t.sec, 'et', 4, `📌 Đầu vào ${t.pct}%`, t.note || `${t.ok}/${t.total} câu đạt`);
    });
    return Object.values(map).sort((a, b) => a.rank - b.rank);
  }
  function skillMaxDetailHtml(code, sum, stu, sch, focusSess) {
    const info = skillPrepInfo(code, sum, stu, sch), tm = info.tm, r = info.r;
    const avgS = r && r.n > 0 && r.totalSec > 0 ? Math.round(r.totalSec / r.n) : 0;
    const secCode = (tm && tm.sec) || (info.r && info.r.sec) || S.sec;
    const ch15 = isCh15Code(code);
    if (ch15) ensurePlanCh15Packs(secCode);
    const Tdet = ch15 ? findT(secCode, code) : null;
    const inp = S.plan.some((p) => p.code === code);
    const qTableHtml = (qs) => {
      if (!Array.isArray(qs) || !qs.length) return '';
      return `<table class="gv-qtable"><thead><tr><th>Câu</th><th>${ch15 ? 'Dạng' : 'Mức'}</th><th>KQ</th><th>Thời gian</th><th>Lỗi / Ghi chú</th></tr></thead><tbody>${qs.map((q) => {
        const st = q.st || (q.ok ? 'ok' : 'bad');
        const stCls = st === 'ok' ? 'ok' : st === 'bad' ? 'bad' : 'is-todo';
        const stLbl = st === 'ok' ? '✓ Đúng' : st === 'bad' ? '✗ Sai' : '⏳ Chưa làm';
        const col2 = ch15 ? ((ch15StepInfoOfQ(Tdet, code, q.qid || q.id || '', q.stepId, q.stepLbl) || {}).label || '—') : (q.lv || 'Medium');
        return `<tr><td><b>#${q.n}</b></td><td>${esc(col2)}</td><td><span class="gv-qst ${stCls}">${stLbl}</span></td><td>${q.s ? fmtSec(q.s) : '—'}</td><td>${q.note ? esc(q.note) : (st === 'ok' ? '<span style="color:#64748b">Ổn</span>' : '—')}</td></tr>`;
      }).join('')}</tbody></table>`;
    };
    const kpiStrip = `<div class="gv-det-kpis">
      <div class="gv-det-kpi">Tích lũy: <b>${esc(info.badge)}</b></div>
      <div class="gv-det-kpi">${ch15 ? 'Theo dạng:' : 'Theo mức:'} <b>${esc(info.lvText || 'Chưa có')}</b></div>
      <div class="gv-det-kpi">Tốc độ TB: <b>${avgS ? fmtSec(avgS) + '/câu' : '—'}</b></div>
      <div class="gv-det-kpi">Mở đầu: <b>${esc(info.startCue)}</b></div>
    </div>`;
    let sessHtml = '';
    if (focusSess && focusSess.qs && focusSess.qs.length) {
      sessHtml = `<div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px"><b>${esc(focusSess.label)}</b><span>${focusSess.ok}/${focusSess.n} đạt${focusSess.mins ? ' · ' + focusSess.mins + 'p' : ''}</span></div>
        ${qTableHtml(focusSess.qs)}
      </div>`;
    } else if (r && r.sessions && r.sessions.length) {
      sessHtml = r.sessions.slice().reverse().map((ss) => `<div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px"><b>${esc(ss.label)}</b><span>${ss.ok}/${ss.n} đúng${ss.mins ? ' · ' + ss.mins + 'p' : ''}</span></div>
        ${qTableHtml(ss.qs)}
      </div>`).join('');
    } else {
      sessHtml = `<div>${tm.tv ? `<b>Nội dung:</b> ${esc(tm.tv)} · ` : ''}Chưa có lượt làm bài được ghi nhận.${info.etTopic ? ` <b>Đầu vào:</b> ${info.etTopic.ok}/${info.etTopic.total} (${info.etTopic.pct}%) — ${esc(info.etTopic.note || '')}` : ''}</div>`;
    }
    const notesHtml = info.notes.length ? `<div class="gv-brief-err">Lưu ý: ${esc(info.notes.join(' · '))}</div>` : '';
    return `<div class="gv-max-det">
      ${kpiStrip}
      ${sessHtml}
      ${notesHtml}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div class="hs-row-acts">
          ${inp ? `<button type="button" class="hs-qbtn" data-a="gv-plan-rm-code" data-v="${esc(code)}">✓ Trong KH (Bỏ)</button>` : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(code)}" data-s="${esc(secCode)}">+ Thêm vào KH</button>`}
          ${info.flgObj ? `<button type="button" class="hs-link mut" data-a="flag-check" data-v="${esc(code)}">✓ Đã ổn</button>` : ''}
        </div>
        <button type="button" class="hs-qbtn gv-prow-play" data-a="gv-teach-now" data-s="${esc(secCode)}" data-v="${esc(code)}">▶ Mở giảng dạng này</button>
      </div>
    </div>`;
  }
  function gvPrevHwCardHtml(stu, sch, embedded) {
    stu = stu || activeStudent();
    sch = sch || studentScheduleOf(stu);
    const sum = buildSkillSummary(gvSnap(), sch);
    const P = S.prevHw && S.prevHw[0];
    const hwSessions = doneSessionsOf(sch).filter((it) => it.hwItems && it.hwItems.length);
    const schByCode = hwMapFromSch(sch);
    const useLatest = !GV.editPrevHw && hwSessions.length > 0 && GV.prevHwTab !== 'manual';
    if (!P && !hwSessions.length) {
      return embedded ? '<div class="gv-empty">Chưa có dữ liệu BTVN buổi trước.</div>' : '<section class="hs-card"><div class="hs-card-h"><h2>BTVN buổi trước</h2></div><div class="gv-empty">Chưa có dữ liệu BTVN buổi trước.</div></section>';
    }
    const tabsHtml = (!GV.editPrevHw && hwSessions.length && P) ? `<div class="hs-tabs" style="margin-bottom:6px">
      <button type="button" class="hs-tab${useLatest ? ' on' : ''}" data-a="gv-pvh-tab" data-v="latest">BTVN buổi ${fmtISO(hwSessions[0].dateISO)} (${hwSessions[0].hwItems.length} bài)</button>
      <button type="button" class="hs-tab${!useLatest ? ' on' : ''}" data-a="gv-pvh-tab" data-v="manual">Tổng hợp / Chấm tay (${P.items.length})</button>
    </div>` : '';
    let n = 0, doneC = 0, rightC = 0, subLbl = '', rowsHtml = '', weakAddCodes = [];
    if (useLatest) {
      const ls0 = hwSessions[0];
      subLbl = `${fmtISO(ls0.dateISO)} · ${(ls0.secs || []).join(', ')}`;
      rowsHtml = ls0.hwItems.map((h) => {
        const qs = h.qs || [], totN = qs.length || 4, dn = qs.filter((q) => q.st === 'ok' || q.st === 'bad').length, okN = qs.filter((q) => q.st === 'ok').length;
        const wrong = Math.max(0, dn - okN), todo = Math.max(0, totN - dn);
        n += totN; doneC += dn; rightC += okN;
        const st = todo === totN || dn === 0 ? 'warn' : (okN / Math.max(1, dn) < 0.7 || todo > 0) ? 'bad' : 'ok';
        const inp = S.plan.some((it) => it.code === h.code);
        if (st !== 'ok' && !inp) weakAddCodes.push({ code: h.code, sec: h.sec });
        const tm = TYPE[h.code] || { t: h.title || h.code, sec: h.sec };
        const stTag = todo === totN ? '<span class="hs-tag warn">Chưa làm</span>' : wrong ? '<span class="hs-tag bad">Cần chữa</span>' : '<span class="hs-tag ok">Đạt</span>';
        const isDet = embedded && (GV.srcExpandAll || GV.srcDetailCode === h.code);
        const detHtml = isDet ? skillMaxDetailHtml(h.code, sum, stu, sch, { label: `BTVN · ${fmtISO(ls0.dateISO)} · ${tm.t}`, ok: okN, n: totN, mins: h.mins || 0, qs }) : '';
        return `<div class="gv-sitem">
          <div class="gv-pvr" style="border-top:0">
            <div style="flex:1;min-width:0">
              <div class="hs-row-t"><span class="hs-dot ${st}"></span><span class="sec-tag ${secCls(h.sec)}">${esc(h.sec)}</span><span class="hs-code">${esc(h.code)}</span><b>${esc(tm.t)}</b>${stTag}</div>
              <div class="pvb" style="height:4px;margin:5px 0 3px"><i class="r" style="width:${100 * okN / Math.max(1, totN)}%"></i><i class="w" style="width:${100 * wrong / Math.max(1, totN)}%"></i></div>
              <div class="gv-pvh-stat"><span>Làm <b>${dn}/${totN}</b></span><span>·</span><span>Đúng <b>${okN}/${dn}</b></span>${wrong ? `<span class="is-bad">· ${wrong} sai</span>` : ''}${todo ? `<span class="is-warn">· ${todo} chưa làm</span>` : ''}${h.mins ? `<span>· ${h.mins}p</span>` : ''}${h.note && h.note !== 'Chưa làm' ? `<span class="${st === 'bad' ? 'is-bad' : ''}">· ${esc(h.note)}</span>` : ''}</div>
              ${miniQballsHtml(qs, h.code)}
            </div>
            <div class="hs-row-acts">
              ${embedded ? `<button type="button" class="hs-qbtn" data-a="gv-src-detail" data-v="${esc(h.code)}" title="Xem bảng từng câu">${isDet ? '▴' : '▾'}</button>` : ''}
              ${inp ? '<span class="hs-tag ok">Trong KH</span>' : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(h.code)}" data-s="${esc(h.sec)}">+ Ôn lại</button>`}
            </div>
          </div>
          ${detHtml}
        </div>`;
      }).join('');
    } else if (P) {
      subLbl = `${fmtD(P.date)}${P.demo ? ' · mẫu' : ''}`;
      n = P.items.reduce((a, x) => a + x.n, 0); doneC = P.items.reduce((a, x) => a + x.done, 0); rightC = P.items.reduce((a, x) => a + x.right, 0);
      weakAddCodes = P.items.filter(weakItem).filter((x) => !S.plan.some((it) => it.code === x.code));
      rowsHtml = P.items.map((x, idx) => {
        const tm = TYPE[x.code] || { t: x.code, sec: x.sec }, wrong = Math.max(0, x.done - x.right), todo = Math.max(0, x.n - x.done);
        const st = x.done === 0 ? 'warn' : weakItem(x) ? 'bad' : 'ok', inp = S.plan.some((it) => it.code === x.code);
        const schHw = schByCode[x.code];
        const isDet = embedded && !GV.editPrevHw && (GV.srcExpandAll || GV.srcDetailCode === x.code);
        const statHtml = GV.editPrevHw
          ? `<div class="pvr-ctrl" style="margin-top:3px">
              <span class="pvr-grp">Làm: <button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="done" data-d="-1" ${x.done <= 0 ? 'disabled' : ''}>−</button><b>${x.done}/${x.n}</b><button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="done" data-d="1" ${x.done >= x.n ? 'disabled' : ''}>+</button></span>
              <span class="pvr-grp">Đúng: <button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="right" data-d="-1" ${x.right <= 0 ? 'disabled' : ''}>−</button><b>${x.right}/${x.done}</b><button type="button" class="st-btn" data-a="pvh-step" data-i="${idx}" data-f="right" data-d="1" ${x.right >= x.n ? 'disabled' : ''}>+</button></span>
              ${todo ? `<span class="hs-row-sub">${todo} chưa làm</span>` : ''}
            </div>`
          : `<div class="gv-pvh-stat"><span>Làm <b>${x.done}/${x.n}</b></span><span>·</span><span>Đúng <b>${x.right}/${x.done}</b></span>${wrong ? `<span class="is-bad">· ${wrong} sai</span>` : ''}${todo ? `<span class="is-warn">· ${todo} chưa làm</span>` : ''}${schHw && schHw.note ? `<span class="${st === 'bad' ? 'is-bad' : ''}">· ${esc(schHw.note)}</span>` : ''}</div>${schHw ? miniQballsHtml(schHw.qs, x.code) : ''}`;
        const detHtml = isDet ? skillMaxDetailHtml(x.code, sum, stu, sch, schHw ? { label: `BTVN · ${tm.t}`, ok: x.right, n: x.n, mins: schHw.mins || 0, qs: schHw.qs } : null) : '';
        return `<div class="gv-sitem">
          <div class="gv-pvr" style="border-top:0">
            <div style="flex:1;min-width:0">
              <div class="hs-row-t"><span class="hs-dot ${st}"></span><span class="sec-tag ${secCls(x.sec)}">${esc(x.sec)}</span><span class="hs-code">${esc(x.code)}</span><b>${esc(tm.t)}</b></div>
              <div class="pvb" style="height:4px;margin:5px 0 3px"><i class="r" style="width:${100 * x.right / Math.max(1, x.n)}%"></i><i class="w" style="width:${100 * wrong / Math.max(1, x.n)}%"></i></div>
              ${statHtml}
            </div>
            <div class="hs-row-acts">
              ${embedded && !GV.editPrevHw ? `<button type="button" class="hs-qbtn" data-a="gv-src-detail" data-v="${esc(x.code)}" title="Xem chi tiết">${isDet ? '▴' : '▾'}</button>` : ''}
              ${inp ? '<span class="hs-tag ok">Trong KH</span>' : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(x.code)}" data-s="${esc(x.sec)}">+ Ôn lại</button>`}
            </div>
          </div>
          ${detHtml}
        </div>`;
      }).join('');
    }
    const hdr = `<div class="gv-wb-hd" style="margin-bottom:4px">
      <span><b>BTVN buổi trước</b> <small style="color:#64748b">${esc(subLbl)} · <b>${doneC}/${n}</b> làm · <b>${rightC}</b> đúng</small></span>
      <div class="hs-row-acts">
        ${embedded && !GV.editPrevHw ? `<button type="button" class="hs-link" data-a="gv-src-expall">${GV.srcExpandAll ? 'Thu gọn chi tiết' : 'Mở hết chi tiết'}</button>` : ''}
        ${P ? `<button type="button" class="hs-link" data-a="gv-pvh-edit-toggle">${GV.editPrevHw ? '✓ Xong' : '✎ Sửa tay'}</button>` : ''}
      </div>
    </div>`;
    const foot = weakAddCodes.length ? `<div class="hs-row-acts" style="margin-top:8px"><button type="button" class="hs-link" data-a="gv-add-priority">+ Đưa các dạng chưa ổn lên đầu KH ›</button></div>` : '';
    const inner = `${hdr}${tabsHtml}<div>${rowsHtml}</div>${foot}`;
    return embedded ? inner : `<section class="hs-card">${inner}</section>`;
  }
  function gvTodayTabHtml(snap, sum, stu) {
    const sch = studentScheduleOf(stu), todayISO = isoLocal(new Date());
    const todayCls = sch.find((it) => !it.done && it.dateISO === todayISO) || sch.find((it) => !it.done);
    const doneList = doneSessionsOf(sch);
    const lastDone = doneList[0] || null;
    const upList = sch.filter((it) => !it.done);
    const nextCls = upList.find((it) => todayCls && it.id !== todayCls.id) || null;
    const priList = buildPriorityList(snap, sum, stu, sch);
    const phases = buildSuggestedPhases(snap, sum, stu, sch, S.total || 90);
    const et = entranceTestFor(stu);
    const tot = planMin(), total = S.total || 90, over = tot > total, pct = Math.min(100, Math.round(100 * tot / total));
    const isTodayNote = !!(todayCls && todayCls.dateISO === todayISO);
    const todayHdrLbl = todayCls ? (isTodayNote ? 'Hôm nay' : 'Buổi tới') : 'Buổi hôm nay';
    const todayNote = todayCls
      ? `${isTodayNote ? '' : fmtISO(todayCls.dateISO) + ' '}${todayCls.time} · ${(todayCls.secs || []).map((s) => `${s} ${(secMeta(s) || {}).title || ''}`).join(', ')}`
      : `IGCSE 0580 · Chương 14–15`;

    const hero = `<section class="gv-hero is-compact">
      <div class="gv-hero-line">
        <span>📅 <b>${todayHdrLbl}:</b> ${esc(todayNote)}</span>
        <button type="button" class="hs-link" data-a="gv-tab" data-v="progress">🎯 Đầu vào ${et.score != null ? `${et.score}/${et.total}` : 'Chưa đánh giá'} ›</button>
        <button type="button" class="hs-link" data-a="gv-go-weak">Ôn ${priList.length} dạng ›</button>
      </div>
      <div class="hs-row-acts">
        <label class="pp-tot" style="font-size:12.5px;color:#475569;font-weight:500">Thời lượng <select id="ppTotal" style="height:28px;padding:0 8px;font-size:12.5px">${[45, 60, 75, 90, 120].map((m) => `<option value="${m}" ${m === total ? 'selected' : ''}>${m} phút</option>`).join('')}</select></label>
        <div class="lay-sw" role="group" aria-label="Cỡ chữ hiển thị">${[100, 115, 130].map((sc) => `<button type="button" class="${(S.uiScale || 100) === sc ? 'on' : ''}" data-a="ui-scale" data-v="${sc}">${sc}%</button>`).join('')}</div>
      </div>
    </section>`;

    const hwSessions = doneList.filter((it) => it.hwItems && it.hwItems.length);
    const P0 = S.prevHw && S.prevHw[0];
    let hwBadgeTxt = '0';
    if (hwSessions.length) {
      const lsH = hwSessions[0].hwItems;
      const dn = lsH.reduce((a, h) => a + (h.qs || []).filter((q) => q.st === 'ok' || q.st === 'bad').length, 0);
      const tn = lsH.reduce((a, h) => a + ((h.qs && h.qs.length) || 0), 0);
      hwBadgeTxt = `${dn}/${tn}`;
    } else if (P0 && P0.items) {
      const dn = P0.items.reduce((a, x) => a + x.done, 0), tn = P0.items.reduce((a, x) => a + x.n, 0);
      hwBadgeTxt = `${dn}/${tn}`;
    }
    const prevSec0 = lastDone && lastDone.secs && lastDone.secs[0];
    const todaySec0 = todayCls && todayCls.secs && todayCls.secs[0];
    const nextBadgeTxt = (prevSec0 && todaySec0 && prevSec0 !== todaySec0) ? `${prevSec0}→${todaySec0}` : (todaySec0 || prevSec0 || 'Lộ trình');

    const srcTabs = [
      ['suggest', '✨ Gợi ý buổi này', `${total}p`],
      ['prev', '⏪ Bài buổi trước', doneList.length ? fmtISO(doneList[0].dateISO) : '0'],
      ['hw', '📝 BTVN trước', hwBadgeTxt],
      ['weak', '🔴 Kỹ năng yếu', String(priList.length)],
      ['next', '➡️ Tiếp mạch', nextBadgeTxt],
      ['all', '📚 Kho skill', String(sum.total)],
    ];
    const srcTabBar = `<div class="gv-wb-tabs" role="tablist">${srcTabs.map(([k, lbl, cnt]) => `<button type="button" class="gv-wbt${GV.srcTab === k ? ' on' : ''}" data-a="gv-src-tab" data-v="${k}"><span>${lbl}</span><span class="gv-wbc">${esc(cnt)}</span></button>`).join('')}</div>`;

    const rowWithDetail = (code, subTxt, extraHtml, badgeOverride, focusSess) => {
      const info = skillPrepInfo(code, sum, stu, sch), tm = info.tm, secCode = tm.sec || S.sec;
      const inp = S.plan.some((p) => p.code === code);
      const isDet = GV.srcExpandAll || GV.srcDetailCode === code;
      const badgeTxt = badgeOverride !== undefined ? badgeOverride : info.badge;
      return `<div class="gv-sitem">
        <div class="gv-srow">
          <div class="gv-srow-main">
            <div class="hs-row-t"><span class="hs-dot ${info.dot}"></span><span class="sec-tag ${secCls(secCode)}">${esc(secCode)}</span><span class="hs-code">${esc(code)}</span><b>${esc(tm.t)}</b><span class="hs-pill ${info.dot === 'mut' ? '' : info.dot}">${esc(badgeTxt)}</span></div>
            ${subTxt ? `<div class="hs-row-sub">${subTxt}</div>` : ''}
            ${extraHtml || ''}
          </div>
          <div class="gv-srow-acts">
            <button type="button" class="hs-qbtn" data-a="gv-src-detail" data-v="${esc(code)}" title="Xem tối đa chi tiết từng câu">${isDet ? '▴' : '▾'}</button>
            ${inp ? '<span class="hs-tag ok">Trong KH</span>' : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(code)}" data-s="${esc(secCode)}">+ Vào KH</button>`}
            <button type="button" class="hs-qbtn gv-prow-play" data-a="gv-teach-now" data-s="${esc(secCode)}" data-v="${esc(code)}" title="${S.sessionLive ? 'Dạy dạng này ngay trong buổi' : 'Xem thử dạng này (chưa bắt đầu buổi)'}">${S.sessionLive ? '▶' : '👁'}</button>
          </div>
        </div>
        ${isDet ? skillMaxDetailHtml(code, sum, stu, sch, focusSess || null) : ''}
      </div>`;
    };

    let tabBody = '';
    if (GV.srcTab === 'suggest') {
      const phHtml = phases.map((ph) => {
        const phMin = ph.items.reduce((a, x) => a + x.min, 0);
        const rows = ph.items.map((x) => {
          const info = skillPrepInfo(x.code, sum, stu, sch);
          const sub = [esc(x.why), info.lvText ? esc(info.lvText) : '', `<span class="gv-cue">→ ${esc(info.startCue)}</span>`].filter(Boolean).join(' · ');
          return rowWithDetail(x.code, sub, '', `${x.min}p · ${info.badge}`);
        }).join('');
        return `<div class="gv-phase"><div class="gv-phase-hd"><span>${esc(ph.title)}</span><small>${ph.items.length} dạng · ${phMin}p</small></div>${rows}</div>`;
      }).join('');
      tabBody = `<div class="gv-wb-hd">
        <span>Lý do nên đưa vào buổi (${total}p · giỏ bên phải là thứ tự &amp; tổng phút thực dạy)</span>
        <div class="hs-row-acts">
          <button type="button" class="hs-link" data-a="gv-src-expall">${GV.srcExpandAll ? 'Thu gọn chi tiết' : 'Mở hết chi tiết'}</button>
          <button type="button" class="btn pri sm" data-a="gv-apply-suggest">✓ Áp dụng gói này (${total}p)</button>
        </div>
      </div>${phHtml}`;
    } else if (GV.srcTab === 'prev') {
      if (!doneList.length) {
        tabBody = `<div class="gv-empty">Chưa có lịch sử buổi học trước của ${esc(stu.name)}. Xem mục <b>Đầu vào ${et.score != null ? `${et.score}/${et.total}` : 'Chưa đánh giá'}</b> ở tab <b>Tiến độ</b> hoặc <b>✨ Gợi ý buổi này</b>.</div>`;
      } else {
        const idx = Math.min(GV.briefIdx || 0, doneList.length - 1), ls = doneList[idx];
        const cwList = ls.classwork || [], hwList = ls.hwItems || [];
        const cwTot = cwList.reduce((a, c) => a + (c.qCount || (c.qs ? c.qs.length : 0)), 0);
        const cwOk = cwList.reduce((a, c) => a + (c.ok || 0), 0);
        const cwMins = cwList.reduce((a, c) => a + (c.mins || 0), 0);
        const hwDone = hwList.reduce((a, h) => a + (h.qs || []).filter((q) => q.st === 'ok' || q.st === 'bad').length, 0);
        const hwOk = hwList.reduce((a, h) => a + (h.qs || []).filter((q) => q.st === 'ok').length, 0);
        const hwTot = hwList.reduce((a, h) => a + ((h.qs && h.qs.length) || 0), 0);
        const sessBtns = doneList.length > 1 ? `<div class="hs-tabs">${doneList.slice(0, 4).map((d, i) => `<button type="button" class="hs-tab${i === idx ? ' on' : ''}" data-a="gv-brief-pick" data-v="${i}">${fmtISO(d.dateISO)} · ${(d.secs || []).join(', ')}</button>`).join('')}</div>` : '';
        const cwRows = cwList.map((cw) => {
          const totQ = cw.qCount || (cw.qs ? cw.qs.length : 0), pctC = totQ ? Math.round((cw.ok * 100) / totQ) : 0;
          const paceLbl = pctC >= 85 ? `✓ Lướt nhanh · ${cw.ok}/${totQ} · ${cw.mins}p` : pctC >= 60 ? `⚠ Vướng nhẹ · ${cw.ok}/${totQ} · ${cw.mins}p` : `🔴 Chậm/Yếu · ${cw.ok}/${totQ} · ${cw.mins}p`;
          const errNotes = [...new Set((cw.qs || []).filter((q) => !q.ok && q.note).map((q) => q.note))];
          const avgS = cw.qs && cw.qs.length ? Math.round(cw.qs.reduce((a, q) => a + (q.s || 0), 0) / cw.qs.length) : 0;
          const sub = errNotes.length ? `<span class="gv-err-note">⚠ ${esc(errNotes.join(' · '))}</span>` : `<span style="color:#15803d;font-weight:600">✓ Làm chắc · TB ${avgS ? fmtSec(avgS) + '/câu' : 'tốt'}</span>`;
          const qPills = miniQballsHtml((cw.qs || []).map((q) => ({ n: q.n, lv: q.lv, st: q.ok ? 'ok' : 'bad', s: q.s, note: q.note })), cw.code);
          const focusS = { label: `Trên lớp · ${fmtISO(ls.dateISO)} (${ls.time})`, ok: cw.ok, n: totQ, mins: cw.mins || 0, qs: (cw.qs || []).map((q) => ({ n: q.n, lv: q.lv, st: q.ok ? 'ok' : 'bad', s: q.s, note: q.note })) };
          return rowWithDetail(cw.code, sub, qPills, paceLbl, focusS);
        }).join('');
        tabBody = `<div class="gv-wb-hd">
          <span><b>${fmtISO(ls.dateISO)} (${esc(ls.time)})</b> · ${esc((ls.secs || []).join(', '))} — ${esc(ls.note || '')}</span>
          <div class="hs-row-acts">${sessBtns}<button type="button" class="hs-link" data-a="gv-src-expall">${GV.srcExpandAll ? 'Thu gọn chi tiết' : 'Mở hết chi tiết'}</button></div>
        </div>
        <div class="hs-row-sub">Trên lớp: <b>${cwOk}/${cwTot}</b> câu (${cwMins}p)${hwTot ? ` · BTVN giao kèm: <b>${hwDone}/${hwTot}</b> làm · <b>${hwOk}</b> đúng` : ''}</div>
        <div>${cwRows || '<div class="gv-empty">Chưa ghi nhận chi tiết từng skill trong buổi này.</div>'}</div>`;
      }
    } else if (GV.srcTab === 'hw') {
      tabBody = gvPrevHwCardHtml(stu, sch, true);
    } else if (GV.srcTab === 'weak') {
      const priAddable = priList.filter((x) => !S.plan.some((p) => p.code === x.code));
      const rows = priList.map((x) => {
        const info = skillPrepInfo(x.code, sum, stu, sch);
        const sub = [esc(x.why), info.lvText ? esc(info.lvText) : '', info.lastText ? esc(info.lastText) : ''].filter(Boolean).join(' · ');
        const extra = x.kind === 'flag' ? `<div><button type="button" class="hs-link mut" data-a="flag-check" data-v="${esc(x.code)}">✓ Đánh dấu đã ổn</button></div>` : '';
        return rowWithDetail(x.code, sub, extra, x.srcTag);
      }).join('');
      tabBody = `<div class="gv-wb-hd">
        <span>Tất cả kỹ năng cần ưu tiên ôn (${priList.length} dạng · xếp theo độ cấp bách)</span>
        <div class="hs-row-acts">
          <button type="button" class="hs-link" data-a="gv-src-expall">${GV.srcExpandAll ? 'Thu gọn chi tiết' : 'Mở hết chi tiết'}</button>
          ${priAddable.length ? `<button type="button" class="hs-qbtn" data-a="gv-add-priority">+ Đưa tất cả vào KH</button>` : ''}
        </div>
      </div>
      <div>${rows || `<div class="gv-empty">${esc(stu.name)} chưa có kỹ năng yếu nào.</div>`}</div>`;
    } else if (GV.srcTab === 'next') {
      const phBlocks = [];
      if (lastDone && Array.isArray(lastDone.secs)) {
        const remCodes = [];
        lastDone.secs.forEach((secC) => {
          const sm = secMeta(secC);
          if (!sm || !sm.types) return;
          sm.types.forEach((t) => {
            const info = skillPrepInfo(t.code, sum, stu, sch);
            if (!info.r || !info.r.learned || info.hwTodo > 0 || info.dot === 'bad' || info.dot === 'warn') remCodes.push(t.code);
          });
        });
        if (remCodes.length) {
          phBlocks.push(`<div class="gv-phase"><div class="gv-phase-hd"><span>Còn tiếp từ buổi trước (${esc(lastDone.secs.join(', '))})</span><small>${remCodes.length} dạng chưa trọn vẹn</small></div>${remCodes.map((c) => {
            const info = skillPrepInfo(c, sum, stu, sch);
            return rowWithDetail(c, esc(info.tm.tv || info.startCue), '');
          }).join('')}</div>`);
        }
      }
      if (todayCls && Array.isArray(todayCls.secs)) {
        todayCls.secs.forEach((secC) => {
          const sm = secMeta(secC);
          if (!sm || !sm.types) return;
          const allIn = sm.types.every((t) => S.plan.some((p) => p.code === t.code));
          const rows = sm.types.map((t) => {
            const info = skillPrepInfo(t.code, sum, stu, sch);
            const sub = [info.etTopic ? `Đầu vào ${info.etTopic.pct}% (${info.etTopic.note})` : '', esc(t.tv || ''), `<span class="gv-cue">→ ${esc(info.startCue)}</span>`].filter(Boolean).join(' · ');
            return rowWithDetail(t.code, sub, '');
          }).join('');
          phBlocks.push(`<div class="gv-phase"><div class="gv-phase-hd"><span>Theo lịch hôm nay · ${esc(secC)} ${esc(sm.title || '')}</span><button type="button" class="hs-qbtn" data-a="un-add-sec" data-v="${esc(secC)}">${allIn ? 'Bỏ cả ' + esc(secC) : '+ Cả ' + esc(secC)}</button></div>${rows}</div>`);
        });
      }
      if (nextCls && Array.isArray(nextCls.secs)) {
        nextCls.secs.forEach((secC) => {
          const sm = secMeta(secC);
          if (!sm || !sm.types) return;
          const rows = sm.types.map((t) => rowWithDetail(t.code, esc(t.tv || ''), '')).join('');
          phBlocks.push(`<div class="gv-phase"><div class="gv-phase-hd"><span>Chuẩn bị buổi kế tiếp (${fmtISO(nextCls.dateISO)}) · ${esc(secC)} ${esc(sm.title || '')}</span><small>${sm.types.length} dạng</small></div>${rows}</div>`);
        });
      }
      tabBody = `<div class="gv-wb-hd"><span>Mạch bài nối tiếp buổi trước &amp; lịch hôm nay</span><button type="button" class="hs-link" data-a="gv-src-expall">${GV.srcExpandAll ? 'Thu gọn chi tiết' : 'Mở hết chi tiết'}</button></div>${phBlocks.join('') || '<div class="gv-empty">Chưa có lịch tiếp nối.</div>'}`;
    } else {
      const liveSecs = SECS.filter((s) => s.types && s.types.length);
      if (!liveSecs.some((s) => s.sec === GV.pickSec) && liveSecs[0]) GV.pickSec = liveSecs[0].sec;
      const pickCh = String(GV.pickSec || '14.2').split('.')[0];
      const pf = GV.pickFilter || 'all';
      const chPickTabs = LIVE_CHS().map((c) => `<button type="button" class="hs-tab${pickCh === String(c.num) ? ' on' : ''}" data-a="gv-pick-ch" data-v="${esc(c.num)}">Ch.${esc(c.num)}</button>`).join('');
      const secTabs = liveSecs.filter((s) => String(s.chNum) === pickCh).map((s) => `<button type="button" class="hs-tab${GV.pickSec === s.sec ? ' on' : ''}" data-a="gv-pick-sec" data-v="${esc(s.sec)}">${esc(s.sec)}</button>`).join('');
      const allInSec = ((secMeta(GV.pickSec) || {}).types || []).every((t) => S.plan.some((p) => p.code === t.code));
      const pfChips = [['all', 'Theo mục'], ['weak', '🔴 Cần ôn'], ['hw', '📝 BTVN tồn'], ['new', '✨ Chưa học'], ['ok', '✓ Đã vững']]
        .map(([k, lbl]) => `<button type="button" class="gv-pfbtn${pf === k ? ' on' : ''}" data-a="gv-pick-filter" data-v="${k}">${lbl}</button>`).join('');
      const pickRows = liveSecs.map((s) => s.types.map((t) => {
        const inp = S.plan.some((p) => p.code === t.code), info = skillPrepInfo(t.code, sum, stu, sch);
        const sq = esc(noAcc(`${s.sec} ${t.code} ${t.t} ${t.tv || ''} ${info.notes.join(' ')}`));
        const okFilter = pf === 'all' || info.filterTags.includes(pf);
        const okSection = pf !== 'all' || !!SKQ || s.sec === GV.pickSec;
        const hide = (okFilter && okSection) ? '' : ' style="display:none"';
        const subParts = [info.lvText, info.lastText, info.notes[0] ? `⚠ ${info.notes[0]}` : ''].filter(Boolean);
        const isDet = GV.srcExpandAll || GV.srcDetailCode === t.code;
        return `<div class="gv-pick-row" style="flex-direction:column;align-items:stretch" data-sec="${esc(s.sec)}" data-q="${sq}" data-fmatch="${esc(info.filterTags.join(' '))}"${hide}>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="min-width:0;flex:1">
              <div class="hs-row-t"><span class="hs-dot ${info.dot}"></span><span class="sec-tag ${secCls(s.sec)}">${esc(s.sec)}</span><span class="hs-code">${esc(t.code)}</span><b>${esc(t.t)}</b><span class="hs-pill ${info.dot === 'mut' ? '' : info.dot}">${esc(info.badge)}</span></div>
              <div class="hs-row-sub">${subParts.length ? esc(subParts.join(' · ')) : esc(t.tv || '')}</div>
            </div>
            <div class="hs-row-acts">
              <button type="button" class="hs-qbtn" data-a="gv-src-detail" data-v="${esc(t.code)}" title="Xem chi tiết">${isDet ? '▴' : '▾'}</button>
              ${inp ? `<button type="button" class="hs-qbtn" data-a="gv-plan-rm-code" data-v="${esc(t.code)}">✓ Đã thêm</button>` : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(t.code)}" data-s="${esc(s.sec)}">+ Thêm</button>`}
            </div>
          </div>
          ${isDet ? skillMaxDetailHtml(t.code, sum, stu, sch) : ''}
        </div>`;
      }).join('')).join('');
      tabBody = `<div class="gv-pick-tools">
        <input id="skq" class="hs-sk-search" value="${esc(SKQ)}" placeholder="Tìm nhanh skill (vd. quadratic, 14.3, chia âm)…" autocomplete="off">
        <div class="hs-tabs">${chPickTabs}</div>
        ${pf === 'all' ? `<div class="hs-tabs">${secTabs}</div><button type="button" class="hs-qbtn" data-a="un-add-sec" data-v="${esc(GV.pickSec)}">${allInSec ? 'Bỏ cả ' + esc(GV.pickSec) : '+ Cả ' + esc(GV.pickSec)}</button>` : ''}
      </div>
      <div class="gv-pick-filters">${pfChips}</div>
      <div class="gv-pick-list" style="max-height:430px">${pickRows}</div>`;
    }

    const leftWorkbench = `<section class="gv-wb-src">${srcTabBar}${tabBody}</section>`;

    const gvPlanQPickerHtml = (it) => {
      const sec = it.sec || (TYPE[it.code] || {}).sec || S.sec;
      const P0 = window.M3P && window.M3P[sec];
      if (!P0) {
        ensurePack(sec, render);
        return `<div class="gv-qpick-box"><div class="gv-qpick-hd"><b>📌 Đang tải ngân hàng câu hỏi mục ${esc(sec)}…</b><button type="button" class="hs-qbtn" data-a="gv-qpick-open" data-v="${esc(it.code)}">Đóng ×</button></div></div>`;
      }
      const T0 = (P0.types || []).find((t) => t.code === it.code) || (P0.types || [])[0];
      const allT = T0 ? allQs(T0) : [];
      const lvF = GV.planPickLv || 'all', srcF = GV.planPickSrc || 'all';
      const filtered = allT.filter((q) => (lvF === 'all' || lvOf(q) === lvF) && (srcF === 'all' || (q.src || 'gen') === srcF));
      const qids = Array.isArray(it.qids) ? it.qids : [];
      const srcBadge = (q) => q.src === 'book' ? (q.ref || 'Sách') : q.src === 'pp' ? (q.ref || 'Past paper') : 'Tự sinh';
      const lvBtns = ['all', 'Easy', 'Medium', 'Hard'].map((l) => `<button type="button" class="hs-qbtn${lvF === l ? ' on' : ''}" data-a="gv-qpick-lv" data-v="${l}">${l === 'all' ? 'Tất cả' : l}</button>`).join('');
      const srcBtns = [['all', 'Mọi nguồn'], ['book', 'Sách'], ['pp', 'Past paper'], ['gen', 'Tự sinh']].map(([k, lb]) => `<button type="button" class="hs-qbtn${srcF === k ? ' on' : ''}" data-a="gv-qpick-src" data-v="${k}">${lb}</button>`).join('');
      const cards = filtered.slice(0, 60).map((q, qi) => {
        const ord = qids.indexOf(q.id) + 1;
        const snippet = strip((q.p || '') + (q.eq && q.eq[0] ? ' · ' + q.eq[0] : '')).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&le;/g, '≤').replace(/&ge;/g, '≥').replace(/&amp;/g, '&').slice(0, 140);
        return `<button type="button" class="gv-qpick-card${ord > 0 ? ' on' : ''}" data-a="gv-qpick-toggle" data-c="${esc(it.code)}" data-v="${esc(q.id)}" title="${esc(snippet)}">
          <div class="gv-qpick-top">
            <span class="gv-qpick-num">${ord > 0 ? `<span class="gv-qpick-ord">#${ord}</span>` : ''}Câu ${qi + 1} · ${esc(lvOf(q) || 'Easy')}</span>
            <span>${esc(srcBadge(q))}</span>
          </div>
          <div class="gv-qpick-p">${esc(snippet || q.id)}</div>
        </button>`;
      }).join('');
      return `<div class="gv-qpick-box" data-qpick-code="${esc(it.code)}">
        <div class="gv-qpick-hd">
          <b>📌 Chọn câu chuẩn bị dạy · ${esc(it.code)} (${qids.length} câu đã chọn)</b>
          <div class="gv-qpick-filters">
            <button type="button" class="hs-qbtn" data-a="gv-qpick-quick3" data-v="${esc(it.code)}">⚡ Chọn nhanh 3 câu</button>
            ${qids.length ? `<button type="button" class="hs-qbtn" data-a="gv-qpick-clear" data-v="${esc(it.code)}">Bỏ chọn hết</button>` : ''}
            <button type="button" class="hs-qbtn" data-a="gv-qpick-open" data-v="${esc(it.code)}">Thu gọn ▴</button>
          </div>
        </div>
        <div class="gv-qpick-filters">${lvBtns}<span style="color:#cbd5e1">|</span>${srcBtns}</div>
        <div class="gv-qpick-grid">${cards || '<div class="empty">Không có câu phù hợp bộ lọc.</div>'}</div>
      </div>`;
    };
    const planRows = S.plan.map((it, i) => {
      const info = skillPrepInfo(it.code, sum, stu, sch), tm = info.tm, isExp = GV.planDetailCode === it.code, isPick = GV.planPickCode === it.code;
      const qids = Array.isArray(it.qids) ? it.qids : [];
      const subTxt = [info.lvText, info.notes[0] ? `<span class="gv-err-note">⚠ ${esc(info.notes[0])}</span>` : `<span class="gv-cue">→ ${esc(info.startCue)}</span>`].filter(Boolean).join(' · ');
      return `<div class="gv-pitem">
        <div class="gv-prow" draggable="true" data-drag="row" data-i="${i}" data-drop="row">
          <span class="grip" title="Kéo để đổi thứ tự">⋮⋮</span>
          <span class="gv-pnum">${i + 1}</span>
          <div style="min-width:0">
            <div class="hs-row-t"><span class="sec-tag ${secCls(it.sec)}">${esc(it.sec)}</span><span class="hs-code">${esc(it.code)}</span><b>${esc(tm.t)}</b><span class="gv-role ${info.role.cls}">${info.role.label}</span><span class="hs-pill ${info.dot === 'mut' ? '' : info.dot}">${esc(info.badge)}</span></div>
            <div class="hs-row-sub">${subTxt || esc(tm.tv || '')}</div>
          </div>
          <span style="display:inline-flex;align-items:center;gap:2px;font-size:12px;color:#475569"><input type="number" class="gv-min" min="1" max="90" value="${it.min}" data-pm="${i}">p</span>
          <button type="button" class="gv-qpick-btn${(isPick || qids.length) ? ' on' : ''}" data-a="gv-qpick-open" data-v="${esc(it.code)}" title="Chọn câu giáo viên chuẩn bị cho học sinh xem trước &amp; dạy trong buổi">${qids.length ? `📌 ${qids.length} câu` : '+ Chọn câu'}</button>
          <button type="button" class="hs-qbtn" data-a="gv-plan-detail" data-v="${esc(it.code)}" title="Xem chi tiết từng câu">${isExp ? '▴' : '▾'}</button>
          <button type="button" class="hs-qbtn gv-prow-play" data-a="gv-teach-now" data-s="${esc(it.sec)}" data-v="${esc(it.code)}" title="${S.sessionLive ? 'Dạy dạng này ngay trong buổi' : 'Xem thử dạng này (chưa bắt đầu buổi)'}">${S.sessionLive ? '▶' : '👁'}</button>
          <button type="button" class="hs-link mut" data-a="pl-x" data-v="${i}" title="Bỏ khỏi kế hoạch">×</button>
        </div>
        ${isPick ? gvPlanQPickerHtml(it) : ''}
        ${isExp ? skillMaxDetailHtml(it.code, sum, stu, sch) : ''}
      </div>`;
    }).join('');

    const activeSlot = (GV.prepSlotId && upList.find((x) => x.id === GV.prepSlotId)) || todayCls || upList[0] || null;
    const slotSelHtml = upList.length ? `<select id="gvPrepSlotSel" class="gv-slot-sel" aria-label="Gắn giáo án vào buổi dạy">${upList.map((sl) => `<option value="${esc(sl.id)}"${activeSlot && activeSlot.id === sl.id ? ' selected' : ''}>${sl.dateISO === todayISO ? 'Hôm nay' : fmtISO(sl.dateISO)} · ${esc(sl.time)}</option>`).join('')}</select>` : '';
    const planCard = `<section class="hs-card">
      <div class="hs-card-h">
        <h2>Kế hoạch buổi <small>${S.plan.length} dạng · ${tot} / ${total}p${over ? ' · vượt giờ' : ''}</small></h2>
        <div class="hs-row-acts">
          ${slotSelHtml}
          <button type="button" class="hs-qbtn" data-a="pp-autofill">Gợi ý nhanh ${total}p</button>
          <button type="button" class="hs-qbtn" data-a="pal" title="Tìm nhanh skill (Ctrl K)">🔍 Tìm</button>
          ${S.plan.length ? '<button type="button" class="hs-link mut" data-a="gv-plan-clear">Xóa hết</button>' : ''}
        </div>
      </div>
      <div class="gv-bar${over ? ' over' : ''}"><i style="width:${pct}%"></i></div>
      <div class="gv-plist" data-drop="list">
        ${planRows || '<div class="gv-empty">Giỏ giáo án đang trống — chọn từ các tab bên trái hoặc bấm <b>Gợi ý nhanh</b> để điền tự động.</div>'}
      </div>
      <div class="gv-plan-hw-row">
        <span>📚 <b>BTVN dự kiến buổi này:</b> ${S.hw.length} câu</span>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="gv-plan-hw-quick">+ Chọn nhanh BTVN từ KH</button>
          <button type="button" class="hs-link" data-a="panel" data-v="hw">Mở ngăn BTVN ›</button>
        </div>
      </div>
    </section>`;

    const noteCard = `<section class="hs-card">
      <div class="hs-card-h"><h2>Ghi chú riêng</h2><small>${esc(stu.target || '')}</small></div>
      <textarea id="gvStuNote" class="gv-note-inp" style="min-height:52px" placeholder="Ghi nhanh đặc điểm học sinh, dặn dò buổi sau…">${esc(stu.teacherNote || '')}</textarea>
    </section>`;

    return `${hero}<div class="gv-wb">${leftWorkbench}<div class="gv-wb-plan">${planCard}${noteCard}</div></div>`;
  }
  function gvSkillDetailHtml(r, stu) {
    const wrongN = Math.max(0, r.n - r.ok);
    const todoN = r.sessions.reduce((acc, s) => acc + s.qs.filter((q) => q.st === 'todo').length, 0);
    const avgSec = r.n > 0 && r.totalSec > 0 ? Math.round(r.totalSec / r.n) : 0;
    const barClr = r.pct === null ? '#94a3b8' : r.pct >= 70 ? '#16a34a' : '#d97706';
    const lvParts = ['Easy', 'Medium', 'Hard']
      .map((lv) => r.byLv[lv] && r.byLv[lv].n ? `${lv[0]} ${r.byLv[lv].ok}/${r.byLv[lv].n}` : '')
      .filter(Boolean);
    const inp = S.plan.some((p) => p.code === r.code);
    const flg = isFlagged(r.code);
    const rowsHtml = r.sessions.map((s) => {
      const balls = s.qs.map((q) => {
        const stLbl = q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm';
        return `<div class="hs-pilw">
          <button type="button" class="hs-qball ${q.st}">${q.n}</button>
          <div class="hs-pill-pop" role="tooltip">
            <div class="hs-pop-hd"><span>${esc(r.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${stLbl}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>
            ${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}
          </div>
        </div>`;
      }).join('');
      return `<div class="hs-qrow">
        <div class="hs-qrow-info"><span>${esc(s.label)}</span><span class="hs-qrow-meta">${s.ok}/${s.n} đúng${s.mins ? ' · ' + s.mins + 'p' : ''}</span></div>
        <div class="hs-qballs">${balls}</div>
      </div>`;
    }).join('');
    const notesHtml = (r.flagNote || r.notes.length) ? `<div class="hs-skd-notes">
      ${r.flagNote ? `<div><b>Ghi chú GV:</b> ${esc(r.flagNote)}</div>` : ''}
      ${r.notes.slice(0, 4).map((n) => `<div>• Lỗi ${esc(stu.name)} hay gặp: ${esc(n)}</div>`).join('')}
    </div>` : '';
    return `<div class="hs-sk-detail" data-code="${esc(r.code)}">
      <div class="hs-skd-hd">
        <div class="hs-row-t">
          <span class="hs-code">${esc(r.code)}</span><b>${esc(r.t)}</b>
          ${r.tv ? `<span class="hs-row-sub">· ${esc(r.tv)}</span>` : ''}
          ${flg ? '<span class="hs-tag bad">Đang nhắc ôn</span>' : r.weak ? '<span class="hs-tag warn">Cần ôn</span>' : '<span class="hs-tag ok">Ổn định</span>'}
        </div>
        <div class="hs-row-acts">
          ${inp ? `<button type="button" class="hs-qbtn" data-a="gv-plan-rm-code" data-v="${esc(r.code)}">✓ Trong KH</button>` : `<button type="button" class="hs-qbtn" data-a="pp-add" data-v="${esc(r.code)}" data-s="${esc(r.sec)}">+ Vào KH</button>`}
          <button type="button" class="hs-qbtn" data-a="gv-flag-toggle" data-s="${esc(r.sec)}" data-v="${esc(r.code)}">${flg ? 'Bỏ nhắc ôn' : 'Đánh dấu ôn'}</button>
          <button type="button" class="btn pri sm" data-a="gv-teach-now" data-s="${esc(r.sec)}" data-v="${esc(r.code)}">Dạy ngay ›</button>
          <button type="button" class="hs-qbtn" data-a="gv-sk-open" data-v="${esc(r.code)}">Đóng ×</button>
        </div>
      </div>
      <div class="hs-skd-kpis">
        <div class="hs-skd-kpi"><small>Đã làm</small><b>${r.n} câu</b><div class="hs-skd-sub">${r.ok} đúng · ${wrongN} sai${todoN ? ` · ${todoN} chưa làm` : ''}</div></div>
        <div class="hs-skd-kpi"><small>Độ chính xác</small><b>${r.pct !== null ? r.pct + '%' : '—'}</b><div class="hs-skd-bar"><i style="width:${r.pct || 0}%;background:${barClr}"></i></div></div>
        <div class="hs-skd-kpi"><small>Thời gian</small><b>${r.totalSec ? fmtSec(r.totalSec) : (r.mins ? r.mins + 'p' : '—')}</b><div class="hs-skd-sub">TB ${avgSec ? fmtSec(avgSec) + '/câu' : '—'}</div></div>
        <div class="hs-skd-kpi"><small>Theo độ khó</small><b>${lvParts.length ? esc(lvParts.join(' · ')) : '—'}</b><div class="hs-skd-sub">${lvParts.length ? 'Easy / Medium / Hard' : 'Chưa có lượt làm'}</div></div>
      </div>
      <div>
        <div class="hs-skd-sec-lbl">Chi tiết từng lần làm của ${esc(stu.name)} · rê viên tròn xem lỗi sai</div>
        ${r.sessions.length ? `<div class="hs-qlist">${rowsHtml}</div>` : '<div class="hint" style="margin-top:4px">Chưa có lượt làm bài được ghi nhận.</div>'}
      </div>
      ${notesHtml}
    </div>`;
  }
  function gvProgressTabHtml(snap, sum, stu) {
    const totQ = sum.all.reduce((a, r) => a + r.n, 0), totOk = sum.all.reduce((a, r) => a + r.ok, 0);
    const acc = totQ ? Math.round((totOk * 100) / totQ) : 0;
    const pct = sum.total ? Math.round((sum.learned.length * 100) / sum.total) : 0;
    const et = entranceTestFor(stu);
    const etRows = (et.topics || []).map((tp) => `<div class="hs-et-row"><div class="hs-et-row-top"><b>${esc(tp.label)}</b><span>${tp.ok}/${tp.total} (${tp.pct}%)</span></div><div class="hs-et-bar"><i class="${tp.lv}" style="width:${tp.pct}%"></i></div><div class="hs-row-sub">${esc(tp.note)}</div></div>`).join('');
    const etFormHtml = GV.etEditOpen ? `<div class="gv-et-form">
      <label class="gv-addstu-field" style="flex:0 0 90px">Điểm đạt<input type="number" id="gvEtScore" min="0" value="${et.score != null ? et.score : 20}"></label>
      <label class="gv-addstu-field" style="flex:0 0 90px">Tổng điểm<input type="number" id="gvEtTotal" min="1" value="${et.total || 30}"></label>
      <label class="gv-addstu-field" style="flex:0 0 130px">Ngày kiểm tra<input type="text" id="gvEtDate" value="${esc(et.date || fmtISO(isoLocal(new Date())))}"></label>
      <label class="gv-addstu-field" style="flex:1 1 240px">Nhận xét tổng quát<input type="text" id="gvEtSummary" value="${esc(et.score != null ? (et.summary || '') : '')}" placeholder="Đánh giá mức nền tảng của học sinh…"></label>
      <div class="hs-row-acts">
        <button type="button" class="btn pri sm" data-a="gv-et-save">Lưu điểm</button>
        <button type="button" class="hs-qbtn" data-a="gv-et-edit-toggle">Hủy</button>
      </div>
    </div>` : '';
    const etHtml = `<section class="hs-et-card">
      <div class="hs-et-bar-hd">
        <div class="hs-et-meta">
          ${et.date ? `<span class="hs-tag">${esc(et.date)}</span>` : '<span class="hs-tag warn">Chưa thi</span>'}
          <b>Entrance Test: ${et.score != null ? `${et.score}/${et.total} (${et.pct}%)` : 'Chưa đánh giá'}</b>
          <span>· ${esc(et.band)}</span>
        </div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="gv-et-edit-toggle">${GV.etEditOpen ? 'Đóng nhập điểm' : '✎ Nhập / sửa điểm'}</button>
          ${et.topics && et.topics.length ? `<button type="button" class="hs-qbtn" data-a="gv-et-toggle">${GV.etOpen ? 'Thu gọn ▴' : 'Xem phân tích ▾'}</button>` : ''}
        </div>
      </div>
      ${etFormHtml}
      ${GV.etOpen && et.topics && et.topics.length ? `<div class="hs-et-body"><div class="hs-row-sub">${esc(et.summary)}</div><div class="hs-et-list">${etRows}</div></div>` : ''}
    </section>`;

    const chCardsData = SYLLABUS24.map((ch) => ({ ch, meta: chapterSummaryFor(ch, stu, sum) }));
    const chStarted = chCardsData.filter((x) => x.meta.status !== 'todo').length;
    const chDone = chCardsData.filter((x) => x.meta.status === 'done').length;
    const totRevAll = chCardsData.reduce((a, x) => a + (x.meta.reviewCount || 0), 0);
    const chActCnt = chCardsData.filter((x) => x.meta.status === 'active' || x.meta.status === 'review').length;
    const chTodoCnt = chCardsData.filter((x) => x.meta.status === 'todo').length;

    const q = noAcc(GV.skSearch || '').trim();
    const cf = GV.chFilter || 'all';
    const matchChF = (m) => cf === 'all' || (cf === 'active' && (m.status === 'active' || m.status === 'review')) || (cf === 'done' && m.status === 'done') || (cf === 'todo' && m.status === 'todo');
    const matchChQ = (ch) => {
      if (!q) return true;
      const baseStr = noAcc(`ch ${ch.num} ${ch.strand} ${ch.vi} ${(ch.secs || []).map((s) => `${s.sec} ${s.vi}`).join(' ')}`);
      if (baseStr.includes(q)) return true;
      if (LIVE_CH_NUMS().has(String(ch.num))) return (sum.all || []).some((r) => String(r.sec).startsWith(ch.num + '.') && noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`).includes(q));
      return false;
    };

    if (!SYLLABUS24.some((c) => c.num === String(GV.chSel || '14'))) GV.chSel = '14';
    const selEntry = chCardsData.find((x) => x.ch.num === String(GV.chSel)) || chCardsData.find((x) => x.ch.num === '14') || chCardsData[0];

    const chGridHtml = GV.chMapOpen ? `<div class="gv-chmap-grid">${chCardsData.filter((x) => matchChF(x.meta) && matchChQ(x.ch)).map(({ ch, meta }) => {
      const isSel = selEntry && selEntry.ch.num === ch.num;
      const segsHtml = meta.segs.map((st) => `<span class="s-${st}"></span>`).join('');
      const stCls = meta.status === 'todo' ? ' is-todo' : '';
      return `<button type="button" class="gv-chcard${stCls}${isSel ? ' sel' : ''}" data-a="gv-ch-select" data-v="${esc(ch.num)}" title="Ch.${esc(ch.num)} · ${esc(ch.vi)}">
        <div class="gv-ch-top"><span class="gv-ch-num">Ch.${esc(ch.num)}${meta.live ? '<span class="gv-ch-live">LIVE</span>' : ''}</span><span class="gv-ch-cnt">${esc(meta.countText)}</span></div>
        <div class="gv-ch-tit">${esc(ch.vi)}</div>
        <div class="gv-ch-segs">${segsHtml}</div>
      </button>`;
    }).join('') || '<div class="gv-empty" style="grid-column:1/-1">Không có chương phù hợp bộ lọc.</div>'}</div>` : '';

    const chMapHtml = `<section class="gv-chmap-card">
      <div class="hs-card-h" style="gap:8px">
        <div><h2>Lộ trình IGCSE 0580 (${SYLLABUS24.length || 24} chương) — ${esc(stu.name)}</h2><small>${chStarted}/${SYLLABUS24.length || 24} chương đã mở · ${chDone} xong hoàn toàn</small></div>
        <div class="hs-row-acts" style="flex:1 1 280px;justify-content:flex-end">
          <input type="text" id="gvSkSearch" class="hs-sk-search" style="max-width:290px" value="${esc(GV.skSearch || '')}" placeholder="Tìm chương, mục hoặc skill (vd. 15.3, quadratic)…">
          <button type="button" class="hs-qbtn" data-a="gv-chmap-toggle">${GV.chMapOpen ? 'Thu gọn bản đồ ▴' : `Mở đủ ${SYLLABUS24.length || 24} chương ▾`}</button>
        </div>
      </div>
      <div class="hs-tabs">
        <button type="button" class="hs-tab${cf === 'all' ? ' on' : ''}" data-a="gv-ch-filter" data-v="all">Tất cả (${SYLLABUS24.length || 24})</button>
        <button type="button" class="hs-tab${cf === 'active' ? ' on' : ''}" data-a="gv-ch-filter" data-v="active">Đang học / Cần ôn (${chActCnt})</button>
        <button type="button" class="hs-tab${cf === 'done' ? ' on' : ''}" data-a="gv-ch-filter" data-v="done">Đã xong (${chDone})</button>
        <button type="button" class="hs-tab${cf === 'todo' ? ' on' : ''}" data-a="gv-ch-filter" data-v="todo">Chưa học (${chTodoCnt})</button>
      </div>
      ${chGridHtml}
    </section>`;

    let focusHtml = '';
    if (selEntry && LIVE_CH_NUMS().has(selEntry.ch.num)) {
      const chPrefix = selEntry.ch.num + '.';
      const chBySec = sum.bySec.filter((g) => String(g.sec).startsWith(chPrefix));
      const chAll = chBySec.flatMap((g) => g.items || []);
      const chLearned = chAll.filter((r) => r.learned);
      const chUnlearned = chAll.filter((r) => !r.learned);
      const chReview = chAll.filter((r) => r.needReview);
      const chPct = chAll.length ? Math.round((chLearned.length * 100) / chAll.length) : 0;
      const f = GV.skFilter || 'all';
      const matchF = (r) => f === 'all' || (f === 'learned' && r.learned) || (f === 'weak' && r.needReview) || (f === 'locked' && !r.learned);
      const matchQ = (r) => !q || noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`).includes(q);
      const compactMode = GV.skMode !== 'cards';

      const bodyHtml = chBySec.map((g) => {
        const visItems = g.items.filter((r) => matchF(r) && matchQ(r));
        if (!visItems.length) return '';
        const selItem = GV.skSel ? visItems.find((r) => r.learned && r.code === GV.skSel) : null;
        if (compactMode) {
          const learnedItems = visItems.filter((r) => r.learned);
          const lockedItems = visItems.filter((r) => !r.learned);
          const showLockedAll = f === 'locked' || !!q || !!(GV.secMore && GV.secMore[g.sec]);
          const chips = learnedItems.map((r) => {
            const dotCls = r.flagged ? 'bad' : r.weak ? 'warn' : 'ok';
            const statTxt = r.pct !== null ? `${r.pct}%` : 'Đã mở';
            const flagTxt = r.flagged ? ' · Nhắc ôn' : r.weak ? ' · Cần ôn' : '';
            const inp = S.plan.some((p) => p.code === r.code);
            const isSel = GV.skSel === r.code;
            const sq = esc(noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`));
            return `<div class="gv-skchip unlocked${isSel ? ' sel' : ''}" data-a="gv-sk-open" data-v="${esc(r.code)}" data-q="${sq}" title="${esc(r.t)}${r.tv ? ' — ' + esc(r.tv) : ''}">
              <span class="hs-dot ${dotCls}"></span>
              <span class="hs-code">${esc(r.code)}</span>
              <span>${esc(r.t)}</span>
              <span class="gv-skchip-stat">${statTxt}${flagTxt}</span>
              ${inp ? `<button type="button" class="gv-skchip-act in" data-a="gv-plan-rm-code" data-v="${esc(r.code)}">✓ KH</button>` : `<button type="button" class="gv-skchip-act" data-a="pp-add" data-v="${esc(r.code)}" data-s="${esc(r.sec)}">+ KH</button>`}
            </div>`;
          }).join('');
          const lockedChips = showLockedAll ? lockedItems.map((r) => {
            const inp = S.plan.some((p) => p.code === r.code);
            const sq = esc(noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`));
            return `<div class="gv-skchip locked" data-q="${sq}" title="${esc(r.t)}${r.tv ? ' — ' + esc(r.tv) : ''}">
              <span class="hs-code">${esc(r.code)}</span>
              <span>${esc(r.t)}</span>
              ${inp ? `<button type="button" class="gv-skchip-act in" data-a="gv-plan-rm-code" data-v="${esc(r.code)}">✓ KH</button>` : `<button type="button" class="gv-skchip-act" data-a="pp-add" data-v="${esc(r.code)}" data-s="${esc(r.sec)}">+ KH</button>`}
            </div>`;
          }).join('') : '';
          const moreBtn = lockedItems.length && f !== 'locked' && !q
            ? `<button type="button" class="gv-skmore-btn" data-a="gv-sec-more" data-v="${esc(g.sec)}">${showLockedAll ? 'Thu gọn chưa dạy ▴' : `+ ${lockedItems.length} dạng chưa dạy ▾`}</button>`
            : '';
          return `<div class="gv-skrow" data-sec="${esc(g.sec)}">
            <div class="gv-skrow-hd"><div><span class="hs-code">${esc(g.sec)}</span> <b>${esc(g.title)}</b>${g.tv ? ` <small>· ${esc(g.tv)}</small>` : ''}</div><small>${g.learnedCount}/${g.totalCount} đã dạy</small></div>
            <div class="gv-skchips">${chips}${lockedChips}${moreBtn}</div>
            ${selItem ? gvSkillDetailHtml(selItem, stu) : ''}
          </div>`;
        }
        const tiles = visItems.map((r) => {
          const sq = esc(noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`));
          const inp = S.plan.some((p) => p.code === r.code);
          if (r.learned) {
            const dotCls = r.flagged ? 'bad' : r.weak ? 'warn' : 'ok';
            const statTxt = r.pct !== null ? `${r.ok}/${r.n} (${r.pct}%)` : 'Đã mở';
            const flagTxt = r.flagged ? ' · Nhắc ôn' : r.weak ? ' · Cần ôn' : '';
            const isSel = GV.skSel === r.code;
            return `<div class="hs-sk-tile unlocked${isSel ? ' sel' : ''}" data-a="gv-sk-open" data-v="${esc(r.code)}" data-q="${sq}">
              <div class="hs-row-t" style="justify-content:space-between"><span class="hs-code">${esc(r.code)}</span><span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:#475569"><span class="hs-dot ${dotCls}"></span>${statTxt}${flagTxt}</span></div>
              <div style="font:600 13px var(--ui);color:#0f172a">${esc(r.t)}</div>
              ${r.tv ? `<div class="hs-row-sub">${esc(r.tv)}${r.mins ? ` · ${r.mins}p` : ''}</div>` : ''}
              <div class="hs-row-acts" style="margin-top:auto">
                ${inp ? `<button type="button" class="hs-link mut" data-a="gv-plan-rm-code" data-v="${esc(r.code)}">✓ Trong KH</button>` : `<button type="button" class="hs-link" data-a="pp-add" data-v="${esc(r.code)}" data-s="${esc(r.sec)}">+ Vào KH</button>`}
                <button type="button" class="hs-link mut" data-a="gv-teach-now" data-s="${esc(r.sec)}" data-v="${esc(r.code)}">Dạy</button>
                <span class="hs-link mut" style="margin-left:auto;font-size:11.5px">${isSel ? 'Thu gọn ▴' : 'Chi tiết ▾'}</span>
              </div>
            </div>`;
          }
          return `<div class="hs-sk-tile locked" style="opacity:.62;cursor:default" data-q="${sq}">
            <div class="hs-row-t" style="justify-content:space-between"><span class="hs-code">${esc(r.code)}</span><span style="font-size:11px;color:#94a3b8">Chưa dạy</span></div>
            <div style="font:600 13px var(--ui)">${esc(r.t)}</div>
            ${r.tv ? `<div class="hs-row-sub">${esc(r.tv)}</div>` : ''}
            <div class="hs-row-acts" style="margin-top:auto">
              ${inp ? `<button type="button" class="hs-link mut" data-a="gv-plan-rm-code" data-v="${esc(r.code)}">✓ Trong KH</button>` : `<button type="button" class="hs-link" data-a="pp-add" data-v="${esc(r.code)}" data-s="${esc(r.sec)}">+ Vào KH</button>`}
            </div>
          </div>`;
        }).join('');
        return `<section class="hs-sk-sec" data-sec="${esc(g.sec)}">
          <div class="hs-card-h"><h2><span class="hs-code">${esc(g.sec)}</span> ${esc(g.title)}${g.tv ? ` <small>· ${esc(g.tv)}</small>` : ''}</h2><small>${g.learnedCount}/${g.totalCount} đã học</small></div>
          <div class="hs-sk-grid">${tiles}</div>
          ${selItem ? gvSkillDetailHtml(selItem, stu) : ''}
        </section>`;
      }).join('');

      focusHtml = `<section class="gv-ch-focus">
        <div class="hs-card-h">
          <div><h2>Ch.${esc(selEntry.ch.num)} · ${esc(selEntry.ch.vi)}</h2><small>${chLearned.length}/${chAll.length} skill (${chPct}%) · Bấm chip đã dạy để xem từng câu sai &amp; luyện tương tự</small></div>
          <div class="hs-tabs" aria-label="Chế độ hiển thị skill">
            <button type="button" class="hs-tab${compactMode ? ' on' : ''}" data-a="gv-sk-mode" data-v="compact">Gọn</button>
            <button type="button" class="hs-tab${!compactMode ? ' on' : ''}" data-a="gv-sk-mode" data-v="cards">Chi tiết thẻ</button>
          </div>
        </div>
        <div class="hs-sk-bar"><i style="width:${chPct}%"></i></div>
        <div class="hs-sk-tools">
          <div class="hs-tabs">
            <button type="button" class="hs-tab${f === 'all' ? ' on' : ''}" data-a="gv-sk-filter" data-v="all">Tất cả (${chAll.length})</button>
            <button type="button" class="hs-tab${f === 'weak' ? ' on' : ''}" data-a="gv-sk-filter" data-v="weak">Cần ôn (${chReview.length})</button>
            <button type="button" class="hs-tab${f === 'learned' ? ' on' : ''}" data-a="gv-sk-filter" data-v="learned">Đã dạy (${chLearned.length})</button>
            <button type="button" class="hs-tab${f === 'locked' ? ' on' : ''}" data-a="gv-sk-filter" data-v="locked">Chưa dạy (${chUnlearned.length})</button>
          </div>
        </div>
        <div id="gvSkBody">${bodyHtml || '<div class="gv-empty">Không có kỹ năng phù hợp bộ lọc.</div>'}</div>
      </section>`;
    } else if (selEntry) {
      const ch = selEntry.ch, cp = getStuChProgress(stu), doneSet = new Set(cp.doneSecs), revSet = new Set(cp.reviewSecs);
      const secRows = (ch.secs || []).filter((s) => !q || noAcc(`${ch.num} ${s.sec} ${s.vi}`).includes(q)).map((s) => {
        const isRev = revSet.has(s.sec), isDone = doneSet.has(s.sec);
        const stCls = isRev ? ' warn' : isDone ? ' ok' : '';
        const stTxt = isRev ? 'Cần ôn !' : isDone ? 'Đã dạy ✓' : 'Chưa dạy';
        return `<div class="gv-syl-row">
          <div class="gv-syl-left"><span class="hs-code">${esc(s.sec)}</span><b>${esc(s.vi)}</b></div>
          <div class="gv-syl-acts">
            <button type="button" class="gv-syl-st${stCls}" data-a="gv-syl-sec-toggle" data-v="${esc(s.sec)}" title="Bấm để đổi trạng thái: Chưa dạy → Đã dạy → Cần ôn">${stTxt}</button>
            <button type="button" class="hs-qbtn" data-a="gv-syl-book" data-v="${esc(s.sec)}" data-t="${esc(s.vi)}">+ Đặt lịch</button>
          </div>
        </div>`;
      }).join('');
      focusHtml = `<section class="gv-ch-focus">
        <div class="hs-card-h">
          <div><h2>Ch.${esc(ch.num)} · ${esc(ch.vi)} <span class="hs-tag">${esc(ch.strand)}</span> <span class="hs-tag">GV xác nhận · chưa có ngân hàng câu</span></h2><small>${esc(selEntry.meta.countText)} · Bấm trạng thái từng mục để cập nhật tiến độ cho ${esc(stu.name)}</small></div>
        </div>
        <div class="gv-syl-list">${secRows || '<div class="gv-empty">Không có mục phù hợp tìm kiếm.</div>'}</div>
      </section>`;
    }

    return `<section class="hs-kpi-grid" aria-label="Tổng quan tiến độ học sinh">
      <div class="hs-kpi"><small>Tiến độ khóa học (hồ sơ)</small><b>${chStarted}/${SYLLABUS24.length || 24}</b><div class="hs-kpi-sub">${chDone} chương xong · Trên app: ${sum.learned.length}/${sum.total} skill</div></div>
      <div class="hs-kpi"><small>Độ chính xác (trên app)</small><b>${totQ ? acc + '%' : '—'}</b><div class="hs-kpi-sub">${totOk}/${totQ} câu đúng</div></div>
      <div class="hs-kpi"><small>Cần ôn lại</small><b>${totRevAll}</b><div class="hs-kpi-sub">Trên app: ${sum.review.length} · Khác: ${Math.max(0, totRevAll - sum.review.length)}</div></div>
      <div class="hs-kpi"><small>Entrance Test</small><b>${et.score != null ? `${et.score}/${et.total}` : 'Chưa đánh giá'}</b><div class="hs-kpi-sub">${et.pct != null ? `${et.pct}% · ` : ''}${esc(et.band)}</div></div>
    </section>
    ${etHtml}
    ${chMapHtml}
    ${focusHtml}`;
  }
  function gvScheduleTabHtml(stu) {
    const list = studentScheduleOf(stu), todayISO = isoLocal(new Date());
    const d0 = parseISO(todayISO), dow = (d0.getDay() + 6) % 7;
    const mon = new Date(d0); mon.setDate(d0.getDate() - dow);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const dd = new Date(mon); dd.setDate(mon.getDate() + i);
      const iso = isoLocal(dd), onDay = list.filter((x) => x.dateISO === iso), isToday = iso === todayISO;
      const tag = onDay.length
        ? `<div class="hs-day-tag"><b>${esc((onDay[0].secs || []).join(' · '))}</b><small>${esc(onDay[0].time)}</small></div>`
        : '<div class="hs-day-tag" style="color:#94a3b8"><small>Trống</small></div>';
      return `<div class="hs-day${isToday ? ' today' : ''}${onDay.length ? ' has-cls' : ''}"><div class="hs-day-hd"><span>${shortDay(iso)}${isToday ? ' · Hôm nay' : ''}</span><span class="hs-day-dt">${fmtISO(iso)}</span></div>${tag}</div>`;
    }).join('');
    const upC = list.filter((x) => !x.done).length, dnC = list.filter((x) => x.done).length;
    const shown = list.filter((it) => GV.schFilter === 'up' ? !it.done : GV.schFilter === 'done' ? !!it.done : true);
    const liveSecs = SECS.filter((s) => s.types && s.types.length);
    const formHtml = GV.schForm ? `<div class="hs-sch-form">
      <label>Ngày dạy<input type="date" id="gvSchDate" value="${esc(isoLocal(dayOff(2)))}"></label>
      <label>Khung giờ<input type="text" id="gvSchTime" value="19:00–20:30"></label>
      <label>Chủ đề chính<select id="gvSchSec">${liveSecs.map((s) => `<option value="${esc(s.sec)}">${esc(s.sec)} · ${esc(s.title)}</option>`).join('')}</select></label>
      <label>Ghi chú<input type="text" id="gvSchNote" value="${esc(GV.schPrefillNote || '')}" placeholder="Nội dung buổi dạy…"></label>
      <div style="display:flex;align-items:flex-end;gap:6px"><button type="button" class="btn pri sm" data-a="gv-sch-add">Lưu buổi</button><button type="button" class="hs-qbtn" data-a="gv-sch-form-toggle">Hủy</button></div>
    </div>` : '';
    const cards = shown.map((it) => {
      const stDot = it.done ? 'ok' : it.dateISO === todayISO ? 'live' : 'warn';
      const stTxt = it.done ? 'Đã dạy' : it.dateISO === todayISO ? 'Hôm nay' : 'Sắp tới';
      const tags = (it.secs || []).map((s) => `<span class="hs-code">${esc(s)}</span><span style="color:#475569;font-weight:500">${esc((secMeta(s) || {}).title || '')}</span>`).join(' ');
      const cwList = it.classwork || [], hwList = it.hwItems || [];
      const hasDet = !!(it.done && (cwList.length || hwList.length || it.zeroQNote));
      const isOpen = hasDet && GV.schOpen === it.id;
      let extraHtml = '';
      if (isOpen) {
        const cwRows = cwList.map((cw) => {
          const balls = (cw.qs || []).map((q) => `<div class="hs-pilw"><button type="button" class="hs-qball ${q.ok ? 'ok' : 'bad'}">${q.n}</button><div class="hs-pill-pop" role="tooltip"><div class="hs-pop-hd"><span>${esc(cw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${q.ok ? 'Đúng' : 'Sai'} · ${q.s ? fmtSec(q.s) : 'chưa ghi nhận'}</span></div>${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}</div></div>`).join('');
          return `<div class="hs-qrow"><div class="hs-qrow-info"><span class="hs-code">${esc(cw.code)}</span><span>${esc((TYPE[cw.code] || {}).t || cw.code)}</span><span class="hs-qrow-meta">${cw.ok}/${cw.qCount} đúng · ${cw.mins}p</span></div><div class="hs-qballs">${balls}</div></div>`;
        }).join('');
        const hwRows = hwList.map((hw) => {
          const qs = hw.qs || [], okN = qs.filter((q) => q.st === 'ok').length;
          const balls = qs.map((q) => `<div class="hs-pilw"><button type="button" class="hs-qball ${q.st}">${q.n}</button><div class="hs-pill-pop" role="tooltip"><div class="hs-pop-hd"><span>${esc(hw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm'}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}</div></div>`).join('');
          return `<div class="hs-qrow"><div class="hs-qrow-info"><span class="hs-code">${esc(hw.code)}</span><span>${esc(hw.title)}</span><span class="hs-qrow-meta">${okN}/${qs.length} đúng</span></div><div class="hs-qballs">${balls}</div></div>`;
        }).join('');
        extraHtml = `<div class="hs-sch-extra">${!cwList.length && it.zeroQNote ? `<div class="hs-row-sub">${esc(it.zeroQNote)}</div>` : ''}${cwRows ? `<div class="hs-pill-grp"><div class="hs-pill-lbl"><span>Trên lớp</span></div><div class="hs-qlist">${cwRows}</div></div>` : ''}${hwRows ? `<div class="hs-pill-grp"><div class="hs-pill-lbl"><span>BTVN</span></div><div class="hs-qlist">${hwRows}</div></div>` : ''}</div>`;
      }
      const isSchEdit = GV.schEditId === it.id;
      const schEditForm = isSchEdit ? `<div class="hs-sch-form" style="margin-top:8px">
        <label>Ngày dạy<input type="date" id="gvSchEditDate" value="${esc(it.dateISO)}"></label>
        <label>Khung giờ<input type="text" id="gvSchEditTime" value="${esc(it.time)}"></label>
        <label>Chủ đề chính<select id="gvSchEditSec">${liveSecs.map((s) => `<option value="${esc(s.sec)}"${(it.secs && it.secs[0] === s.sec) ? ' selected' : ''}>${esc(s.sec)} · ${esc(s.title)}</option>`).join('')}</select></label>
        <label>Ghi chú<input type="text" id="gvSchEditNote" value="${esc(it.note || '')}"></label>
        <div style="display:flex;align-items:flex-end;gap:6px"><button type="button" class="btn pri sm" data-a="gv-sch-edit-save" data-v="${esc(it.id)}">Lưu</button><button type="button" class="hs-qbtn" data-a="gv-sch-edit-cancel">Hủy</button></div>
      </div>` : '';
      const slPlanCnt = Array.isArray(it.plan) ? it.plan.length : 0;
      return `<div class="hs-sch-card${it.done ? ' done' : ''}${isOpen ? ' is-open' : ''}">
        <div class="hs-sch-row">
          <div class="hs-sch-row${hasDet ? ' clickable' : ''}" ${hasDet ? `data-a="gv-sch-open" data-v="${esc(it.id)}"` : ''} style="flex:1 1 360px;min-width:0">
            <div class="hs-sch-date"><b>${esc(fmtISO(it.dateISO))}</b><small>${esc(shortDay(it.dateISO))}</small></div>
            <div class="hs-sch-main">
              <div class="hs-sch-top"><span class="hs-dot ${stDot}"></span><span>${stTxt}</span><span>· ${esc(viDayName(it.dateISO))} ${esc(it.time)}</span>${!it.done && slPlanCnt ? `<span class="hs-tag ok">Đã soạn ${slPlanCnt} dạng</span>` : ''}</div>
              <div class="hs-sch-top">${tags}</div>
              ${it.note ? `<div class="hs-row-sub">${esc(it.note)}</div>` : ''}
              ${it.teacherComment ? `<div class="ph-sess-comment"><b>Nhận xét buổi:</b> ${esc(it.teacherComment)}</div>` : ''}
            </div>
          </div>
          <div class="hs-row-acts">
            ${!it.done ? `<button type="button" class="hs-qbtn" data-a="gv-cal-prep" data-v="${esc(stu.id + '|' + it.id)}">Soạn bài</button>` : ''}
            ${!it.done && it.dateISO === todayISO ? `<button type="button" class="hs-join-btn" data-a="pp-go" data-sch="${esc(it.id)}">Vào buổi ›</button>` : hasDet ? `<button type="button" class="hs-link" data-a="gv-sch-open" data-v="${esc(it.id)}">${isOpen ? 'Thu gọn ▴' : 'Chi tiết ▾'}</button>` : ''}
            <button type="button" class="hs-qbtn" data-a="gv-sch-edit" data-v="${esc(it.id)}">${isSchEdit ? 'Đóng' : '✎ Sửa'}</button>
            <button type="button" class="hs-qbtn" data-a="gv-sch-done" data-v="${esc(it.id)}">${it.done ? 'Mở lại' : 'Đã dạy'}</button>
            <button type="button" class="hs-link mut" data-a="gv-sch-del" data-v="${esc(it.id)}">×</button>
          </div>
        </div>
        ${schEditForm}
        ${extraHtml}
      </div>`;
    }).join('');
    return `<section class="hs-sch-topcard">
      <div class="hs-card-h" style="margin-bottom:8px"><h2>Lịch riêng của ${esc(stu.name)} <small>${stu.id === 'stu_phuc' ? 'Đồng bộ trực tiếp với Lịch học của Phúc' : 'Lịch cá nhân hóa'}</small></h2><button type="button" class="hs-qbtn" data-a="gv-sch-form-toggle">${GV.schForm ? 'Đóng form' : '+ Thêm buổi dạy'}</button></div>
      <div class="hs-week">${weekDays}</div>
    </section>
    <section class="hs-card">
      <div class="hs-sch-head">
        <div class="hs-tabs">
          <button type="button" class="hs-tab${GV.schFilter === 'all' ? ' on' : ''}" data-a="gv-sch-filter" data-v="all">Tất cả (${list.length})</button>
          <button type="button" class="hs-tab${GV.schFilter === 'up' ? ' on' : ''}" data-a="gv-sch-filter" data-v="up">Sắp tới (${upC})</button>
          <button type="button" class="hs-tab${GV.schFilter === 'done' ? ' on' : ''}" data-a="gv-sch-filter" data-v="done">Đã dạy (${dnC})</button>
        </div>
      </div>
      ${formHtml}
      <div class="hs-sch-list">${cards || '<div class="gv-empty">Chưa có buổi dạy trong bộ lọc này.</div>'}</div>
    </section>`;
  }
  function buildParentReport(stu, sum) {
    const et = entranceTestFor(stu);
    const totQ = sum.all.reduce((a, r) => a + r.n, 0), totOk = sum.all.reduce((a, r) => a + r.ok, 0);
    const acc = totQ ? `${Math.round((totOk * 100) / totQ)}% (${totOk}/${totQ} câu)` : 'Chưa có bài chấm';
    const hwSt = latestHwStatsFor(stu, gvSnap(), studentScheduleOf(stu));
    const hd = hwSt.done, ht = hwSt.total;
    const weakList = sum.review.slice(0, 4).map((r) => `${r.code} (${r.t})`).join(', ') || 'Không có';
    const etLine = et.score != null
      ? `• Entrance Test (${et.date || 'đã thi'}): ${et.score}/${et.total} (${et.pct}% · ${et.band})\n`
      : `• Entrance Test: Chưa đánh giá\n`;
    const clsL = (S.log || []).filter((e) => !e.exam && !e.skipped && !e.unreached);
    const indep = clsL.filter((e) => resOf(e) === 'first' && !e.selfGraded).length;
    const assisted = clsL.filter((e) => resOf(e) === 'retry' && !e.selfGraded).length;
    const selfOk = clsL.filter((e) => e.selfGraded && e.ok).length;
    const clsSplit = clsL.length ? ` (Buổi này: ${indep} độc lập lần 1${assisted ? `, ${assisted} qua gợi ý` : ''}${selfOk ? `, ${selfOk} tự đối chiếu` : ''})` : '';
    return `Báo cáo học tập — ${stu.name} (${stu.grade})\n`
      + `• Đã học (trên hệ thống): ${sum.learned.length}/${sum.total} kỹ năng · Độ chính xác: ${acc}${clsSplit}\n`
      + etLine
      + `• BTVN buổi trước: ${ht ? `${hd}/${ht} câu` : 'Chưa có'} · BTVN buổi này: ${S.hw.length} câu\n`
      + `• Cần củng cố thêm: ${weakList}\n`
      + (stu.teacherNote ? `• Nhận xét giáo viên: ${stu.teacherNote}` : '');
  }
  function gvHwTabHtml(stu, sum) {
    const hwRows = S.hw.map((h, i) => `<div class="gv-pvr">
      <div class="hs-row-t"><span class="hs-code">${esc(h.code)}</span><b>${esc((TYPE[h.code] || {}).t || h.code)}</b><span class="hs-tag">${esc(h.level || 'Medium')}</span><span class="hs-row-sub">#${i + 1}</span></div>
      <button type="button" class="hs-link mut" data-a="hw-x" data-v="${esc(h.id)}">Bỏ ×</button>
    </div>`).join('');
    const curHwCard = `<section class="hs-card">
      <div class="hs-card-h">
        <h2>BTVN giao buổi này <small>${S.hw.length} câu</small></h2>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="panel" data-v="hw">Xem / in BTVN</button>
          ${S.hw.length ? '<button type="button" class="hs-link mut" data-a="hw-clear">Xóa hết</button>' : ''}
        </div>
      </div>
      ${hwRows || '<div class="gv-empty">Chưa chọn câu BTVN nào cho buổi này. Khi đang dạy trong buổi, bấm nút <b>+ BTVN</b> ở câu hỏi để gom vào đây.</div>'}
    </section>`;
    const repTxt = buildParentReport(stu, sum);
    const parentCard = `<section class="hs-card" style="grid-column:1 / -1">
      <div class="hs-card-h">
        <h2>Báo cáo nhanh gửi phụ huynh (${esc(stu.name)})</h2>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="open-ph">👨‍👩‍👦 Xem Sổ liên lạc PH</button>
          <button type="button" class="hs-qbtn" data-a="gv-copy-ph-link">🔗 Chép link PH</button>
          <button type="button" class="hs-qbtn" data-a="gv-copy-parent">Sao chép báo cáo</button>
        </div>
      </div>
      <div class="gv-report-box" id="gvParentRep">${esc(repTxt)}</div>
    </section>`;
    return `<div class="gv-grid2">${gvPrevHwCardHtml()}${curHwCard}${parentCard}</div>`;
  }
  function planStageHtml() {
    const roster = loadRoster();
    const curStu = activeStudent();
    if (GV.view === 'student') {
      const snap = gvSnap();
      const sum = buildSkillSummary(snap, studentScheduleOf(curStu));
      let body = '';
      if (GV.tab === 'progress') body = gvProgressTabHtml(snap, sum, curStu);
      else if (GV.tab === 'schedule') body = gvScheduleTabHtml(curStu);
      else if (GV.tab === 'hw') body = gvHwTabHtml(curStu, sum);
      else body = gvTodayTabHtml(snap, sum, curStu);
      return `<div class="gv-shell is-student">${gvNavHtml(sum, curStu, roster)}${gvEditStuCardHtml(roster)}<main class="gv-main">${body}</main></div>`;
    }
    let main = '';
    if (GV.view === 'students') main = gvStudentsHtml(roster);
    else if (GV.view === 'calendar') main = gvCalendarHtml(roster);
    else if (GV.view === 'all_hw') main = gvAllHwHtml(roster);
    else main = gvOverviewHtml(roster);
    return `<div class="gv-shell is-portal">${gvPortalNavHtml(roster)}${gvAddStuCardHtml()}${gvEditStuCardHtml(roster)}<main class="gv-main">${main}</main></div>`;
  }
  const PREVIEW_CHAPTERS = [
    {
      num: '15',
      title: 'Trigonometry, bearings and scale drawings',
      sections: [
        { sec: '15.1', title: 'Right-angled trigonometry (SOH-CAH-TOA)' },
        { sec: '15.2', title: 'Exact trigonometric values (non-calculator)' },
        { sec: '15.3', title: 'Applied 2D right-angled problems' },
        { sec: '15.4', title: 'Scale drawings and bearings' },
        { sec: '15.5', title: 'Trig angles > 90° and equations (0° ≤ x ≤ 360°)' },
        { sec: '15.6', title: 'Non-right triangles: Sine Rule, Cosine Rule & Area' },
        { sec: '15.7', title: 'Trigonometry in 3D' },
      ],
    },
    {
      num: '16',
      title: 'Scatter diagrams and correlation',
      sections: [{ sec: '16.1', title: 'Introduction to bivariate data' }],
    },
    {
      num: '17',
      title: 'Managing money',
      sections: [
        { sec: '17.1', title: 'Earning money' },
        { sec: '17.2', title: 'Borrowing and investing money' },
        { sec: '17.3', title: 'Buying and selling' },
      ],
    },
    {
      num: '18',
      title: 'Curved graphs',
      sections: [
        { sec: '18.1', title: 'Review of quadratic graphs (the parabola)' },
        { sec: '18.2', title: 'Drawing reciprocal graphs (the hyperbola)' },
        { sec: '18.3', title: 'Using graphs to solve quadratic equations' },
        { sec: '18.4', title: 'Simultaneous linear and non-linear equations' },
        { sec: '18.5', title: 'Other non-linear graphs' },
        { sec: '18.6', title: 'Finding the gradient of a curve' },
        { sec: '18.7', title: 'Derivatives of functions' },
      ],
    },
  ];
  let qbJustOpened = false;
  function applyQbFilter() {
    if (!QB.open) return;
    const toks = noAcc(QB.q).trim().split(/\s+/).filter(Boolean);
    document.querySelectorAll('.qb-sec').forEach((secEl) => {
      let any = false;
      secEl.querySelectorAll('.qb-chip').forEach((chEl) => {
        const match = !toks.length || toks.every((t) => (chEl.dataset.q || '').includes(t));
        chEl.style.display = match ? '' : 'none';
        if (match) any = true;
      });
      secEl.style.display = !toks.length || any ? '' : 'none';
    });
    document.querySelectorAll('.qb-preview-card').forEach((pcEl) => {
      let any = false;
      pcEl.querySelectorAll('.qb-prev-row').forEach((rEl) => {
        const match = !toks.length || toks.every((t) => (rEl.dataset.q || '').includes(t));
        rEl.style.display = match ? '' : 'none';
        if (match) any = true;
      });
      pcEl.style.display = !toks.length || any ? '' : 'none';
    });
  }
  function flowRowsHtml() {
    const curIdx = S.stage === 'run' ? S.plan.findIndex((p) => p.code === S.code) : -1;
    const doneC = S.plan.filter(planDone).length;
    const totC = S.plan.length;
    const todoC = Math.max(0, totC - doneC);
    const pct = totC ? Math.round((doneC * 100) / totC) : 0;
    const filtered = S.plan.map((it, idx) => ({ it, idx, dn: planDone(it) }))
      .filter((x) => SIDE.filter === 'all' || (SIDE.filter === 'done' ? x.dn : !x.dn));
    const queueRows = filtered.map(({ it, idx, dn }) => {
      const tm = TYPE[it.code] || { t: it.code, sec: it.sec }, sc = secCls(it.sec);
      const isCur = idx === curIdx;
      const stTxt = isCur ? '▶ Đang dạy · ' : dn ? '✓ Đã xong · ' : '○ Chưa xong · ';
      return `<div class="qb-qrow ${sc}${isCur ? ' now' : ''}${dn ? ' done' : ''}" draggable="true" data-drag="qb-row" data-i="${idx}" data-drop="qb-row"><span class="grip" title="Kéo đổi thứ tự">⋮⋮</span><button type="button" class="qb-qn${dn ? ' dn' : ''}" data-a="side-done" data-v="${esc(it.code)}" title="${dn ? 'Bấm để bỏ đánh dấu xong' : 'Bấm để đánh dấu đã xong'}">${dn ? '✓' : idx + 1}</button><div class="qb-qt" data-a="side-go" data-v="${idx}" title="Bấm để mở ngay dạng này"><b>${esc(it.sec)} · ${esc(tm.t)}</b><small>${stTxt}${it.min} phút${isFlagged(it.code) ? ' · 🚩' : ''}</small></div><button type="button" class="ib" style="width:24px;height:24px;font-size:12px" data-a="pl-x" data-v="${idx}" title="Bỏ khỏi mạch">✕</button></div>`;
    }).join('');
    const emptyMsg = totC ? '<div class="hint" style="text-align:center;padding:12px 4px">Không có mục nào trong bộ lọc này.</div>' : '';
    return { curIdx, doneC, totC, todoC, pct, queueRows, emptyMsg };
  }
  function flowDrawerHtml() {
    const { doneC, totC, todoC, pct, queueRows, emptyMsg } = flowRowsHtml();
    const addLbl = QB.open
      ? '<span>✕ Đang mở kho chủ đề</span><small>Kéo thả vào dưới</small>'
      : '<span>+ Thêm chủ đề</span><small>Ch.01–24 ▸</small>';
    return `<aside class="flow-drawer" aria-label="Mạch buổi dạy">
      <div class="flow-head">
        <h2>📋 Mạch buổi dạy</h2>
        <span class="flow-stat">${doneC}/${totC} xong · ${planMin()}p</span>
        <button type="button" class="ib" style="width:26px;height:26px;font-size:13px" data-a="side-close" title="Thu gọn mạch dạy (Esc / L)">✕</button>
      </div>
      <div class="flow-prog" title="Tiến độ hoàn thành ${pct}%"><i style="width:${pct}%"></i></div>
      <div class="flow-add-bar">
        <button type="button" class="flow-add-btn${QB.open ? ' on' : ''}" data-a="topic-toggle">${addLbl}</button>
      </div>
      <div class="flow-tabs" role="tablist">
        <button type="button" class="flow-tab${SIDE.filter === 'all' ? ' on' : ''}" data-a="side-filter" data-v="all">Tất cả (${totC})</button>
        <button type="button" class="flow-tab${SIDE.filter === 'todo' ? ' on' : ''}" data-a="side-filter" data-v="todo">○ Chưa xong (${todoC})</button>
        <button type="button" class="flow-tab${SIDE.filter === 'done' ? ' on' : ''}" data-a="side-filter" data-v="done">✓ Đã xong (${doneC})</button>
      </div>
      <div class="flow-list qb-qlist" data-drop="qb-list">${queueRows || emptyMsg}<div class="qb-drop" data-drop="qb-list">${totC ? '⬇ Thả thêm vào cuối mạch' : '⬇ Kéo skill hoặc cả mục từ bên phải thả vào đây'}</div></div>
    </aside>`;
  }
  function pa3RailHtml() {
    const { curIdx, doneC, totC, todoC, pct, queueRows, emptyMsg } = flowRowsHtml();
    if (S.pa3Mini) {
      const dots = S.plan.map((it, idx) => {
        const sc = secCls(it.sec), dn = planDone(it), isCur = idx === curIdx;
        const tm = TYPE[it.code] || { t: it.code };
        return `<button type="button" class="pa3-mini-dot ${sc}${isCur ? ' on' : ''}${dn ? ' dn' : ''}" data-a="run-go" data-v="${idx}" title="${esc(it.sec)} · ${esc(tm.t)}">${dn ? '✓' : idx + 1}</button>`;
      }).join('');
      return `<aside class="pa3-rail mini" aria-label="Mạch buổi dạy cột trái">
        <button type="button" class="ib" style="width:28px;height:28px;flex:none" data-a="pa3-mini-toggle" title="Mở rộng cột Mạch dạy (L)">»</button>
        <button type="button" class="pa3-mini-dot" style="background:#eff6ff;color:#1d4ed8;border-style:dashed" data-a="board-open" title="Mở kho chủ đề (+)">+</button>
        ${dots}
      </aside>`;
    }
    const addLbl = QB.open ? '<span>✕ Đang mở kho chủ đề</span><small>Thả vào dưới</small>' : '<span>+ Thêm chủ đề</span><small>Ch.01–24 ▸</small>';
    return `<aside class="pa3-rail" aria-label="Mạch buổi dạy cột trái">
      <div class="pa3-head">
        <h2>📋 Mạch dạy</h2>
        <span class="flow-stat">${doneC}/${totC} · ${planMin()}p</span>
        <button type="button" class="ib" style="width:24px;height:24px;font-size:12px" data-a="pa3-mini-toggle" title="Thu gọn cột trái thành dải mỏng (L)">«</button>
      </div>
      <div class="flow-prog" style="margin:6px 10px 4px" title="Tiến độ hoàn thành ${pct}%"><i style="width:${pct}%"></i></div>
      <div class="pa3-add"><button type="button" class="flow-add-btn${QB.open ? ' on' : ''}" data-a="board-open">${addLbl}</button></div>
      <div class="pa3-tabs" role="tablist">
        <button type="button" class="flow-tab${SIDE.filter === 'all' ? ' on' : ''}" data-a="side-filter" data-v="all">Tất cả (${totC})</button>
        <button type="button" class="flow-tab${SIDE.filter === 'todo' ? ' on' : ''}" data-a="side-filter" data-v="todo">○ Chưa (${todoC})</button>
        <button type="button" class="flow-tab${SIDE.filter === 'done' ? ' on' : ''}" data-a="side-filter" data-v="done">✓ Xong (${doneC})</button>
      </div>
      <div class="pa3-list qb-qlist" data-drop="qb-list">${queueRows || emptyMsg}<div class="qb-drop" data-drop="qb-list">${totC ? '⬇ Thả thêm vào cuối mạch' : '⬇ Kéo skill thả vào đây'}</div></div>
    </aside>`;
  }
  function applyPa4Filter() {
    if (S.stage !== 'run' || S.layoutMode !== 4) return;
    const tree = document.querySelector('.pa4-tree');
    if (!tree) return;
    const toks = noAcc(PA4.q).trim().split(/\s+/).filter(Boolean);
    tree.querySelectorAll('.pa4-sec').forEach((secEl) => {
      let any = false;
      secEl.querySelectorAll('.pa4-item').forEach((itEl) => {
        const match = !toks.length || toks.every((t) => (itEl.dataset.q || '').includes(t));
        itEl.style.display = match ? '' : 'none';
        if (match) any = true;
      });
      const box = secEl.querySelector('.pa4-items');
      if (box) box.style.display = toks.length ? (any ? 'grid' : 'none') : '';
      secEl.style.display = !toks.length || any ? '' : 'none';
    });
    tree.querySelectorAll('.qb-preview-card').forEach((pcEl) => {
      let any = false;
      pcEl.querySelectorAll('.qb-prev-row').forEach((rEl) => {
        const match = !toks.length || toks.every((t) => (rEl.dataset.q || '').includes(t));
        rEl.style.display = match ? '' : 'none';
        if (match) any = true;
      });
      pcEl.style.display = !toks.length || any ? '' : 'none';
    });
  }
  function pa4RailHtml() {
    if (S.pa4Mini) {
      return `<aside class="pa4-rail mini" aria-label="Cột trái chuẩn bị &amp; Chapter">
        <button type="button" class="ib" style="width:28px;height:28px;flex:none" data-a="pa4-mini-toggle" title="Mở rộng cột trái (L)">»</button>
        <div style="writing-mode:vertical-rl;font-size:11.5px;font-weight:800;color:var(--ink-soft);cursor:pointer" data-a="pa4-mini-toggle" title="Mở rộng cột trái">📚 Ch.</div>
        ${S.plan.length ? `<span class="pa3-mini-dot on" style="cursor:pointer" title="Mở 📋 Giáo án đã chuẩn bị (${S.plan.length} dạng)" data-a="pa4-open-plan">${S.plan.length}</span>` : ''}
      </aside>`;
    }

    const modeTabs = `<div class="pa4-mode-sw" role="tablist">
      <button type="button" class="${PA4.tab === 'plan' ? 'on' : ''}" data-a="pa4-tab" data-v="plan">📋 Giáo án (${S.plan.length})</button>
      <button type="button" class="${PA4.tab !== 'plan' ? 'on' : ''}" data-a="pa4-tab" data-v="chapters">📚 Chapters</button>
    </div>`;

    if (PA4.tab === 'plan') {
      ensurePlanCh15Packs();
      const stu = activeStudent(), sch = studentScheduleOf(stu), sum = buildSkillSummary(gvSnap(), sch);
      const totC = S.plan.length, doneC = S.plan.filter(planDone).length, todoC = Math.max(0, totC - doneC);
      const pct = totC ? Math.round((100 * doneC) / totC) : 0;
      const totMin = planMin(), budget = S.total || 90;
      const noteHtml = stu && stu.teacherNote
        ? `<button type="button" class="pa4-pnote${PA4.noteOpen ? ' is-open' : ''}" data-a="pa4-note-toggle" title="${PA4.noteOpen ? 'Thu gọn ghi chú' : 'Bấm để xem đầy đủ ghi chú'}"><b>📝 ${esc(stu.name)}:</b> ${esc(stu.teacherNote)}</button>`
        : '';
      const pf = PA4.filter || 'all';
      const normNote = (txt) => noAcc(String(txt || '').replace(/[đĐ]/g, 'd')).replace(/^(gv nhac|dau vao)\s*:\s*/i, '').replace(/dao chieu/g, 'doi chieu').replace(/[^a-z0-9]+/g, ' ').trim();
      const itemsHtml = S.plan.map((it, idx) => {
        const dn = planDone(it);
        if ((pf === 'todo' && dn) || (pf === 'done' && !dn)) return '';
        const info = skillPrepInfo(it.code, sum, stu, sch), tm = info.tm;
        const ch15 = isCh15Code(it.code);
        const isCur = it.code === S.code, isDet = PA4.detailCode === it.code;
        const roleTxt = String(info.role.label || '').replace(/^[^\w\p{L}]+\s*/u, '');
        const badgeTxt = String(info.badge || '').replace(/^[^\w\p{L}\d%✓]+\s*/u, '');
        const errLine = info.notes[0]
          ? `<div class="pa4-pit-err">⚠ ${esc(info.notes[0])}</div>`
          : '';
        let pinHtml = '';
        if (PA4.pinQ && PA4.pinQ.code === it.code) {
          const p = PA4.pinQ;
          const stLbl = p.st === 'ok' ? 'Đúng' : p.st === 'bad' ? 'Sai' : 'Chưa làm';
          const stCls = p.st === 'ok' ? 'ok' : p.st === 'bad' ? 'bad' : 'mut';
          const qCtxLbl = ch15 ? (p.stepLbl ? ` · ${esc(p.stepLbl)}` : '') : ` (${esc(p.lv)})`;
          pinHtml = `<div class="pa4-qpin">
            <div class="pa4-qpin-hd">
              <span><i class="hs-dot ${stCls}"></i> <b>Câu ${p.qn}</b>${qCtxLbl} · ${stLbl}${p.secTime ? ' · ' + fmtSec(p.secTime) : (p.st !== 'todo' ? ' · chưa ghi nhận' : '')}</span>
              <button type="button" class="pa4-qpin-x" data-a="pa4-qball-x" title="Đóng">×</button>
            </div>
            ${p.note ? `<div class="pa4-qpin-note${p.st === 'ok' ? ' is-ok-note' : ''}">${esc(p.note)}</div>` : ''}
            <div class="pa4-qpin-acts">
              <button type="button" class="hs-qbtn" data-a="pa4-q-open">▶ Mở lên bảng</button>
              <button type="button" class="hs-qbtn" data-a="pa4-q-sim">${ch15 ? '↻ Câu cùng dạng' : '↻ Câu tương tự'}</button>
              ${(p.st === 'ok' || p.st === 'bad') && !String(p.ssId || '').startsWith('prev_')
                ? (p.st === 'ok'
                  ? '<button type="button" class="hs-qbtn is-regrade-bad" data-a="pa4-q-regrade" data-v="bad" title="Đáp số đúng nhưng trình bày / cách làm sai, hoặc chấm nhầm — đổi thành Sai">⚠ Sai cách làm</button>'
                  : '<button type="button" class="hs-qbtn is-regrade-ok" data-a="pa4-q-regrade" data-v="ok" title="Chấm lại câu này thành Đúng">✓ Sửa → Đúng</button>')
                : ''}
            </div>
          </div>`;
        }
        let extraNotesHtml = '';
        if (isDet && info.notes.length > 1) {
          const seenN = [normNote(info.notes[0])];
          const extraN = [];
          info.notes.slice(1).forEach((n) => {
            const nn = normNote(n);
            if (!nn) return;
            const dup = seenN.some((s0) => s0 === nn || s0.includes(nn) || nn.includes(s0));
            if (!dup) { seenN.push(nn); extraN.push(n); }
          });
          if (extraN.length) extraNotesHtml = `<div class="pa4-det-notes"><b>Lưu ý:</b> ${esc(extraN.join(' · '))}</div>`;
        }
        const cueHtml = ch15 && info.cueStepIdx !== null && info.cueStepIdx >= 0
          ? `<button type="button" class="pa4-cue pa4-cue-btn" data-a="pa4-go-step" data-s="${esc(it.sec)}" data-c="${esc(it.code)}" data-idx="${info.cueStepIdx}">→ ${esc(info.startCue)} ›</button>`
          : `<div class="pa4-cue">→ ${esc(info.startCue)}</div>`;
        const curStepIdx = (ch15 && isCur) ? ((cur && cur.c15Idx != null) ? cur.c15Idx : ((S.c15Step && S.c15Step[it.code]) || 0)) : -1;
        const patStripHtml = (isDet && info.ch15Pat && info.ch15Pat.steps.length)
          ? `<div class="pa4-pat-strip" role="group" aria-label="Tiến độ từng dạng">${info.ch15Pat.steps.map((b) => {
            const ic = b.st === 'ok' ? '✓' : b.st === 'bad' ? '✗' : b.st === 'warn' ? '!' : (b.idx + 1);
            const cntTxt = b.n ? `${b.ok}/${b.n}` : '—';
            return `<button type="button" class="pa4-pat-chip is-${b.st}${curStepIdx === b.idx ? ' is-cur' : ''}" data-a="pa4-go-step" data-s="${esc(it.sec)}" data-c="${esc(it.code)}" data-idx="${b.idx}" title="${esc(b.label)} · ${b.n ? `Đúng ${b.ok}/${b.n} câu` : 'Chưa làm câu nào'} — Bấm để mở dạng này"><i class="pa4-pat-ic">${ic}</i><span class="pa4-pat-lbl">${esc(b.label)}</span><small class="pa4-pat-cnt">${cntTxt}</small></button>`;
          }).join('')}</div>`
          : '';
        const detHtml = isDet ? `<div class="pa4-pit-det">
          ${cueHtml}
          ${patStripHtml}
          ${info.r && info.r.sessions && info.r.sessions.length
            ? info.r.sessions.slice().reverse().map((ss, sIdx) => `<div><div class="pa4-ss-hd"><b>${esc(ss.label)}</b><span>${ss.ok}/${ss.n}${ss.mins ? ' · ' + ss.mins + 'p' : ''}</span></div>${pa4QballsHtml(ss.qs, it.sec, it.code, ss.label, sIdx, ss.id)}</div>`).join('')
            : `<div>${tm.tv ? esc(tm.tv) + ' · ' : ''}Chưa có lượt làm bài trên hệ thống.${info.etTopic ? ` Đầu vào: ${info.etTopic.ok}/${info.etTopic.total} (${info.etTopic.pct}%).` : ''}</div>`}
          ${pinHtml}
          ${extraNotesHtml}
        </div>` : '';
        return `<div class="pa4-pit${isCur ? ' now' : ''}${dn ? ' dn' : ''}" draggable="true" data-drag="row" data-drop="row" data-i="${idx}">
          <div class="pa4-pit-top">
            <button type="button" class="pa4-pnum" data-a="pa4-plan-done" data-v="${esc(it.code)}" title="${dn ? 'Đánh dấu chưa xong' : 'Đánh dấu đã dạy xong'}">${dn ? '✓' : idx + 1}</button>
            <div class="pa4-pit-go" data-a="run-go" data-v="${idx}" title="Bấm để chuyển sang giảng/luyện dạng này">
              <div class="pa4-pit-ttl"><span class="sec-tag ${secCls(it.sec)}">${esc(it.sec)}</span><span>${esc(tm.t)}</span></div>
              <div class="pa4-pit-r2"><span class="hs-dot ${info.dot}"></span><span>${esc(roleTxt)}</span><span>·</span><span class="pa4-stat">${esc(badgeTxt)}</span><span>·</span><span>${planElapsed(it.code).toFixed(0)}/${it.min}p</span>${Array.isArray(it.qids) && it.qids.length ? `<span>· 📌 ${it.qids.length} câu</span>` : ''}</div>
            </div>
            <div class="pa4-pit-rbtns">
              <button type="button" class="pa4-chev${isDet ? ' on' : ''}" data-a="pa4-plan-detail" data-v="${esc(it.code)}" title="${isDet ? 'Thu gọn' : 'Chi tiết & chọn câu'}">${isDet ? '▴' : '▾'}</button>
              <button type="button" class="pa4-x" data-a="pl-x" data-v="${idx}" title="Bỏ khỏi giáo án">×</button>
            </div>
          </div>
          ${errLine}
          ${detHtml}
        </div>`;
      }).join('');
      const emptyHtml = '<div class="gv-empty" style="margin:8px 2px">Chưa có dạng nào trong giáo án. Chuyển sang <b>📚 Chapters</b> hoặc bấm <b>✎ Sửa KH</b> để chuẩn bị.</div>';
      return `<aside class="pa4-rail" aria-label="Giáo án đã chuẩn bị bên trái">
        <div class="pa3-head" style="gap:6px">
          ${modeTabs}
          <button type="button" class="ib" style="width:24px;height:24px;font-size:12px;flex:none" data-a="pa4-mini-toggle" title="Thu gọn cột trái (L)">«</button>
        </div>
        <div style="padding:4px 10px 0;display:flex;justify-content:space-between;align-items:center;font:600 11px var(--ui);color:#475569">
          <span>${doneC}/${totC} dạng xong</span>
          <span>${totMin}/${budget} phút</span>
        </div>
        <div class="flow-prog" style="margin:4px 10px 6px" title="Tiến độ hoàn thành ${pct}%"><i style="width:${pct}%"></i></div>
        <div class="pa3-tabs" role="tablist">
          <button type="button" class="flow-tab${pf === 'all' ? ' on' : ''}" data-a="pa4-plan-filter" data-v="all">Tất cả (${totC})</button>
          <button type="button" class="flow-tab${pf === 'todo' ? ' on' : ''}" data-a="pa4-plan-filter" data-v="todo">○ Chưa (${todoC})</button>
          <button type="button" class="flow-tab${pf === 'done' ? ' on' : ''}" data-a="pa4-plan-filter" data-v="done">✓ Xong (${doneC})</button>
        </div>
        ${noteHtml}
        <div class="pa4-plist" data-drop="list">${itemsHtml || emptyHtml}</div>
        <div class="pa4-pfoot">
          <button type="button" class="hs-qbtn" data-a="pa4-tab" data-v="chapters">+ Thêm từ Chapters</button>
          <button type="button" class="hs-link" data-a="to-plan">✎ Sửa KH ›</button>
        </div>
      </aside>`;
    }

    const liveChs = IDX.chapters.filter((c) => c.sections.some((s) => s.types && s.types.length));
    const liveChNums = new Set(liveChs.map((c) => String(c.num)));
    const previewChs = PREVIEW_CHAPTERS.filter((c) => !liveChNums.has(String(c.num)));
    const chTabs = liveChs.map((c) => `<button type="button" class="pa4-ch${PA4.ch === String(c.num) ? ' on' : ''}" data-a="pa4-ch" data-v="${esc(c.num)}">Ch.${esc(c.num)}</button>`)
      .concat(previewChs.map((c) => `<button type="button" class="pa4-ch${PA4.ch === String(c.num) ? ' on' : ''}" data-a="pa4-ch" data-v="${esc(c.num)}">Ch.${esc(c.num)}</button>`)).join('');

    const visSecs = SECS.filter((s) => s.types.length && String(s.chNum) === PA4.ch);
    const liveTree = visSecs.map((s) => {
      const sc = secCls(s.sec);
      const isOpen = (S.pa4OpenSec || {})[s.sec] !== false;
      const secAllIn = s.types.length > 0 && s.types.every((t) => S.plan.some((p) => p.code === t.code));
      const items = isOpen ? s.types.map((t) => {
        const mm = mastery(t.code), flg = isFlagged(t.code), inPlan = S.plan.some((p) => p.code === t.code);
        return `<div class="pa4-item${S.code === t.code ? ' now' : ''}" draggable="true" data-drag="un-skill" data-code="${esc(t.code)}" data-sec="${esc(s.sec)}" data-q="${esc(noAcc(s.sec + ' ' + s.title + ' ' + t.t + ' ' + (t.tv || '')))}"><i class="dot ${mm.cls}"></i><div class="pa4-item-t" data-a="pa4-go" data-v="${esc(t.code)}" data-s="${esc(s.sec)}" title="Bấm để dạy ngay · hoặc kéo thả lên thanh mạch phía trên"><b>${esc(t.t)}${flg ? ' 🚩' : ''}</b><small>${esc(t.tv || mm.label)}</small></div><button type="button" class="pa4-add-ic${inPlan ? ' on' : ''}" data-a="un-add" data-v="${esc(t.code)}" data-s="${esc(s.sec)}" title="${inPlan ? 'Đã có trên thanh mạch phía dưới · bấm để bỏ' : 'Thêm lên thanh mạch phía dưới'}">${inPlan ? '✓' : '+'}</button></div>`;
      }).join('') : '';
      return `<div class="pa4-sec ${sc}"><div class="pa4-sh" draggable="true" data-drag="un-sec" data-sec="${esc(s.sec)}" title="Kéo cả mục thả lên thanh mạch phía trên"><div class="pa4-sh-t" data-a="pa4-sec-toggle" data-v="${esc(s.sec)}"><span>${isOpen ? '▾' : '▸'}</span><span class="sec-tag ${sc}">${esc(s.sec)}</span><b>${esc(s.title)}</b></div><button type="button" class="pa4-add-ic${secAllIn ? ' on' : ''}" data-a="un-add-sec" data-v="${esc(s.sec)}" title="${secAllIn ? 'Cả mục đã có trên thanh mạch phía dưới · bấm để bỏ' : 'Thêm cả mục này lên thanh mạch phía dưới'}">${secAllIn ? '✓' : '+'}</button></div>${isOpen ? `<div class="pa4-items">${items}</div>` : ''}</div>`;
    }).join('');

    const visPrev = previewChs.filter((c) => String(c.num) === PA4.ch);
    const prevTree = visPrev.map((c) => {
      const rows = c.sections.map((s) => `<div class="qb-prev-row" data-q="${esc(noAcc('ch ' + c.num + ' ' + c.title + ' ' + s.sec + ' ' + s.title))}"><b>${esc(s.sec)}</b><span>${esc(s.title)}</span></div>`).join('');
      return `<div class="qb-preview-card" style="padding:10px"><div class="qb-preview-hd"><b>Ch.${esc(c.num)} · ${esc(c.title)}</b></div><div class="qb-preview-note">Chưa nạp gói câu hỏi trong demo v5+ (đã nạp đầy đủ Ch.14–15).</div><div class="qb-prev-list">${rows}</div></div>`;
    }).join('');

    return `<aside class="pa4-rail" aria-label="Chapter mở rộng bên trái">
      <div class="pa3-head" style="gap:6px">
        ${modeTabs}
        <button type="button" class="ib" style="width:24px;height:24px;font-size:12px;flex:none" data-a="pa4-mini-toggle" title="Thu gọn cột trái (L)">«</button>
      </div>
      <div class="pa4-search-bar"><input id="pa4q" placeholder="Lọc nhanh… (vd. line, quadratic, 15.2)" value="${esc(PA4.q)}" autocomplete="off"></div>
      <div class="pa4-chs">${chTabs}</div>
      <div class="pa4-tree">${liveTree}${prevTree}</div>
    </aside>`;
  }
  function topicStageHtml() {
    const liveChs = IDX.chapters.filter((c) => c.sections.some((s) => s.types && s.types.length));
    const liveChNums = new Set(liveChs.map((c) => String(c.num)));
    const previewChs = PREVIEW_CHAPTERS.filter((c) => !liveChNums.has(String(c.num)));
    const chCards = [
      `<button type="button" class="ch-card${QB.ch === 'all' ? ' on' : ''}" data-a="qb-ch" data-v="all"><div class="ch-card-top"><span>Tất cả</span><span class="ch-badge ready">${liveChs.length + previewChs.length} ch.</span></div><b>Xem tất cả chương</b><small>${liveChs.length} chương đã nạp đầy đủ câu hỏi</small></button>`,
    ].concat(liveChs.map((c) => {
      const secsN = c.sections.filter((s) => s.types && s.types.length);
      const typesN = secsN.reduce((a, s) => a + s.types.length, 0);
      return `<button type="button" class="ch-card${QB.ch === String(c.num) ? ' on' : ''}" draggable="true" data-drag="qb-chapter" data-ch="${esc(c.num)}" data-a="qb-ch" data-v="${esc(c.num)}" title="Bấm để xem mục · hoặc kéo cả Chapter thả lên thanh mạch dạy phía trên"><div class="ch-card-top"><span>Chapter ${esc(c.num)}</span><span class="ch-badge ready">Sẵn sàng</span></div><b>${esc(c.title)}</b><small>${secsN.length} mục · ${typesN} dạng bài</small></button>`;
    })).concat(previewChs.map((c) => `<button type="button" class="ch-card${QB.ch === String(c.num) ? ' on' : ''}" data-a="qb-ch" data-v="${esc(c.num)}"><div class="ch-card-top"><span>Chapter ${esc(c.num)}</span><span class="ch-badge soon">Xem trước</span></div><b>${esc(c.title)}</b><small>${c.sections.length} mục · đang cập nhật</small></button>`)).join('');

    const visSecs = SECS.filter((s) => s.types.length && (QB.ch === 'all' || String(s.chNum) === QB.ch));
    const liveCardsHtml = visSecs.map((s) => {
      const sc = secCls(s.sec);
      const chips = s.types.map((t) => {
        const mm = mastery(t.code), inp = S.plan.some((p) => p.code === t.code), flg = isFlagged(t.code);
        return `<button type="button" class="qb-chip${inp ? ' in' : ''}" draggable="true" data-drag="qb-skill" data-code="${esc(t.code)}" data-sec="${esc(s.sec)}" data-a="qb-pick" data-v="${esc(t.code)}" data-s="${esc(s.sec)}" data-q="${esc(noAcc(s.sec + ' ' + s.title + ' ' + t.t + ' ' + (t.tv || '')))}"><i class="dot ${mm.cls}"></i><span><b>${esc(t.t)}${flg ? ' 🚩' : ''}</b><small>${esc(t.tv || mm.label)}</small></span>${inp ? '<em>✓ có sẵn</em>' : `<span style="flex:0;color:var(--blue);font-weight:800">${QB.mode === 'detour' ? '⚡' : '+'}</span>`}</button>`;
      }).join('');
      return `<div class="qb-sec ${sc}"><div class="qb-sh" draggable="true" data-drag="qb-sec" data-sec="${esc(s.sec)}" title="Kéo cả mục này thả lên các hàng màu phía trên hoặc Mạch dạy"><span class="sec-tag ${sc}">${esc(s.sec)}</span><b>${esc(s.title)}</b><button type="button" class="qb-allbtn" data-a="qb-addsec" data-v="${esc(s.sec)}">+ Cả mục</button></div><div class="qb-chips">${chips}</div></div>`;
    }).join('');

    const visPrevChs = previewChs.filter((c) => QB.ch === 'all' || String(c.num) === QB.ch);
    const previewHtml = visPrevChs.map((c) => {
      const rows = c.sections.map((s) => `<div class="qb-prev-row" data-q="${esc(noAcc('ch ' + c.num + ' ' + c.title + ' ' + s.sec + ' ' + s.title))}"><b>${esc(s.sec)}</b><span>${esc(s.title)}</span></div>`).join('');
      return `<div class="qb-preview-card"><div class="qb-preview-hd"><b>Ch.${esc(c.num)} · ${esc(c.title)}</b><span class="ch-badge soon">${c.sections.length} mục</span></div><div class="qb-preview-note">Chưa nạp gói câu hỏi trong demo v5+ (đã nạp đầy đủ Ch.14–15).</div><div class="qb-prev-list">${rows}</div></div>`;
    }).join('');

    const insertLbl = S.stage === 'run' ? '+ Chèn sau câu đang dạy' : '+ Thêm vào mạch';
    const isPa3 = S.stage === 'run' && S.layoutMode === 3;
    const dockCls = isPa3 ? 'pa3-stage' + (S.pa3Mini ? ' mini' : '') : (QB.dock === 'left' ? 'dock-left' : 'dock-bottom') + (SIDE.open ? ' with-side' : '');
    const hdTitle = S.stage === 'run' ? (isPa3 ? '📚 Kho chủ đề — Kéo thả sang cột Mạch dạy bên trái' : '📚 Kho chủ đề — Kéo thả thẳng lên các hàng màu phía trên') : '📚 Chọn chủ đề — Kéo thả vào mạch dạy';
    const dockToggle = S.stage === 'run' && !isPa3
      ? `<div class="qb-mode" role="group" aria-label="Vị trí bảng"><button type="button" class="${QB.dock === 'bottom' ? 'on' : ''}" data-a="qb-dock" data-v="bottom" title="Mở rộng ở khoảng trống phía dưới thanh mạch dạy">⬇ Phía dưới</button><button type="button" class="${QB.dock === 'left' ? 'on' : ''}" data-a="qb-dock" data-v="left" title="Ghim kho chủ đề sang cạnh trái để vẫn nhìn thấy đề bài bên phải">⬅ Bên trái</button></div>`
      : '';
    return `<section class="topic-stage ${dockCls}" aria-label="Kho chủ đề">
      <div class="topic-head">
        <h2>${hdTitle}</h2>
        <input id="qbq" class="qb-search" placeholder="Lọc nhanh… (vd. line, quadratic, 15.2)" value="${esc(QB.q)}" autocomplete="off">
        <div class="qb-mode" role="group" aria-label="Chế độ bấm">
          <button type="button" class="${QB.mode === 'insert' ? 'on' : ''}" data-a="qb-mode" data-v="insert">${insertLbl}</button>
          <button type="button" class="${QB.mode === 'detour' ? 'on' : ''}" data-a="qb-mode" data-v="detour">⚡ Rẽ nhánh giảng ngay</button>
        </div>
        ${dockToggle}
        <span style="flex:1"></span>
        <button type="button" class="btn sm pri" data-a="board-close">Xong (Esc)</button>
      </div>
      <div class="ch-strip">${chCards}</div>
      <div class="qb-grid">${liveCardsHtml}${previewHtml || (!liveCardsHtml ? '<div class="empty">Chưa có mục nào.</div>' : '')}</div>
    </section>`;
  }
  let sumAnchorCode = '';
  const sumRowOf = (el) => {
    if (!el || !el.closest) return null;
    const tr = el.closest('tr.sum-sk-tr[data-row-code]');
    if (tr) return tr;
    const sub = el.closest('tr.sum-det-tr,tr.sum-bank-tr');
    let p = sub && sub.previousElementSibling;
    while (p && !(p.matches && p.matches('tr.sum-sk-tr[data-row-code]'))) p = p.previousElementSibling;
    return p || null;
  };
  function captureSumScroll() {
    const ovl = document.querySelector('.ovl');
    const sum = document.querySelector('.sum');
    const bp = document.querySelector('.sum-bp-grid');
    let anchorTop = null;
    if (ovl && sumAnchorCode) {
      const rows = ovl.querySelectorAll('tr.sum-sk-tr[data-row-code]');
      for (const r of rows) {
        if (r.dataset.rowCode === sumAnchorCode) { anchorTop = r.getBoundingClientRect().top; break; }
      }
    }
    return {
      ovlSc: ovl ? ovl.scrollTop : 0,
      sumSc: sum ? sum.scrollTop : 0,
      bpSc: bp ? bp.scrollTop : 0,
      anchorCode: anchorTop != null ? sumAnchorCode : '',
      anchorTop,
    };
  }
  function restoreSumScroll(snap) {
    sumAnchorCode = '';
    if (!snap) return;
    const nwOvl = document.querySelector('.ovl');
    const nwSum = document.querySelector('.sum');
    const nwBp = document.querySelector('.sum-bp-grid');
    if (nwOvl && snap.ovlSc) nwOvl.scrollTop = snap.ovlSc;
    if (nwOvl && snap.anchorCode) {
      const rows = nwOvl.querySelectorAll('tr.sum-sk-tr[data-row-code]');
      for (const r of rows) {
        if (r.dataset.rowCode === snap.anchorCode) {
          const dy = r.getBoundingClientRect().top - snap.anchorTop;
          if (Math.abs(dy) > 1) nwOvl.scrollTop = Math.max(0, nwOvl.scrollTop + dy);
          break;
        }
      }
    }
    if (nwSum && snap.sumSc) nwSum.scrollTop = snap.sumSc;
    if (nwBp && snap.bpSc) nwBp.scrollTop = snap.bpSc;
  }
  function renderPlanStage() {
    let overlay = '';
    if (S.panel === 'hw' || S.panel === 'review') overlay += `<aside class="fxp"><button class="ib xx" data-a="panel-x">✕</button>${S.panel === 'hw' ? panelHw() : panelReview()}</aside>`;
    if (SIDE.open || QB.open) overlay += `<div class="flow-backdrop" data-a="flow-bg"></div>${flowDrawerHtml()}${QB.open ? topicStageHtml() : ''}`;
    if (PAL.open) overlay += palOverlay();
    if (HELP) overlay += helpOverlay();
    if (showSum) overlay += sumHtml();
    const old = document.querySelector('.skgs'), sc = old ? old.scrollTop : 0;
    const oldQl = document.querySelector('.qb-qlist'), qlSc = oldQl ? oldQl.scrollTop : 0;
    const oldQg = document.querySelector('.qb-grid'), qgSc = oldQg ? oldQg.scrollTop : 0;
    const sumSnap = captureSumScroll();
    $('#app').className = 'wrap gv-outer' + scaleCls(S.uiScale);
    $('#app').innerHTML = `${planStageHtml()}${overlay}`;
    const nw = document.querySelector('.skgs'); if (nw) nw.scrollTop = sc;
    const nwQl = document.querySelector('.qb-qlist'); if (nwQl) nwQl.scrollTop = qlSc;
    const nwQg = document.querySelector('.qb-grid'); if (nwQg) nwQg.scrollTop = qgSc;
    restoreSumScroll(sumSnap);
    applySkFilter();
    applyQbFilter();
    syncStickyTop();
    if (EDIT_STU) { const si = $('#stuInp'); if (si) { si.focus(); si.select(); } }
    if (QB.open && qbJustOpened) { qbJustOpened = false; const qi = $('#qbq'); if (qi) qi.focus(); }
    if (PAL.open) { const i = $('#palq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  // ---------- kéo thả ----------
  const clearDnd = () => {
    document.body.classList.remove('is-dragging');
    document.querySelectorAll('.ov-b,.ov-a,.ov-l,.ov-r,.ov-end,.dragging').forEach((e) => e.classList.remove('ov-b', 'ov-a', 'ov-l', 'ov-r', 'ov-end', 'dragging'));
  };
  const dropIdx = (z, e) => {
    const dt = z.dataset.drop;
    if (dt === 'run-dot') { const r = z.getBoundingClientRect(), i = +z.dataset.i; return e.clientX < r.left + r.width / 2 ? i : i + 1; }
    if (dt === 'run-grp') {
      const r = z.getBoundingClientRect(), stk = !!z.closest('.rg-plan.stacked');
      return (stk ? e.clientY < r.top + r.height / 2 : e.clientX < r.left + r.width / 2) ? +z.dataset.start : +z.dataset.end;
    }
    if (dt === 'run-end') return S.plan.length;
    if (dt === 'upnext-end') return (S.upNext || []).length;
    if (dt === 'row' || dt === 'qb-row' || dt === 'un-row') { const r = z.getBoundingClientRect(), i = +z.dataset.i; return e.clientY < r.top + r.height / 2 ? i : i + 1; }
    return S.plan.length;
  };
  document.addEventListener('dragstart', (e) => {
    const el = e.target.closest && e.target.closest('[data-drag]');
    if (!el || ROLE !== 'gv') return;
    const dk = el.dataset.drag;
    if (S.stage !== 'plan' && S.layoutMode !== 3 && S.layoutMode !== 4 && !QB.open && !SIDE.open && !PLAN_OPEN && dk !== 'run-dot' && dk !== 'run-grp') return;
    DRAG = {
      k: dk, code: el.dataset.code, sec: el.dataset.sec, ch: el.dataset.ch,
      i: el.dataset.i !== undefined ? +el.dataset.i : -1,
      start: el.dataset.start !== undefined ? +el.dataset.start : -1,
      end: el.dataset.end !== undefined ? +el.dataset.end : -1,
    };
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', DRAG.code || DRAG.sec || DRAG.ch || String(DRAG.i)); } catch (x) { /* bỏ qua */ }
    el.classList.add('dragging');
    document.body.classList.add('is-dragging');
  });
  document.addEventListener('dragend', () => { DRAG = null; clearDnd(); });
  document.addEventListener('dragover', (e) => {
    if (!DRAG) return; const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return;
    if (z.dataset.drop === 'sum-hw') return;
    e.preventDefault(); document.querySelectorAll('.ov-b,.ov-a,.ov-l,.ov-r,.ov-end').forEach((x) => x.classList.remove('ov-b', 'ov-a', 'ov-l', 'ov-r', 'ov-end'));
    const dt = z.dataset.drop;
    if (dt === 'run-dot') { const r = z.getBoundingClientRect(); z.classList.add(e.clientX < r.left + r.width / 2 ? 'ov-l' : 'ov-r'); }
    else if (dt === 'run-grp') {
      const r = z.getBoundingClientRect(), stk = !!z.closest('.rg-plan.stacked');
      z.classList.add(stk ? (e.clientY < r.top + r.height / 2 ? 'ov-b' : 'ov-a') : (e.clientX < r.left + r.width / 2 ? 'ov-l' : 'ov-r'));
    }
    else if (dt === 'row' || dt === 'qb-row' || dt === 'un-row') { const r = z.getBoundingClientRect(); z.classList.add(e.clientY < r.top + r.height / 2 ? 'ov-b' : 'ov-a'); }
    else z.classList.add('ov-end');
  });
  document.addEventListener('drop', (e) => {
    if (!DRAG) return; const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return;
    if (z.dataset.drop === 'sum-hw') return;
    e.preventDefault(); let idx = dropIdx(z, e); const D = DRAG; DRAG = null; clearDnd();
    if (z.dataset.drop === 'un-row' || z.dataset.drop === 'upnext-end') {
      S.upNext = S.upNext || [];
      if (D.k === 'un-row') {
        if (D.i < 0 || D.i >= S.upNext.length) return;
        const [it] = S.upNext.splice(D.i, 1);
        if (D.i < idx) idx--;
        S.upNext.splice(Math.max(0, Math.min(S.upNext.length, idx)), 0, it);
      } else if (D.k === 'un-skill' || D.k === 'qb-skill') {
        addUpNext(D.code, D.sec, idx);
      } else if (D.k === 'un-sec' || D.k === 'qb-sec') {
        addSecUpNext(D.sec, idx);
      }
      save(); render(); return;
    }
    if (D.k === 'row' || D.k === 'qb-row' || D.k === 'run-dot') {
      if (D.i < 0 || D.i >= S.plan.length) return;
      const [it] = S.plan.splice(D.i, 1);
      if (D.i < idx) idx--;
      S.plan.splice(Math.max(0, Math.min(S.plan.length, idx)), 0, it);
    } else if (D.k === 'run-grp') {
      const cnt = D.end - D.start;
      if (cnt <= 0 || D.start < 0 || D.end > S.plan.length || (idx >= D.start && idx <= D.end)) return;
      const blk = S.plan.splice(D.start, cnt);
      if (D.start < idx) idx -= cnt;
      S.plan.splice(Math.max(0, Math.min(S.plan.length, idx)), 0, ...blk);
    } else if (D.k === 'skill' || D.k === 'qb-skill' || D.k === 'un-skill') {
      const exIdx = S.plan.findIndex((p) => p.code === D.code);
      if (exIdx >= 0) {
        const [it] = S.plan.splice(exIdx, 1);
        if (exIdx < idx) idx--;
        S.plan.splice(Math.max(0, Math.min(S.plan.length, idx)), 0, it);
      } else {
        addPlan(D.code, D.sec, 10, idx);
      }
    } else if (D.k === 'sec' || D.k === 'qb-sec' || D.k === 'un-sec') {
      const s = secMeta(D.sec);
      if (s) {
        const add = s.types.filter((t) => !S.plan.some((p) => p.code === t.code)).map((t) => ({ code: t.code, sec: s.sec, min: 8 }));
        S.plan.splice(Math.max(0, Math.min(S.plan.length, idx)), 0, ...add);
      }
    } else if (D.k === 'qb-chapter') {
      const ch = IDX.chapters.find((c) => String(c.num) === String(D.ch));
      if (ch) {
        const add = [];
        (ch.sections || []).forEach((s) => (s.types || []).forEach((t) => {
          if (!S.plan.some((p) => p.code === t.code) && !add.some((a) => a.code === t.code)) add.push({ code: t.code, sec: s.sec, min: 8 });
        }));
        S.plan.splice(Math.max(0, Math.min(S.plan.length, idx)), 0, ...add);
      }
    }
    syncPlanToTargetSlot(); save(); render();
  });

  // ---------- glass header & toolbar (v5+) ----------
  function syncStickyTop() {
    const app = $('#app'), hdr = $('.runbar-glass'), flow = $('.rg-plan-flow.picking'), root = document.documentElement;
    if (hdr) {
      const r = hdr.getBoundingClientRect();
      const dockBottom = flow ? Math.max(r.bottom, flow.getBoundingClientRect().bottom) : r.bottom;
      if (app) app.style.setProperty('--hdr-h', Math.ceil(r.height) + 'px');
      root.style.setProperty('--bar-h', Math.max(0, Math.ceil(r.bottom)) + 'px');
      root.style.setProperty('--dock-top', Math.max(0, Math.min(Math.ceil(dockBottom) + 4, Math.round(window.innerHeight * 0.48))) + 'px');
    } else {
      root.style.setProperty('--bar-h', '0px');
      root.style.setProperty('--dock-top', '0px');
    }
  }
  addEventListener('resize', syncStickyTop);
  addEventListener('scroll', syncStickyTop, { passive: true });

  function planGroups() {
    const groups = [];
    S.plan.forEach((p, k) => {
      const last = groups[groups.length - 1];
      if (last && last.sec === p.sec) last.items.push({ p, k });
      else groups.push({ sec: p.sec, items: [{ p, k }] });
    });
    return groups;
  }
  function planRowsInnerHtml(activeIdx) {
    const groups = planGroups();
    const grpHtml = groups.map((g) => {
      const sc = secCls(g.sec);
      const secT = (secMeta(g.sec) || {}).title || '';
      const dots = g.items.map(({ p, k }) => {
        const flg = isFlagged(p.code);
        return `<button class="rs${k === activeIdx ? ' on' : ''}${planDone(p) ? ' dn' : ''}${flg ? ' flagged' : ''}" draggable="true" data-drag="run-dot" data-drop="run-dot" data-i="${k}" data-a="run-go" data-v="${k}" title="${esc(p.sec)} · ${esc((TYPE[p.code] || {}).t || '')}${flg ? ' · 🚩 Cần ôn lại' : ''} (kéo để đổi thứ tự)">${k + 1}</button>`;
      }).join('');
      return `<div class="rgrp ${sc}" draggable="true" data-drag="run-grp" data-drop="run-grp" data-start="${g.items[0].k}" data-end="${g.items[g.items.length - 1].k + 1}"><span class="rgrp-tag">${esc(g.sec)}</span><span class="rgrp-title">${esc(secT)}</span><div class="rgrp-dots">${dots}</div></div>`;
    }).join('');
    const dropBar = QB.open || !S.plan.length
      ? '<div class="rg-drop-slot" data-drop="run-end">⬇ Kéo chương / mục / dạng bài từ bên dưới thả trực tiếp vào các hàng màu trên hoặc thả vào đây</div>'
      : '';
    const toggleBtn = `<button class="rg-mode-btn" style="margin-left:0" data-a="plan-rows-toggle" title="${S.planRows ? 'Thu các mục về cùng 1 hàng gọn' : 'Tách mỗi mục 14.x thành 1 hàng riêng để dễ nhìn'}">${S.planRows ? '▤ Gộp dòng' : '≡ Tách hàng'}</button>`;
    const actsGroup = `<div style="margin-left:auto;display:inline-flex;gap:5px;align-items:center">${toggleBtn}</div>`;
    return S.plan.length
      ? (S.planRows
        ? `<div class="rg-plan stacked">${grpHtml}${dropBar}<div class="rg-mode-row">${actsGroup}</div></div>`
        : `<div class="rg-plan">${grpHtml}${dropBar}${actsGroup}</div>`)
      : `<div class="rg-plan">${dropBar}${actsGroup}</div>`;
  }
  function runRibbonHtml(activeIdx) {
    const groups = planGroups();
    if (!groups.length) return '';
    const segs = groups.map((g) => {
      const sc = secCls(g.sec);
      const dn = g.items.every(({ p }) => planDone(p));
      const now = g.items.some(({ k }) => k === activeIdx);
      return `<span class="rg-rib-seg ${sc}${dn ? ' dn' : now ? ' now' : ''}" style="--n:${g.items.length}" title="${esc(g.sec)} · ${g.items.length} dạng"></span>`;
    }).join('');
    return `<div class="rg-ribbon" data-a="plan-drop-toggle" title="Bấm để xổ các hàng màu mạch dạy">${segs}</div>`;
  }
  function pa2FlowBarHtml() {
    if (!S.plan.length && !QB.open) return '';
    const i = S.plan.findIndex((it) => it.code === S.code);
    return `<div class="rg-plan-flow${QB.open ? ' picking' : ''}">${planRowsInnerHtml(i)}</div>`;
  }
  let pa4StripScrollEnd = false, pa4ScrollToCur = false;
  function syncPa4RailTo(sec, code, clearSearch) {
    const sm = secMeta(sec);
    if (sm && sm.chNum != null) PA4.ch = String(sm.chNum);
    if (sec) {
      S.pa4OpenSec = S.pa4OpenSec || {};
      S.pa4OpenSec[sec] = true;
    }
    if (clearSearch && PA4.q) PA4.q = '';
    if (PA4.tab === 'plan' && PA4.filter && PA4.filter !== 'all' && code) {
      const it = S.plan.find((p) => p.code === code);
      if (it) {
        const dn = planDone(it);
        if ((PA4.filter === 'todo' && dn) || (PA4.filter === 'done' && !dn)) PA4.filter = 'all';
      }
    }
    pa4ScrollToCur = true;
  }
  function pa4TopStripHtml(activeIdx) {
    const groups = planGroups();
    const stu = activeStudent(), sch = studentScheduleOf(stu), sum = buildSkillSummary(gvSnap(), sch);
    const grpHtml = groups.map((g) => {
      const sc = secCls(g.sec);
      const secT = (secMeta(g.sec) || {}).title || '';
      const dots = g.items.map(({ p, k }) => {
        const flg = isFlagged(p.code), info = skillPrepInfo(p.code, sum, stu, sch);
        const errTip = info.notes[0] ? ` · ⚠ ${info.notes[0]}` : '';
        return `<button class="rs${k === activeIdx ? ' on' : ''}${planDone(p) ? ' dn' : ''}${flg ? ' flagged' : ''}" draggable="true" data-drag="run-dot" data-drop="run-dot" data-i="${k}" data-a="run-go" data-v="${k}" title="${esc(p.sec)} · ${esc((TYPE[p.code] || {}).t || '')} (${esc(info.role.label)} · ${esc(info.badge)}${esc(errTip)})">${k + 1}</button>`;
      }).join('');
      return `<div class="rgrp ${sc}" draggable="true" data-drag="run-grp" data-drop="run-grp" data-start="${g.items[0].k}" data-end="${g.items[g.items.length - 1].k + 1}" title="${esc(g.sec)} · ${esc(secT)}"><span class="rgrp-tag" data-a="rgrp-go" data-v="${g.items[0].k}" title="Mở mục ${esc(g.sec)} ở cột bên trái">${esc(g.sec)}</span><div class="rgrp-dots">${dots}</div></div>`;
    }).join('');
    const lbl = `<span class="pa4-strip-lbl" title="Mạch bài giảng của buổi — bấm viên số hoặc tên mục để nhảy & đồng bộ cột bên trái">📋 Mạch (${activeIdx >= 0 ? (activeIdx + 1) + '/' : ''}${S.plan.length}):</span>`;
    return `<div class="pa4-strip${S.plan.length ? '' : ' is-empty'}" data-drop="run-end">${lbl}${grpHtml}<div class="pa4-strip-drop" data-drop="run-end">+ Thả vào mạch</div></div>`;
  }

  function runHeaderHtml(m, T) {
    const i = S.plan.findIndex((it) => it.code === S.code), it = S.plan[i];
    const hasDetour = !!(S.detourFrom && S.code !== S.detourFrom.code);
    const detourBtn = hasDetour ? `<button class="detour-btn" data-a="detour-back" title="Quay lại mạch chính đang dạy">↩ Quay lại #${S.detourFrom.idx + 1} (${esc(S.detourFrom.sec)})</button>` : '';
    const paceCtrls = it ? `<button class="pace-btn" data-a="plan-ext" title="Thêm 5 phút cho dạng này">+5p</button><button class="pace-btn${planDone(it) ? ' on' : ''}" data-a="plan-mark-done" title="Đánh dấu xong sớm dạng này">✓</button>` : '';
    const info = it
      ? `<span class="rnow">${i + 1}/${S.plan.length} · ${planElapsed(it.code).toFixed(0)}/${it.min}p</span>${paceCtrls}`
      : `${detourBtn}<button class="btn sm" data-a="run-add">+ KH</button>`;
    const flgOn = T ? isFlagged(T.code) : false;
    const curSc = secCls(S.sec);
    const titleTxt = T ? `${S.sec} · ${T.t}` : `${S.sec} ${m.title}`;
    const doneC = S.plan.filter(planDone).length;
    const mode = S.layoutMode || 4;
    const modeBtn = mode === 1
      ? `<button class="pick-btn${PLAN_OPEN ? ' on' : ''}" data-a="plan-drop-toggle" title="Xổ/thu các hàng màu mạch dạy (L)">📋 ${doneC}/${S.plan.length} ${PLAN_OPEN ? '▴' : '▾'}</button>`
      : mode === 2
        ? `<button class="pick-btn${SIDE.open ? ' on' : ''}" data-a="side-toggle" title="Mở danh sách chi tiết bên trái (L)">☰ ${doneC}/${S.plan.length}</button>`
        : mode === 3
          ? `<button class="pick-btn${!S.pa3Mini ? ' on' : ''}" data-a="pa3-mini-toggle" title="Thu gọn / mở rộng cột mạch trái (L)">☰ ${doneC}/${S.plan.length}</button>`
          : '';
    const prevIt = i > 0 ? S.plan[i - 1] : null;
    const prevLbl = prevIt ? `${prevIt.sec} · ${(TYPE[prevIt.code] || {}).t || prevIt.code}` : '';
    const nextIt = (i >= 0 && i < S.plan.length - 1) ? S.plan[i + 1] : (i < 0 && S.plan.length ? S.plan[0] : null);
    const nextLbl = nextIt ? `${nextIt.sec} · ${(TYPE[nextIt.code] || {}).t || nextIt.code}` : '';
    const pa4PrevBtn = `<button type="button" class="btn sm" data-a="plan-prev" ${prevIt ? '' : 'disabled'} title="${prevIt ? 'Quay lại bài trước trong mạch: ' + esc(prevLbl) : 'Đang ở bài đầu tiên của mạch'}">‹ Trước</button>`;
    const pa4NextBtn = `<button type="button" class="btn sm" data-a="plan-next" ${nextIt ? '' : 'disabled'} title="${nextIt ? 'Dạy bài tiếp theo trong mạch: ' + esc(nextLbl) : 'Chưa có bài tiếp theo trong mạch'}">Kế tiếp ›</button>`;
    const sessBadge = S.sessionPaused
      ? `<div class="sess-mini is-paused" title="Buổi học đang tạm dừng (đồng hồ đã dừng)"><span class="pause-dot">⏸</span><b id="st">${fmtClk(S.sess)}</b><span>·</span><b>${S.log.length}</b><span>câu</span></div>`
      : `<div class="sess-mini is-live" title="Đang ghi nhận buổi học chính thức từ ${esc(fmtClockTime(S.sessionStartedAt))}"><span class="rec-dot"></span><b id="st">${fmtClk(S.sess)}</b><span>·</span><b>${S.log.length}</b><span>câu</span></div>`;
    const pauseBtn = `<button type="button" class="btn sm btn-pause-live${S.sessionPaused ? ' is-paused' : ''}" data-a="session-pause" title="${S.sessionPaused ? 'Tiếp tục buổi học (bật lại đồng hồ)' : 'Tạm dừng buổi học (dừng đồng hồ)'}">${S.sessionPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}</button>`;
    const sessionCtrls = S.sessionLive
      ? `${sessBadge}${pauseBtn}<button class="btn pri sm" data-a="sum" title="Kết thúc buổi học chính thức &amp; mở Tổng kết buổi">⏹ Kết thúc</button>`
      : `<span class="sess-prep" title="Chế độ chuẩn bị / xem thử — chưa tính giờ và chưa ghi sổ buổi học">Chuẩn bị</span>${S.log.length ? `<button type="button" class="btn sm" data-a="sum" title="Xem lại Tổng kết buổi vừa ghi (${S.log.length} câu)">📋 ${S.log.length}</button>` : ''}<button type="button" class="btn-start-live" data-a="session-start" title="Bắt đầu ghi nhận buổi học chính thức (đặt đồng hồ về 00:00 và ghi sổ)">▶ Vào buổi</button>`;
    const subHtml = mode === 1 ? (PLAN_OPEN || QB.open ? planRowsInnerHtml(i) : runRibbonHtml(i)) : '';
    const pa4MiniNext = (mode === 4 && (S.pa4Mini || S.present) && nextIt)
      ? `<button type="button" class="btn sm" data-a="plan-next" title="Sang bài tiếp theo trong mạch: ${esc(nextLbl)}">Tiếp: ${esc(nextIt.sec)} ›</button>`
      : '';
    const rightCtrls = mode === 4
      ? sessionCtrls
      : `${info}<button class="pick-btn${QB.open ? ' on' : ''}" data-a="board-open" title="Mở kho chủ đề Ch.01–24 để kéo thả (B)">+ Chủ đề</button>${pa4PrevBtn}<button class="btn sm" data-a="plan-next" ${i >= 0 && i < S.plan.length - 1 ? '' : 'disabled'} title="${esc(titleTxt)}">Kế ›</button>${sessionCtrls}`;

    return `<header class="runbar-glass${QB.open ? ' picking' : ''}"${mode === 4 ? ' data-drop="run-end"' : ''}>
      <div class="rg-top">
        <button class="btn sm" data-a="to-plan" title="Quay lại Kế hoạch buổi">‹ KH</button>
        ${modeBtn}
        <button class="crumb-mini" data-a="pal" title="Bấm hoặc nhấn Ctrl+K để tìm nhanh dạng (hoặc dùng [ / ] để chuyển dạng)"><span class="sec-tag ${curSc}">${esc(S.sec)}</span><span class="cm-txt">${esc(T ? T.t : m.title)}</span></button>
        ${pa4MiniNext}
        ${T ? `<button class="flag-btn${flgOn ? ' on' : ''}" data-a="flag-toggle" title="${flgOn ? 'Đã đánh dấu cần ôn lại (M) · bấm để bỏ' : 'Đánh dấu dạng này cần ôn lại sau (M)'}">🚩${flgOn ? ' Ôn' : ''}</button>` : ''}
        <span class="sp"></span>
        ${rightCtrls}
      </div>
      ${subHtml}
    </header>`;
  }

  function toolbarHtml(T, pp) {
    const flgC = pendingFlags().length, dueC = dueList().length, revTot = flgC + dueC, calC = Object.keys(S.cal).length;
    const activeTools = S.adapt || S.sync || S.auto || S.present || (S.uiScale || 100) !== 100 || revTot > 0 || calC > 0;
    const isFileProto = location.protocol === 'file:';
    const mode = S.layoutMode || 4;
    const isFav = T ? S.fav.includes(T.code) : false;
    const scaleSw = `<div class="lay-sw" role="group" aria-label="Cỡ chữ hiển thị">${[100, 115, 130].map((sc) => `<button type="button" class="${(S.uiScale || 100) === sc ? 'on' : ''}" data-a="ui-scale" data-v="${sc}">${sc}%</button>`).join('')}</div>`;
    const pop = TOOLS_OPEN ? `<div class="tools-pop" role="menu">
      <button class="tp-item${S.present ? ' on' : ''}" data-a="present"><span>🎯</span><span class="tp-lbl">Chế độ chiếu</span><kbd>F</kbd></button>
      <div class="tp-row"><span>🔍 Cỡ chữ</span>${scaleSw}</div>
      ${T ? `<button class="tp-item${isFav ? ' on' : ''}" data-a="fav"><span>${isFav ? '★' : '☆'}</span><span class="tp-lbl">Yêu thích dạng này</span></button>` : ''}
      <label class="tp-item"><input type="checkbox" data-a="auto" ${S.auto ? 'checked' : ''}><span class="tp-lbl">Tự Next khi đúng</span></label>
      <label class="tp-item"><input type="checkbox" data-a="adapt" ${S.adapt ? 'checked' : ''}><span class="tp-lbl">Tự chọn câu kế</span></label>
      <div class="tp-sep"></div>
      <button class="tp-item${S.panel === 'exam' ? ' on' : ''}" data-a="panel" data-v="exam"><span>📝</span><span class="tp-lbl">Bài thi có đồng hồ</span></button>
      <button class="tp-item${S.sync ? ' on' : ''}" data-a="sync"><span>🖥</span><span class="tp-lbl">Màn hình học sinh</span>${S.sync ? `<span class="tp-badge">${Date.now() - HSINFO.seen < 4000 ? 'đã kết nối' : 'chờ…'}</span>` : ''}</button>
      ${S.sync ? `<label class="tp-item"><input type="checkbox" data-a="sharesol" ${S.shareSol ? 'checked' : ''}><span class="tp-lbl">Cho HS xem lời giải</span></label>` : ''}
      ${S.sync ? `<label class="tp-item"><input type="checkbox" data-a="followsync" ${S.followSync !== false ? 'checked' : ''}><span class="tp-lbl">GV chuyển tab kéo HS theo</span></label>` : ''}
      ${S.sync ? `<button class="tp-item" data-a="sync-pull"><span>📍</span><span class="tp-lbl">Kéo HS về bài đang dạy</span></button>` : ''}
      ${S.sync && isFileProto ? '<div class="tp-note">Mẹo: mở qua server http để đồng bộ 2 tab mượt nhất.</div>' : ''}
      <button class="tp-item${S.panel === 'calib' ? ' on' : ''}" data-a="panel" data-v="calib"><span>🎚</span><span class="tp-lbl">Hiệu chỉnh độ khó</span><span class="tp-badge">${calC}</span></button>
      <button class="tp-item${S.panel === 'review' ? ' on' : ''}" data-a="panel" data-v="review"><span>🚩</span><span class="tp-lbl">Cần ôn lại</span><span class="tp-badge">${revTot}</span></button>
      <div class="tp-sep"></div>
      <button class="tp-item" data-a="help"><span>⌨</span><span class="tp-lbl">Phím tắt</span><kbd>?</kbd></button>
    </div>` : '';
    return `<div class="toolbar-v5p">
      <div class="pane">
        <button class="pb${S.pane === 'learn' ? ' on' : ''}" data-a="pane" data-v="learn">Learn</button>
        <button class="pb${S.pane === 'we' ? ' on' : ''}" data-a="pane" data-v="we" title="Worked example">Ví dụ</button>
        <button class="pb${S.pane === 'practise' ? ' on' : ''}" data-a="pane" data-v="practise">Practise</button>
      </div>
      ${pp.tools}
      <div class="toolbar-tools">
        <button class="qbtn${S.panel === 'hw' ? ' on' : ''}" data-a="panel" data-v="hw">📚 BTVN (${S.hw.length})</button>
        ${S.sync ? `<button class="qbtn${S.followSync !== false ? ' on' : ''}" data-a="follow-sync-toggle" title="${S.followSync !== false ? 'Đang bật: GV chuyển tab/bài sẽ kéo màn hình HS theo (bấm để cho HS tự do chuyển tab)' : 'Đang tắt: HS tự do xem tab khác, không bị nhảy theo GV (bấm để bật lại)'}">${S.followSync !== false ? '🔗 Đồng bộ' : '🔓 Tự do'}</button>` : ''}
        <button class="qbtn${S.pad ? ' on' : ''}" data-a="pad" title="Phóng to toàn màn hình gồm Câu hỏi + Bảng nháp cho cả GV và HS (W)">✏️ Bảng nháp</button>
        <div class="tools-wrap">
          <button class="qbtn${TOOLS_OPEN || activeTools ? ' on' : ''}" data-a="tools-toggle" aria-expanded="${TOOLS_OPEN}" title="Công cụ & tùy chọn (Bài thi, Màn hình HS, Hiệu chỉnh, Cần ôn)">${activeTools ? '<i class="tp-dot"></i>' : ''}⚙️ Tùy chọn ▾</button>
          ${pop}
        </div>
      </div>
    </div>`;
  }

  // ---------- điều hướng ----------
  function touchRecent(code) { S.recent = [code].concat(S.recent.filter((c) => c !== code)).slice(0, 6); }
  function goTo(sec, code, pane) {
    finish();
    S.sec = sec;
    const m = secMeta(sec);
    S.code = code || (m.types[0] && m.types[0].code) || S.code;
    if (pane) S.pane = pane;
    if (S.detourFrom && (S.code === S.detourFrom.code || S.plan.some((p) => p.code === S.code))) S.detourFrom = null;
    syncPa4RailTo(sec, S.code, false);
    touchRecent(S.code);
    ensurePack(sec, () => { if (S.pane === 'practise') startQ(); else if (S.sessionLive) syncOut(); save(); render(); });
    if (S.sessionLive && (S.pane === 'learn' || S.pane === 'we')) syncOut();
    save(); render();
  }
  function pa4OpenQuestion(p, mode) {
    if (!p || !p.code) return;
    const sec = p.sec || (TYPE[p.code] || {}).sec || S.sec;
    finish();
    S.sec = sec;
    S.code = p.code;
    S.pane = 'practise';
    if (p.lv) S.level[p.code] = p.lv;
    if (S.detourFrom && (S.code === S.detourFrom.code || S.plan.some((x) => x.code === S.code))) S.detourFrom = null;
    touchRecent(S.code);
    ensurePack(sec, () => {
      const T = findT(sec, S.code);
      if (T) {
        const all = allQs(T);
        if (isCh15BeadFlow(T)) {
          const steps = ch15StepsOf(T);
          const inf = ch15StepInfoOfQ(T, S.code, p.qid, p.stepId, p.stepLbl);
          const si = (inf && inf.idx >= 0) ? inf.idx : (p.stepIdx >= 0 && p.stepIdx < steps.length ? p.stepIdx : ch15IdxOf(T, steps));
          if (mode === 'sim' && steps[si]) {
            const simQ = pickCh15StepQ(T, steps[si], { advance: true, skipCur: true, skipId: p.qid });
            if (simQ) { loadCh15Q(T, si, simQ); save(); render(); return; }
          } else {
            const targetQ = (p.qid && all.find((q) => q.id === p.qid)) || (steps[si] && pickCh15StepQ(T, steps[si], { advance: false })) || null;
            if (targetQ) {
              const tInf = ch15StepInfoOfQ(T, S.code, targetQ.id, p.stepId, p.stepLbl);
              const siOpen = (tInf && tInf.idx >= 0) ? tInf.idx : si;
              loadCh15Q(T, siOpen, targetQ); save(); render(); return;
            }
          }
        }
        let targetQ = null;
        if (mode === 'sim') {
          let pool = poolOf(T, p.lv || curLevel(T) || 'Medium');
          if (!pool.length) pool = all;
          const curId = cur && cur.q ? cur.q.id : '';
          const alt = pool.length > 1 ? pool.filter((q) => q.id !== curId) : pool;
          const pk = 'pa4|' + S.code + '|' + (p.lv || 'Medium');
          const idx = ((PREVIEW_POS[pk] || 0) + 1) % alt.length;
          PREVIEW_POS[pk] = idx;
          targetQ = alt[idx];
        } else {
          if (p.qid) targetQ = all.find((q) => q.id === p.qid) || null;
          if (!targetQ) {
            let pool = poolOf(T, p.lv || curLevel(T) || 'Medium');
            if (!pool.length) pool = all;
            if (pool.length) targetQ = pool[((+p.qn || 1) - 1) % pool.length];
          }
        }
        if (targetQ) {
          S.level[T.code] = lvOf(targetQ);
          if (S.padLayer === 'ans') S.padLayer = 'q';
          cur = mkCur(targetQ, 1, '');
          pushNewToHist();
          syncOut();
        } else {
          startQ();
        }
      }
      save(); render();
    });
    save(); render();
  }
  function pa4RegradePinnedQ(p, targetSt) {
    if (!p || !p.code) return;
    const toOk = targetSt === 'ok';
    const newNote = toOk ? '' : 'Đáp số đúng nhưng sai cách làm';
    const ssId = String(p.ssId || '');
    if (ssId.startsWith('log_') || !ssId) {
      const codeLogs = (S.log || []).filter((x) => x && x.code === p.code && !x.skipped && !x.unreached);
      const e = (p.attemptId && codeLogs.find((x) => x.attemptId === p.attemptId))
        || codeLogs[Math.max(0, (p.qn || 1) - 1)]
        || null;
      if (e) {
        e.ok = toOk;
        e.sol = false;
        e.diag = newNote;
        if (toOk) e.selfGraded = true;
        if (cur && cur.q && S.code === p.code && cur.q.id === e.id) {
          cur.ok = toOk;
          cur.badWork = !toOk;
          cur.diag = newNote;
          cur.fb = toOk ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: '⚠ Đáp số đúng nhưng sai cách làm.' };
        }
        (Q_HIST || []).forEach((h) => {
          if (h && h.code === p.code && h.qid === e.id) {
            h.ok = toOk;
            h.badWork = !toOk;
            h.diag = newNote;
            h.fb = toOk ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: '⚠ Đáp số đúng nhưng sai cách làm.' };
          }
        });
      }
    } else {
      const stu = activeStudent();
      const sch = stu ? studentScheduleOf(stu) : [];
      sch.forEach((it) => {
        if (!it || !it.done) return;
        (it.classwork || []).forEach((cw) => {
          if (cw && `${it.id}_${cw.id}` === ssId) {
            const q = (cw.qs || []).find((x) => (p.attemptId && x.attemptId === p.attemptId) || x.n === p.qn);
            if (q) {
              q.ok = toOk;
              q.note = newNote;
              cw.ok = (cw.qs || []).filter((x) => x.ok).length;
              cw.wrong = Math.max(0, (cw.qs || []).length - cw.ok);
              saveRoster();
            }
          }
        });
        (it.hwItems || []).forEach((hw) => {
          if (hw && `${it.id}_${hw.id}` === ssId) {
            const q = (hw.qs || []).find((x) => x.n === p.qn);
            if (q) {
              q.st = toOk ? 'ok' : 'bad';
              q.note = newNote;
              hw.status = (hw.qs || []).every((x) => x.st === 'ok') ? 'ok' : (hw.qs || []).some((x) => x.st === 'bad') ? 'bad' : 'todo';
              saveRoster();
            }
          }
        });
      });
    }
    if (isCh15Code(p.code) && p.stepId) {
      C15_STAT[p.code + '|' + p.stepId] = toOk ? 'done' : 'bad';
      if (!toOk) delete C15_READY_BANNER[p.code];
    }
    p.st = toOk ? 'ok' : 'bad';
    p.note = newNote;
    toast = toOk ? (`✓ Đã sửa Câu ${p.qn} thành Đúng`) : (`⚠ Đã đánh dấu Câu ${p.qn}: Sai cách làm`);
    save(); render(); syncOut();
  }
  function goDetour(sec, code, pane) {
    const idx = S.plan.findIndex((p) => p.code === S.code);
    if (S.stage === 'run' && idx >= 0 && code && code !== S.code && !S.plan.some((p) => p.code === code)) {
      S.detourFrom = { code: S.code, sec: S.sec, idx };
    }
    goTo(sec, code, pane);
  }
  function stepType(d) {
    const P = curP(); if (!P) return;
    const i = P.types.findIndex((t) => t.code === S.code), j = i + d;
    if (j >= 0 && j < P.types.length) { finish(); S.code = P.types[j].code; touchRecent(S.code); if (S.pane === 'practise') startQ(); }
  }

  function render() {
    if (padRO) { padRO.disconnect(); padRO = null; }
    if (ROLE === 'ph') { renderParent(); return; }
    if (ROLE === 'hs') { renderStudent(); return; }
    const m = secMeta(S.sec), P = curP();
    if (S.stage === 'plan' && !EX) { renderPlanStage(); return; }
    let head = '', toolbar = '', body = '';
    if (!P) {
      head = runHeaderHtml(m, null);
      body = `<div class="empty">${loadErr || 'Đang tải mục ' + esc(S.sec) + '…'}</div>`;
      if (!loadErr) ensurePack(S.sec, () => { if (S.pane === 'practise' && !cur) { if (!restoreQ()) startQ(); } render(); });
    } else {
      const T = curT();
      head = runHeaderHtml(m, T);
      const pp = S.pane === 'learn' ? { tools: '', body: learnHtml(T) } : S.pane === 'we' ? { tools: '', body: weHtml(T) } : practiseParts(T);
      body = pp.body;
      toolbar = toolbarHtml(T, pp);
    }
    if (S.pad && !EX && S.stage === 'run' && S.pane === 'practise' && cur) {
      $('#app').className = 'wrap sb-active';
      $('#app').innerHTML = scratchStudioHtml(false);
      syncStickyTop();
      mountPad();
      afterAnswer();
      return;
    }
    let overlay = '';
    const presentOn = !!S.present;
    const mode = S.layoutMode || 4;
    const doneC = S.plan.filter(planDone).length;
    if (!EX && mode === 4) {
      overlay += pa4RailHtml();
    } else if (!EX && mode === 3) {
      overlay += pa3RailHtml();
      if (QB.open) overlay += topicStageHtml();
    } else {
      if (!EX && !SIDE.open && !presentOn) overlay += `<button type="button" class="flow-edge-tab" data-a="side-toggle" title="Xổ Mạch buổi dạy bên trái (L)">📋 Mạch dạy (${doneC}/${S.plan.length})</button>`;
      if (!EX && SIDE.open) overlay += `<div class="flow-backdrop" data-a="flow-bg"></div>${flowDrawerHtml()}`;
      if (!EX && QB.open) overlay += topicStageHtml();
    }
    if (S.panel) overlay += `<aside class="fxp"><button class="ib xx" data-a="panel-x">✕</button>${S.panel === 'hw' ? panelHw() : S.panel === 'calib' ? panelCalib() : S.panel === 'review' ? panelReview() : panelExam()}</aside>`;
    if (PAL.open) overlay += palOverlay();
    if (HELP) overlay += helpOverlay();
    if (showSum) overlay += sumHtml();
    const oldRp = document.querySelector('.rg-plan'), rpSc = oldRp ? oldRp.scrollTop : 0;
    const oldQl = document.querySelector('.qb-qlist'), qlSc = oldQl ? oldQl.scrollTop : 0;
    const oldQg = document.querySelector('.qb-grid'), qgSc = oldQg ? oldQg.scrollTop : 0;
    const oldPt = document.querySelector('.pa4-tree'), ptSc = oldPt ? oldPt.scrollTop : 0;
    const oldPl = document.querySelector('.pa4-plist'), plSc = oldPl ? oldPl.scrollTop : 0;
    const oldUl = document.querySelector('.un-list'), ulSc = oldUl ? oldUl.scrollTop : 0;
    const oldPs = document.querySelector('.pa4-strip'), psSc = oldPs ? oldPs.scrollLeft : 0;
    const sumSnap = captureSumScroll();
    const flowBar = mode === 2 ? pa2FlowBarHtml() : '';
    const pa4Strip = (!EX && !presentOn && mode === 4) ? pa4TopStripHtml(S.plan.findIndex((it) => it.code === S.code)) : '';
    const main = EX ? examHtml() : `${head}${flowBar}${toolbar}${body}${pa4Strip}`;
    $('#app').className = 'wrap in-run' + (presentOn ? ' present' : '') + scaleCls(S.uiScale) + (EX ? ' examing' : '') + (!EX && mode === 4 ? (S.pa4Mini ? ' pa4-mini' : ' pa4-open') : !EX && mode === 3 ? (S.pa3Mini ? ' pa3-mini' : ' pa3-open') : !EX && QB.open && QB.dock === 'left' && !SIDE.open ? ' has-dock-left' : '');
    $('#app').innerHTML = `${presentOn ? '<button class="present-x" data-a="present">Thoát chiếu (F)</button>' : ''}${main}${overlay}`;
    const nwRp = document.querySelector('.rg-plan'); if (nwRp) nwRp.scrollTop = rpSc;
    const nwQl = document.querySelector('.qb-qlist'); if (nwQl) nwQl.scrollTop = qlSc;
    const nwQg = document.querySelector('.qb-grid'); if (nwQg) nwQg.scrollTop = qgSc;
    const nwPt = document.querySelector('.pa4-tree'); if (nwPt) nwPt.scrollTop = ptSc;
    const nwPl = document.querySelector('.pa4-plist'); if (nwPl) nwPl.scrollTop = plSc;
    const nwUl = document.querySelector('.un-list'); if (nwUl) nwUl.scrollTop = ulSc;
    const nwPs = document.querySelector('.pa4-strip');
    if (nwPs) nwPs.scrollLeft = psSc;
    restoreSumScroll(sumSnap);
    if (pa4ScrollToCur) {
      pa4ScrollToCur = false;
      const curEl = document.querySelector('.pa4-rail .pa4-item.now, .pa4-rail .pa4-pit.now');
      const box = curEl && curEl.closest('.pa4-tree, .pa4-plist');
      if (curEl && box) {
        const bRect = box.getBoundingClientRect(), eRect = curEl.getBoundingClientRect();
        if (eRect.top < bRect.top + 28 || eRect.bottom > bRect.bottom - 28) {
          box.scrollTop += (eRect.top - bRect.top) - Math.max(32, Math.round((bRect.height - eRect.height) / 3));
        }
      }
      if (nwPs) {
        const onDot = nwPs.querySelector('.rs.on');
        if (onDot) {
          const pr = nwPs.getBoundingClientRect(), dr = onDot.getBoundingClientRect();
          if (dr.left < pr.left + 12 || dr.right > pr.right - 12) nwPs.scrollLeft += (dr.left - pr.left) - Math.round(pr.width / 3);
        }
      }
    }
    if (pa4StripScrollEnd) { pa4StripScrollEnd = false; if (nwPs) nwPs.scrollLeft = nwPs.scrollWidth; }
    applyLayers();
    applyQbFilter();
    applyPa4Filter();
    syncStickyTop();
    if (QB.open && qbJustOpened) { qbJustOpened = false; const qi = $('#qbq'); if (qi) qi.focus(); }
    if (PAL.open) { const i = $('#palq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    afterAnswer();
  }

  // ---------- giao diện & Portal học sinh ----------
  const HS_HW_KEY = 'm3_v5plus_hs_hw_v1';
  const HS_SCH_KEY = 'm3_v5plus_schedule_v1';
  const hsHwStorageKey = () => HS_HW_KEY + '_' + hsStudentId();
  let HS = {
    _joined: false, sessionId: '', waitReason: '', waitPractice: false, q: null, pad: false, padBg: 'grid', padLayer: 'q', padAns: null, sbLayout: 'side', sbSplit: 40,
    tab: QSP.get('tab') || 'home', livePane: null, liveSec: '', liveCode: '', liveDg: '', liveLp: 0, liveLs: 1, liveWi: 0, liveWe: 1, liveFmSel: 0, liveFmVar: 0, liveWeQid: '', liveWeSol: true,
    livePlan: [], liveDetour: false, roadOpen: true, followSync: true,
    studySec: '14.2', studyCode: '', studyMode: 'learn', studyLp: {}, studyLs: {}, studyWi: {}, studyWe: {}, studyFmSel: {}, studyFmVar: {},
    hwOpen: null, hwAns: {}, schFilter: 'all', schDay: null, schForm: false,
    schOpen: null, schPrepOpen: null, prepOpen: false, schPin: null, schMode: 'month', calOffset: 0, skCh: 'all', skFilter: 'all', skSearch: '', skSel: null, skPin: null, qModal: null, qmSimSt: {}, etOpen: false, uiScale: 100,
    homeChSel: null, homeChFilter: 'all', revExpanded: false, planExpanded: false, planPick: null, schShowAll: false, backTab: 'home',
    liveView: null, livePracSec: '', livePracCode: '', livePracLv: 'Easy', livePracIdx: 0, livePracSt: {}, localPadQ: null,
  };
  try {
    const hwr = localStorage.getItem(hsHwStorageKey()) || (hsStudentId() === 'stu_phuc' ? localStorage.getItem(HS_HW_KEY) : '');
    if (hwr && ROLE === 'hs') HS.hwAns = JSON.parse(hwr) || {};
  } catch (e) { /* bỏ qua */ }
  function saveHsHw() { safeSetItem(hsHwStorageKey(), JSON.stringify(HS.hwAns || {})); }
  const isoLocal = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayOff = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const parseISO = (iso) => { const [y, m, da] = String(iso || '').split('-').map(Number); return new Date(y || 2026, (m || 1) - 1, da || 1, 12, 0, 0); };
  const viDayName = (iso) => ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][parseISO(iso).getDay()];
  const shortDay = (iso) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][parseISO(iso).getDay()];
  const fmtISO = (iso) => { const p = String(iso || '').split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : iso; };
  const fmtSec = (s) => s >= 60 ? `${Math.floor(s / 60)}p${String(s % 60).padStart(2, '0')}` : `${s}s`;
  const ENTRANCE_TEST = {
    title: 'Bài kiểm tra đầu vào · IGCSE 0580 Extended',
    date: '02/11/2026', dur: '45 phút', score: 21, total: 30, pct: 70, band: 'Khá · Mục tiêu A/A*',
    summary: 'Nền tảng hoàn thiện bình phương & trục số tốt; cần củng cố công thức bậc hai (a ≠ 1), chia bất phương trình cho số âm và miền nghiệm đồ thị.',
    topics: [
      { sec: '14.5', code: '14.5:CM', label: '14.5 Hoàn thiện bình phương', ok: 6, total: 6, pct: 100, lv: 'ok', note: 'Chắc dạng cơ bản a = 1' },
      { sec: '14.2', code: '14.2:SL', label: '14.2 Bất phương trình một ẩn', ok: 5, total: 6, pct: 83, lv: 'ok', note: 'Đọc trục số nhanh; lưu ý đổi chiều khi chia số âm' },
      { sec: '14.4', code: '14.4:FN', label: '14.4 Phân tích tam thức (a ≠ 1)', ok: 4, total: 6, pct: 67, lv: 'warn', note: 'Chưa học kỹ dạng hệ số a ≠ 1 & hệ số âm' },
      { sec: '14.6', code: '14.6:QN', label: '14.6 Công thức nghiệm (a < 0)', ok: 3, total: 6, pct: 50, lv: 'bad', note: 'Hay nhầm dấu −b, Δ khi c âm và chia 2a < 0' },
      { sec: '14.3', code: '14.3:SL', label: '14.3 Miền nghiệm trên mặt phẳng', ok: 3, total: 6, pct: 50, lv: 'bad', note: 'Chưa học sâu quy tắc đường biên đứt/liền — sẽ học buổi tới' },
    ],
  };
  function defaultSchedule(snap) {
    const pSecs = (snap && snap.planSecs) || [];
    const up0 = pSecs[0] || '14.3';
    const poolUp = ['14.4', '14.7', '14.3', '14.5', '14.6'].filter((x) => x !== up0);
    const up1 = pSecs.find((x) => x !== up0) || poolUp[0];
    const up2 = pSecs.find((x) => x !== up0 && x !== up1) || poolUp.find((x) => x !== up1) || '14.7';
    return [
      {
        id: 'sch_p1', dateISO: isoLocal(dayOff(-4)), time: '19:00–20:30', dur: '90 phút', secs: ['14.5', '14.6'],
        note: 'Hoàn thành công thức bậc hai & hằng đẳng thức', done: true, kind: 'class',
        classwork: [
          {
            id: 'cw_p1_1', code: '14.5:CM', sec: '14.5', qCount: 5, ok: 4, wrong: 1, mins: 12,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 95 },
              { n: 2, lv: 'Easy', ok: true, s: 110 },
              { n: 3, lv: 'Medium', ok: true, s: 150 },
              { n: 4, lv: 'Medium', ok: false, s: 225, note: 'Nhầm dấu hằng số (b/2)²' },
              { n: 5, lv: 'Hard', ok: true, s: 140 },
            ],
          },
          {
            id: 'cw_p1_2', code: '14.6:QF', sec: '14.6', qCount: 4, ok: 4, wrong: 0, mins: 10,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 120 },
              { n: 2, lv: 'Easy', ok: true, s: 135 },
              { n: 3, lv: 'Medium', ok: true, s: 165 },
              { n: 4, lv: 'Medium', ok: true, s: 180 },
            ],
          },
          {
            id: 'cw_p1_3', code: '14.6:QN', sec: '14.6', qCount: 5, ok: 2, wrong: 3, mins: 18,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 160 },
              { n: 2, lv: 'Medium', ok: false, s: 245, note: 'Quên chia 2a ở mẫu số' },
              { n: 3, lv: 'Medium', ok: false, s: 250, note: 'Tính sai Δ khi c < 0' },
              { n: 4, lv: 'Hard', ok: true, s: 215 },
              { n: 5, lv: 'Hard', ok: false, s: 210, note: 'Chưa rút căn trước khi chia' },
            ],
          },
        ],
        hwItems: [
          {
            id: 'hw_p1_1', label: 'BTVN 1 · 14.5:CM', code: '14.5:CM', sec: '14.5', title: 'Hoàn thiện bình phương (a = 1)', status: 'ok', mins: 9, note: 'Làm đủ 4/4 câu, đúng cả 4',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 115 }, { n: 2, lv: 'Easy', st: 'ok', s: 130 }, { n: 3, lv: 'Medium', st: 'ok', s: 145 }, { n: 4, lv: 'Medium', st: 'ok', s: 150 }],
          },
          {
            id: 'hw_p1_2', label: 'BTVN 2 · 14.6:QF', code: '14.6:QF', sec: '14.6', title: 'Công thức nghiệm (a > 0)', status: 'ok', mins: 11, note: 'Trình bày rõ, làm tròn đúng 3 s.f.',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 140 }, { n: 2, lv: 'Medium', st: 'ok', s: 160 }, { n: 3, lv: 'Medium', st: 'ok', s: 175 }, { n: 4, lv: 'Hard', st: 'ok', s: 185 }],
          },
          {
            id: 'hw_p1_3', label: 'BTVN 3 · 14.6:QN', code: '14.6:QN', sec: '14.6', title: 'Công thức nghiệm (a < 0)', status: 'bad', mins: 15, note: 'Đúng 2/4 câu · nhầm dấu −b & Δ',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 180 }, { n: 2, lv: 'Medium', st: 'bad', s: 250, note: 'Nhầm dấu −b khi b < 0' }, { n: 3, lv: 'Medium', st: 'ok', s: 210 }, { n: 4, lv: 'Hard', st: 'bad', s: 260, note: 'Sai dấu Δ khi c < 0' }],
          },
          {
            id: 'hw_p1_4', label: 'BTVN 4 · 14.6:HB', code: '14.6:HB', sec: '14.6', title: 'Phương trình quy về bậc hai ẩn', status: 'todo', mins: 0, note: 'Chưa nộp 4 câu',
            qs: [{ n: 1, lv: 'Medium', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 2, lv: 'Medium', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 3, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 4, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }],
          },
        ],
      },
      {
        id: 'sch_p2', dateISO: isoLocal(dayOff(-2)), time: '19:00–20:30', dur: '90 phút', secs: ['14.2'],
        note: 'Trục số & giải bất phương trình tuyến tính', done: true, kind: 'class',
        classwork: [
          {
            id: 'cw_p2_1', code: '14.2:NL', sec: '14.2', qCount: 5, ok: 5, wrong: 0, mins: 8,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 70 },
              { n: 2, lv: 'Easy', ok: true, s: 85 },
              { n: 3, lv: 'Medium', ok: true, s: 100 },
              { n: 4, lv: 'Medium', ok: true, s: 110 },
              { n: 5, lv: 'Hard', ok: true, s: 115 },
            ],
          },
          {
            id: 'cw_p2_2', code: '14.2:IL', sec: '14.2', qCount: 4, ok: 3, wrong: 1, mins: 11,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 130 },
              { n: 2, lv: 'Medium', ok: true, s: 165 },
              { n: 3, lv: 'Medium', ok: false, s: 195, note: 'Nhầm chấm tròn rỗng/đặc ở đầu mút' },
              { n: 4, lv: 'Hard', ok: true, s: 170 },
            ],
          },
          {
            id: 'cw_p2_3', code: '14.2:SL', sec: '14.2', qCount: 4, ok: 2, wrong: 2, mins: 14,
            qs: [
              { n: 1, lv: 'Easy', ok: true, s: 145 },
              { n: 2, lv: 'Medium', ok: false, s: 230, note: 'Quên đổi chiều dấu khi chia −3' },
              { n: 3, lv: 'Hard', ok: true, s: 225 },
              { n: 4, lv: 'Hard', ok: false, s: 240, note: 'Nhầm dấu chuyển vế' },
            ],
          },
        ],
        hwItems: [
          {
            id: 'hw_p2_1', label: 'BTVN 1 · 14.2:NL', code: '14.2:NL', sec: '14.2', title: 'Đọc & biểu diễn trục số 1 đầu', status: 'ok', mins: 6, note: 'Chính xác 100%',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 75 }, { n: 2, lv: 'Easy', st: 'ok', s: 85 }, { n: 3, lv: 'Medium', st: 'ok', s: 95 }, { n: 4, lv: 'Medium', st: 'ok', s: 105 }],
          },
          {
            id: 'hw_p2_2', label: 'BTVN 2 · 14.2:IL', code: '14.2:IL', sec: '14.2', title: 'Trục số kẹp hai đầu & liệt kê nguyên', status: 'ok', mins: 8, note: 'Phân biệt tốt < và ≤',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 105 }, { n: 2, lv: 'Medium', st: 'ok', s: 120 }, { n: 3, lv: 'Medium', st: 'ok', s: 125 }, { n: 4, lv: 'Hard', st: 'ok', s: 130 }],
          },
          {
            id: 'hw_p2_3', label: 'BTVN 3 · 14.2:SL', code: '14.2:SL', sec: '14.2', title: 'Giải bất phương trình 1 & 2 bước', status: 'bad', mins: 12, note: 'Sai 1 câu chia cho số âm',
            qs: [{ n: 1, lv: 'Easy', st: 'ok', s: 140 }, { n: 2, lv: 'Medium', st: 'ok', s: 165 }, { n: 3, lv: 'Medium', st: 'bad', s: 235, note: 'Quên đảo chiều dấu khi chia −3' }, { n: 4, lv: 'Hard', st: 'ok', s: 180 }],
          },
          {
            id: 'hw_p2_4', label: 'BTVN 4 · 14.2:FR', code: '14.2:FR', sec: '14.2', title: 'Bất phương trình chứa mẫu số', status: 'todo', mins: 0, note: 'Chưa làm',
            qs: [{ n: 1, lv: 'Medium', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 2, lv: 'Medium', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 3, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 4, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }],
          },
          {
            id: 'hw_p2_5', label: 'BTVN 5 · 14.2:DB', code: '14.2:DB', sec: '14.2', title: 'Bất phương trình kép', status: 'todo', mins: 0, note: 'Chưa làm',
            qs: [{ n: 1, lv: 'Medium', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 2, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }, { n: 3, lv: 'Hard', st: 'todo', s: 0, note: 'Chưa làm' }],
          },
        ],
      },
      { id: 'sch_u1', dateISO: isoLocal(dayOff(0)), time: '19:00–20:30', dur: '90 phút', secs: [up0], note: 'Luyện miền nghiệm & tô bóng đồ thị', done: false, kind: 'class' },
      { id: 'sch_u2', dateISO: isoLocal(dayOff(2)), time: '09:00–10:30', dur: '90 phút', secs: [up1], note: 'Phân tích đa thức bậc hai (a ≠ 1)', done: false, kind: 'class' },
      { id: 'sch_u3', dateISO: isoLocal(dayOff(5)), time: '19:00–20:30', dur: '90 phút', secs: [up2], note: 'Rút gọn & cộng trừ phân thức đại số', done: false, kind: 'class' },
    ];
  }
  function loadSchedule(snap) {
    const seed = defaultSchedule(snap);
    const todayISO = isoLocal(new Date());
    try {
      const raw = localStorage.getItem(HS_SCH_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          let dirty = false;
          if (arr.length && migrateScheduleList(arr)) dirty = true;
          const bySeed = {};
          seed.forEach((s) => { bySeed[s.id] = s; });
          arr.forEach((it) => {
            const ref = bySeed[it.id];
            if (ref) {
              if (!Array.isArray(it.classwork) && ref.classwork) { it.classwork = ref.classwork; dirty = true; }
              if (!Array.isArray(it.hwItems) && ref.hwItems) { it.hwItems = ref.hwItems; dirty = true; }
              if (Array.isArray(it.hwItems) && Array.isArray(ref.hwItems)) {
                const refHwMap = {};
                ref.hwItems.forEach((rh) => { refHwMap[rh.id] = rh; });
                it.hwItems.forEach((ih) => {
                  const rh = refHwMap[ih.id];
                  if (rh && !Array.isArray(ih.qs) && Array.isArray(rh.qs)) { ih.qs = rh.qs; dirty = true; }
                });
              }
            }
          });
          if (!arr.some((x) => x.dateISO === todayISO)) {
            const u1 = arr.find((x) => x.id === 'sch_u1' && !x.done);
            if (u1) { u1.dateISO = todayISO; dirty = true; }
          }
          if (dirty) try { localStorage.setItem(HS_SCH_KEY, JSON.stringify(arr)); } catch (e) { /* bỏ qua */ }
          return arr.slice().sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
        }
      }
    } catch (e) { /* bỏ qua */ }
    try { localStorage.setItem(HS_SCH_KEY, JSON.stringify(seed)); } catch (e) { /* bỏ qua */ }
    return seed;
  }
  function saveSchedule(list) { safeSetItem(HS_SCH_KEY, JSON.stringify(list || [])); }
  function hsRosterStudent() {
    const reqStu = hsStudentId();
    try {
      const raw = localStorage.getItem(ROSTER_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.list)) return o.list.find((x) => x.id === reqStu) || null;
      }
    } catch (e) { /* bỏ qua */ }
    const seed = defaultRosterSeed();
    return (seed && Array.isArray(seed.list) && seed.list.find((x) => x.id === reqStu)) || null;
  }
  function hsEntranceTestOf() {
    const hsStu = hsRosterStudent();
    return hsStu ? entranceTestFor(hsStu) : (hsStudentId() === 'stu_phuc' ? ENTRANCE_TEST : UNTESTED_ET);
  }
  function hsScheduleOf(snap) {
    const hsStu = hsRosterStudent();
    if (hsStu && hsStu.id !== 'stu_phuc') {
      const arr = Array.isArray(hsStu.schedule) ? hsStu.schedule : [];
      return arr.slice().sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
    }
    return loadSchedule(snap);
  }
  function saveHsScheduleOf(list) {
    const reqStu = hsStudentId();
    if (reqStu && reqStu !== 'stu_phuc') {
      try {
        const raw = localStorage.getItem(ROSTER_KEY);
        if (raw) {
          const o = JSON.parse(raw);
          const stu = o && Array.isArray(o.list) && o.list.find((x) => x.id === reqStu);
          if (stu) { stu.schedule = (list || []).slice(); safeSetItem(ROSTER_KEY, JSON.stringify(o)); }
          return;
        }
      } catch (e) { /* bỏ qua */ }
    }
    saveSchedule(list);
  }
  function syncHsHwToSchedule(hid, ok, hwMeta, opts) {
    if (!hid && !hwMeta) return;
    const snap = readTeacherSnap();
    const list = hsScheduleOf(snap);
    const doneSorted = list.filter((x) => x && x.done && Array.isArray(x.hwItems) && x.hwItems.length)
      .slice().sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
    if (!doneSorted.length) return;
    let targetHw = null, targetQ = null;
    const itemKey = hwMeta && hwMeta.assignmentItemId;
    if (itemKey) {
      for (const sess of doneSorted) {
        for (const hw of sess.hwItems) {
          const hit = (hw.qs || []).find((q) => q.assignmentItemId && q.assignmentItemId === itemKey);
          if (hit) { targetHw = hw; targetQ = hit; break; }
        }
        if (targetQ) break;
      }
    }
    if (!targetQ && hid) {
      for (const sess of doneSorted) {
        for (const hw of sess.hwItems) {
          const hit = (hw.qs || []).find((q) => q.qid && q.qid === hid);
          if (hit) { targetHw = hw; targetQ = hit; break; }
        }
        if (targetQ) break;
      }
    }
    if (!targetQ && hwMeta && hwMeta.code) {
      for (const sess of doneSorted) {
        const hw = sess.hwItems.find((h) => h.code === hwMeta.code && Array.isArray(h.qs) && h.qs.length);
        if (hw) {
          const legacyHit = hw.qs.find((q) => !q.qid && !q.assignmentItemId && q.st === 'todo');
          if (legacyHit) {
            targetHw = hw;
            targetQ = legacyHit;
            if (hid) targetQ.qid = hid;
            break;
          }
        }
      }
    }
    if (!targetHw || !targetQ) {
      if (ROLE === 'hs') HS._hwUnmatched = true;
      return;
    }
    targetQ.st = ok ? 'ok' : 'bad';
    targetQ.s = targetQ.s || 0;
    if (opts && opts.selfGraded) targetQ.selfGraded = true;
    targetQ.note = ok ? '' : 'HS làm chưa đúng';
    const qs = targetHw.qs || [];
    const totSec = qs.reduce((acc, x) => acc + (x.s || 0), 0);
    targetHw.mins = totSec ? Math.max(1, Math.round(totSec / 60)) : 0;
    targetHw.status = qs.every((x) => x.st === 'ok') ? 'ok' : qs.some((x) => x.st === 'bad') ? 'bad' : 'todo';
    saveHsScheduleOf(list);
  }
  function readTeacherSnap() {
    const reqStu = hsStudentId();
    const hsStu = hsRosterStudent();
    let o = null, rosterActiveId = '';
    try { const raw = localStorage.getItem(KEY); if (raw) o = JSON.parse(raw); } catch (e) { /* bỏ qua */ }
    try { const rRaw = localStorage.getItem(ROSTER_KEY); if (rRaw) { const ro = JSON.parse(rRaw); rosterActiveId = (ro && ro.activeId) || ''; } } catch (e) { /* bỏ qua */ }
    if (hsStu) {
      const oStuId = o && o.studentId ? o.studentId : rosterActiveId;
      const isLiveActive = !!(o && rosterActiveId === hsStu.id && (!oStuId || oStuId === hsStu.id));
      const src = isLiveActive ? o : hsStu;
      const phucSrc = hsStu.id === 'stu_phuc';
      return {
        studentId: hsStu.id,
        studentName: hsStu.name || src.studentName || 'Học sinh',
        teacherNote: hsStu.teacherNote || '',
        sessionStartedAt: +src.sessionStartedAt || 0,
        log: Array.isArray(src.log) ? src.log : [],
        prevHw: Array.isArray(src.prevHw) && src.prevHw.length ? src.prevHw : (phucSrc ? seedPrev() : []),
        hw: Array.isArray(src.hw) ? src.hw : [],
        flags: (src.flags && typeof src.flags === 'object') ? src.flags : {},
        plan: Array.isArray(src.plan) ? src.plan : [],
        manualDone: (src.manualDone && typeof src.manualDone === 'object') ? src.manualDone : {},
        planSecs: Array.isArray(src.plan) ? [...new Set(src.plan.map((p) => p && p.sec).filter(Boolean))] : [],
      };
    }
    const useKeyFallback = reqStu === 'stu_phuc' && o && (!o.studentId || o.studentId === 'stu_phuc');
    const srcO = useKeyFallback ? o : null;
    return {
      studentId: reqStu,
      studentName: (srcO && srcO.studentName) || (reqStu === 'stu_phuc' ? 'Phúc' : 'Học sinh'),
      sessionStartedAt: (srcO && +srcO.sessionStartedAt) || 0,
      log: (srcO && Array.isArray(srcO.log) && srcO.log) || [],
      prevHw: (srcO && Array.isArray(srcO.prevHw) && srcO.prevHw.length && srcO.prevHw) || (reqStu === 'stu_phuc' ? seedPrev() : []),
      hw: (srcO && Array.isArray(srcO.hw) && srcO.hw) || [],
      flags: (srcO && srcO.flags && typeof srcO.flags === 'object' && srcO.flags) || {},
      plan: (srcO && Array.isArray(srcO.plan)) ? srcO.plan : [],
      manualDone: (srcO && o.manualDone && typeof o.manualDone === 'object') ? o.manualDone : {},
      planSecs: (srcO && Array.isArray(srcO.plan) ? [...new Set(srcO.plan.map((p) => p && p.sec).filter(Boolean))] : []),
    };
  }
  function buildSkillSummary(snap, customSch) {
    const sch = Array.isArray(customSch) ? customSch : loadSchedule(snap);
    const liveSecs = SECS.filter((s) => s.types && s.types.length);
    const map = {};
    const all = [];
    const noteSet = {};
    const pushNote = (r, txt) => {
      if (!txt || txt === 'Chưa làm') return;
      const k = r.code + '|' + txt;
      if (!noteSet[k]) { noteSet[k] = 1; r.notes.push(txt); }
    };
    const tallyQ = (r, lv, st, s, note) => {
      const l = (lv === 'Easy' || lv === 'Medium' || lv === 'Hard') ? lv : 'Medium';
      if (st !== 'todo') {
        r.byLv[l].n++;
        if (st === 'ok') r.byLv[l].ok++;
        if (s > 0) r.totalSec += s;
      }
      if (st === 'bad' && note) pushNote(r, note);
    };
    liveSecs.forEach((s) => s.types.forEach((t) => {
      const flg = snap.flags && snap.flags[t.code];
      const rec = {
        code: t.code, sec: s.sec, secTitle: s.title, t: t.t, tv: t.tv || '',
        learned: false, n: 0, ok: 0, mins: 0, totalSec: 0,
        flagged: !!(flg && !flg.checked), flagNote: (flg && !flg.checked && flg.note) || '',
        prevWeak: false, pct: null, weak: false, needReview: false,
        sessions: [], notes: [],
        byLv: { Easy: { ok: 0, n: 0 }, Medium: { ok: 0, n: 0 }, Hard: { ok: 0, n: 0 } },
      };
      map[t.code] = rec;
      all.push(rec);
    }));

    const schHwDoneCodes = {};
    const archivedAttemptIds = new Set();
    const archivedStamps = new Set();
    sch.forEach((it) => {
      if (!it || !it.done) return;
      if (it.sessionStamp) archivedStamps.add(String(it.sessionStamp));
      const dLbl = fmtISO(it.dateISO);
      (it.classwork || []).forEach((cw) => {
        const r = cw && cw.code && map[cw.code];
        if (!r) return;
        const mSt = String(cw.id || '').match(/_(\d{10,})$/);
        if (mSt) archivedStamps.add(mSt[1]);
        r.learned = true;
        const cwN = cw.qCount || (cw.qs ? cw.qs.length : 0);
        const cwOk = cw.ok || 0;
        r.n += cwN;
        r.ok += cwOk;
        r.mins += cw.mins || 0;
        const qs = (cw.qs || []).map((q) => {
          if (q.attemptId) archivedAttemptIds.add(q.attemptId);
          const st = q.ok ? 'ok' : 'bad';
          tallyQ(r, q.lv, st, q.s || 0, q.note || '');
          return { n: q.n, lv: q.lv || 'Medium', st, s: q.s || 0, note: q.note || '', qid: q.qid || q.id || '', attemptId: q.attemptId || '', stepId: q.stepId || '', stepLbl: q.stepLbl || '' };
        });
        r.sessions.push({ id: `${it.id}_${cw.id}`, label: `Trên lớp · ${dLbl}`, ok: cwOk, n: cwN, mins: cw.mins || 0, qs });
      });
      (it.hwItems || []).forEach((hw) => {
        const r = hw && hw.code && map[hw.code];
        if (!r) return;
        const rawQs = hw.qs || [];
        const doneQs = rawQs.filter((q) => q.st === 'ok' || q.st === 'bad');
        if (!doneQs.length) return;
        schHwDoneCodes[hw.code] = true;
        r.learned = true;
        const okN = doneQs.filter((q) => q.st === 'ok').length;
        r.n += doneQs.length;
        r.ok += okN;
        r.mins += hw.mins || 0;
        const qs = rawQs.map((q) => {
          tallyQ(r, q.lv, q.st || 'todo', q.s || 0, q.note || '');
          return { n: q.n, lv: q.lv || 'Medium', st: q.st || 'todo', s: q.s || 0, note: q.note || '', qid: q.qid || q.id || '', attemptId: q.attemptId || '', stepId: q.stepId || '', stepLbl: q.stepLbl || '' };
        });
        r.sessions.push({ id: `${it.id}_${hw.id}`, label: `BTVN · ${dLbl}`, ok: okN, n: rawQs.length, mins: hw.mins || 0, qs });
      });
    });

    const logByCode = {};
    snap.log.forEach((e) => {
      const r = e && e.code && map[e.code];
      if (!r || e.skipped || e.unreached) return;
      if (e.attemptId && archivedAttemptIds.has(e.attemptId)) return;
      if (!e.attemptId && snap.sessionStartedAt && archivedStamps.has(String(snap.sessionStartedAt))) return;
      r.learned = true;
      r.n++;
      if (e.ok && !e.sol) r.ok++;
      if (e.dur) r.mins += Math.max(1, Math.round(e.dur / 60));
      const lv = (e.level === 'Easy' || e.level === 'Medium' || e.level === 'Hard') ? e.level : 'Medium';
      const isOk = !!(e.ok && !e.sol);
      const st = isOk ? 'ok' : 'bad';
      const sec = e.dur || 0;
      const arr = (logByCode[e.code] = logByCode[e.code] || []);
      const note = !isOk ? (e.diag || (e.sol ? 'Đã xem lời giải' : e.hints ? `Dùng ${e.hints} gợi ý` : 'Làm sai')) : (e.typoNote || '');
      arr.push({ n: arr.length + 1, lv, st, s: sec, note, qid: e.id || '', attemptId: e.attemptId || '', stepId: e.stepId || '', stepLbl: e.stepLbl || '' });
      tallyQ(r, lv, st, sec, note);
    });
    Object.entries(logByCode).forEach(([code, qs]) => {
      const r = map[code];
      const okN = qs.filter((q) => q.st === 'ok').length;
      const secSum = qs.reduce((acc, q) => acc + (q.s || 0), 0);
      r.sessions.push({ id: 'log_' + code, label: 'Trên lớp hôm nay', ok: okN, n: qs.length, mins: secSum ? Math.max(1, Math.round(secSum / 60)) : 0, qs });
    });

    if (snap.prevHw && snap.prevHw[0] && snap.prevHw[0].items) {
      const p0 = snap.prevHw[0];
      p0.items.forEach((it) => {
        const r = it && it.code && map[it.code];
        if (!r || schHwDoneCodes[it.code]) return;
        const doneN = it.done || 0, rightN = Math.min(doneN, it.right || 0), totN = Math.max(doneN, it.n || doneN);
        if (!doneN) return;
        if (weakItem(it)) r.prevWeak = true;
        r.learned = true;
        r.n += doneN;
        r.ok += rightN;
        const qs = [];
        for (let i = 1; i <= totN; i++) {
          const st = i <= rightN ? 'ok' : i <= doneN ? 'bad' : 'todo';
          const lv = i === 1 ? 'Easy' : i <= Math.ceil(totN / 2) ? 'Medium' : 'Hard';
          const sec = st === 'todo' ? 0 : (st === 'ok' ? 120 : 180);
          tallyQ(r, lv, st, sec, '');
          qs.push({ n: i, lv, st, s: sec, note: st === 'todo' ? 'Chưa làm' : '' });
        }
        if (qs.length) r.sessions.push({ id: 'prev_' + it.code, label: 'BTVN buổi trước', ok: rightN, n: totN, mins: 0, qs });
      });
    }

    Object.values(snap.flags || {}).forEach((f) => {
      if (f && f.code && !f.checked && map[f.code]) map[f.code].learned = true;
    });
    all.forEach((r) => {
      r.pct = r.n > 0 ? Math.round((r.ok * 100) / r.n) : null;
      if (r.prevWeak && r.n >= 4 && r.pct !== null && r.pct >= 80) r.prevWeak = false;
      r.weak = r.learned && ((r.pct !== null && r.pct < 70) || r.prevWeak);
      r.needReview = r.flagged || r.weak;
    });
    const learned = all.filter((r) => r.learned);
    const unlearned = all.filter((r) => !r.learned);
    const weak = all.filter((r) => r.weak);
    const review = all.filter((r) => r.needReview);
    const bySec = liveSecs.map((s) => {
      const items = s.types.map((t) => map[t.code]);
      return { sec: s.sec, title: s.title, tv: s.tv || '', items, learnedCount: items.filter((x) => x.learned).length, totalCount: items.length };
    });
    return { total: all.length, all, learned, unlearned, weak, review, bySec, map };
  }
  function hsNavHtml(snap, skSum) {
    const hasLive = !!(HS.livePane || HS.q);
    const liveBadge = hasLive ? '<span class="hs-cnt">Live</span>' : '';
    const hwBadge = snap.hw.length ? `<span class="hs-cnt">${snap.hw.length}</span>` : '';
    const stCls = hasLive ? 'live' : 'home';
    const stTxt = hasLive ? 'Đang học' : 'Tự ôn';
    const scaleBtn = `<button type="button" class="hs-qbtn" data-a="hs-ui-scale" title="Phóng to/thu nhỏ chữ hiển thị">🔍 ${HS.uiScale || 100}%</button>`;
    const padBtn = HS.q ? `<button type="button" class="sb-launch-btn" data-a="hs-pad" title="Phóng to Câu hỏi + Bảng nháp để viết và đồng bộ với giáo viên">Bảng nháp</button>` : '';
    const isSub = HS.tab === 'study' || HS.tab === 'skills';
    const homeOn = HS.tab === 'home' || (isSub && HS.backTab !== 'schedule');
    const schOn = HS.tab === 'schedule' || (isSub && HS.backTab === 'schedule');
    return `<nav class="hs-nav" aria-label="Portal học sinh">
      <div class="hs-brand"><span>${esc(snap.studentName)}</span><span class="hs-st ${stCls}"><span class="hs-dot ${hasLive ? 'live' : 'mut'}"></span>${stTxt}</span></div>
      <div class="hs-tabs" role="tablist">
        <button type="button" class="hs-tab${homeOn ? ' on' : ''}" data-a="hs-tab" data-v="home">Tổng quan</button>
        <button type="button" class="hs-tab${schOn ? ' on' : ''}" data-a="hs-tab" data-v="schedule">Lịch &amp; BTVN${hwBadge}</button>
        <button type="button" class="hs-tab${HS.tab === 'live' ? ' on' : ''}" data-a="hs-tab" data-v="live">Vào buổi${liveBadge}</button>
      </div>
      <div class="hs-row-acts" style="margin-left:auto">${scaleBtn}${padBtn}</div>
    </nav>`;
  }
  function hsLiveLearnWeHtml(mode, sec, code, pageIdx, stepK, isLive) {
    const sMeta = secMeta(sec) || SECS.find((s) => s.types.length);
    const useSec = sMeta ? sMeta.sec : '14.2';
    const P = window.M3P && window.M3P[useSec];
    if (!P) {
      ensurePack(useSec, () => { if (ROLE === 'hs') renderStudent(); });
      return `<div class="empty">Đang tải nội dung bài ${esc(useSec)}…</div>`;
    }
    const T = P.types.find((t) => t.code === code) || P.types[0];
    if (!T || !T.tabs || !T.tabs.length) return '<div class="empty">Chưa có nội dung bài giảng cho dạng này.</div>';
    const tabs = T.tabs;
    if (mode === 'we') {
      const wi = isLive ? Math.min(pageIdx || 0, tabs.length - 1) : Math.min(HS.studyWi[T.code] || 0, tabs.length - 1);
      const tb = tabs[wi], we = tb.we, n = we.st.length;
      const k = isLive ? Math.min(stepK || 1, Math.max(1, n)) : Math.min(HS.studyWe[T.code + '|' + wi] || 1, Math.max(1, n));
      const chips = tabs.length > 1 ? `<div class="learnbar">${tabs.map((x, i) => isLive
        ? `<span class="lv pg${i === wi ? ' on' : ''}" style="cursor:default">${x.l}</span>`
        : `<button type="button" class="lv pg${i === wi ? ' on' : ''}" data-a="hs-wi" data-v="${i}">${x.l}</button>`).join('')}</div>` : '';
      const banner = isLive
        ? `<div class="hs-live-banner"><span>🟢 Thầy/cô đang giảng trực tiếp · <b>Worked example · ${esc(useSec)} ${esc(T.t)}</b> (Mục ${wi + 1}/${tabs.length} · Bước ${k}/${n})</span></div>`
        : '';
      const bq = isLive && HS.liveWeQid ? allQs(T).find((x) => x.id === HS.liveWeQid) : null;
      const showSol = !isLive || HS.liveWeSol !== false;
      if (bq) {
        const bSteps = bq.steps || [], bk = isLive ? Math.min(stepK || 1, Math.max(1, bSteps.length)) : bSteps.length, bAns = bq.ans || esc((bq.keys || [])[0] || ''), bFig = bq.fig || bq.solFig || '';
        return `${banner}${chips}<div class="q"><div class="qh"><span class="chip we">Worked example</span><span>${esc(useSec)} · ${esc(T.t)}</span><span style="margin-left:auto;color:var(--mut)">${tb.l}</span></div>
          <div class="we-qtop${bFig ? '' : ' no-fig'}"><div class="we-qleft"><div class="prompt">${bq.p}</div>${(bq.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}</div>${bFig ? `<div class="qfig">${bFig}</div>` : ''}</div>
          ${showSol ? `<div class="we-sol"><div class="we-sol-hd"><b>💡 Lời giải (Solution)</b></div>${bSteps.length ? stepsHtml(bSteps, bk) : ''}${bk >= bSteps.length ? `<div class="fb ok" style="margin-top:8px">Đáp án: ${bAns}</div>` : ''}</div>` : ''}</div>`;
      }
      const { fms, vars, vi } = activeFmsOf(tb, T.code, wi, isLive ? HS.liveFmVar : (HS.studyFmVar && HS.studyFmVar[T.code + '|' + wi]));
      if (fms.length) {
        const fi = Math.min((isLive ? HS.liveFmSel : (HS.studyFmSel && HS.studyFmSel[T.code + '|' + wi])) || 0, fms.length - 1), f = fms[fi], figSvg = f.weFig || we.f;
        const fSteps = curatedFmSteps(f), fk = isLive ? Math.min(stepK || 3, fSteps.length) : fSteps.length;
        const ctrls = isLive ? '' : `<div class="acts" style="margin-top:12px"><button type="button" class="btn ok sm" data-a="hs-study-mode" data-v="learn">‹ Xem Learn lý thuyết</button></div>`;
        return `${banner}${chips}<div class="q"><div class="qh"><span class="chip we">Worked example</span><span>${esc(useSec)} · ${esc(T.t)}</span><span style="margin-left:auto;color:var(--mut)">${tb.l}</span></div>
          <div class="fm-we-bar">${fmVarsHtml(vars, vi, 'hs-fm-var', isLive)}${fmSegHtml(fms, fi, 'hs-fm-pick', isLive)}</div>
          <div class="we-qtop${figSvg ? '' : ' no-fig'}"><div class="we-qleft"><div class="prompt">${we.q}</div><div class="fm-focus-row" style="margin-top:6px"><span class="fm-focus-lbl">Key facts</span><span>${f.weNote}</span></div></div>${figSvg ? `<div class="svgfig" data-k="99" data-fm="${esc(f.key)}"><div class="fm-fig-badge">${esc(f.tag)} · ${f.eq}</div>${figSvg}</div>` : ''}</div>
          ${showSol ? `<div class="we-sol"><div class="we-sol-hd"><b>💡 Lời giải (Solution)</b></div>${stepsHtml(fSteps, fk)}${fk >= fSteps.length ? `<div class="fb ok" style="margin-top:8px">Đáp án: ${f.weAns || f.weCalc}</div>` : ''}</div>` : ''}${ctrls}</div>`;
      }
      const ctrls = isLive ? '' : `<div class="acts" style="margin-top:12px"><button type="button" class="btn sm" data-a="hs-we-prev" ${k <= 1 ? 'disabled' : ''}>‹ Bước trước</button><button type="button" class="btn sm pri" data-a="hs-we-next" ${k >= n ? 'disabled' : ''}>Bước tiếp ›</button><button type="button" class="btn sm" data-a="hs-we-all">Hiện hết</button><span class="sp"></span><button type="button" class="btn ok sm" data-a="hs-study-mode" data-v="learn">‹ Xem Learn lý thuyết</button></div>`;
      return `${banner}${chips}<div class="${we.f ? 'grid2' : ''}"><div class="q"><div class="qh"><span class="chip we">Worked example</span><span>${esc(useSec)} · ${esc(T.t)}</span><span style="margin-left:auto;color:var(--mut)">${tb.l}</span></div>
        ${tb.fm ? `<div class="fm-box">${tb.fm}</div>` : ''}<div class="prompt">${we.q}</div>${showSol ? stepsHtml(we.st, k) : ''}${ctrls}
        ${showSol && k >= n ? `<div class="fb ok" style="margin-top:10px">Đáp án: ${we.a}</div>` : ''}</div>${we.f ? `<div class="fig svgfig" data-k="${k}">${we.f}</div>` : ''}</div>`;
    }
    const p = isLive ? Math.min(pageIdx || 0, tabs.length - 1) : Math.min(HS.studyLp[T.code] || 0, tabs.length - 1);
    const tb = tabs[p], ki = tb.ki, n = ki.st.length;
    const k = isLive ? Math.min(stepK || 1, Math.max(1, n)) : Math.min(HS.studyLs[T.code + '|' + p] || 1, Math.max(1, n));
    const chips = tabs.length > 1 ? `<div class="learnbar">${tabs.map((x, i) => isLive
      ? `<span class="lv pg${i === p ? ' on' : ''}" style="cursor:default">${i + 1}. ${x.l}</span>`
      : `<button type="button" class="lv pg${i === p ? ' on' : ''}" data-a="hs-lp" data-v="${i}">${i + 1}. ${x.l}</button>`).join('')}</div>` : '';
    const banner = isLive
      ? `<div class="hs-live-banner"><span>🟢 Thầy/cô đang giảng trực tiếp · <b>Learn · ${esc(useSec)} ${esc(T.t)}</b> (Trang ${p + 1}/${tabs.length}${n > 1 ? ` · Bước ${k}/${n}` : ''})</span></div>`
      : '';
    const { fms: lfms, vars: lvars, vi: lvi } = activeFmsOf(tb, T.code, p, isLive ? HS.liveFmVar : (HS.studyFmVar && HS.studyFmVar[T.code + '|' + p]));
    if (lfms.length) {
      const fi = Math.min((isLive ? HS.liveFmSel : (HS.studyFmSel && HS.studyFmSel[T.code + '|' + p])) || 0, lfms.length - 1), f = lfms[fi], figSvg = f.fig || ki.f;
      const ctrls = isLive ? '' : `<div class="acts" style="margin-top:12px"><span class="sp"></span><button type="button" class="btn ok sm" data-a="hs-study-mode" data-v="we">Sang Worked example ›</button></div>`;
      return `${banner}${chips}<div class="${figSvg ? 'grid2' : ''}"><div class="q"><div class="qh"><span class="chip we">Learn</span><span>${esc(useSec)} · ${esc(T.t)}</span><span style="margin-left:auto;color:var(--mut)">${tb.l}</span></div>
        <div class="prompt">${ki.s}</div>
        <div class="fm-box">${fmVarsHtml(lvars, lvi, 'hs-fm-var', isLive)}${fmPickerHtml(lfms, fi, 'hs-fm-pick', isLive)}<div class="fm-focus"><div class="fm-focus-row"><span class="fm-focus-lbl">Key facts</span><span>${f.note}</span></div><div class="fm-focus-row"><span class="fm-focus-lbl">Formula</span><span class="fm-focus-eq">${f.calc}</span></div></div></div>${ctrls}</div>
        ${figSvg ? `<div class="fig svgfig" data-k="99" data-fm="${esc(f.key)}"><div class="fm-fig-badge">${esc(f.tag)} · ${f.eq}</div>${figSvg}</div>` : ''}</div>`;
    }
    const ctrls = isLive ? '' : `<div class="acts" style="margin-top:12px">${n > 1 ? `<button type="button" class="btn sm" data-a="hs-l-prev" ${k <= 1 ? 'disabled' : ''}>‹ Bước trước</button><button type="button" class="btn sm pri" data-a="hs-l-next" ${k >= n ? 'disabled' : ''}>Bước tiếp ›</button><button type="button" class="btn sm" data-a="hs-l-all">Hiện hết</button>` : ''}<span class="sp"></span><button type="button" class="btn ok sm" data-a="hs-study-mode" data-v="we">Sang Worked example ›</button></div>`;
    return `${banner}${chips}<div class="${ki.f ? 'grid2' : ''}"><div class="q"><div class="qh"><span class="chip we">Learn</span><span>${esc(useSec)} · ${esc(T.t)}</span><span style="margin-left:auto;color:var(--mut)">${tb.l}</span></div>
      <div class="prompt">${ki.s}</div>${tb.fm ? `<div class="fm-box">${tb.fm}</div>` : ''}${ki.e ? `<div class="prompt hint">${ki.e}</div>` : ''}${n ? stepsHtml(ki.st, k) : ''}${ctrls}</div>
      ${ki.f ? `<div class="fig svgfig" data-k="${k}">${ki.f}</div>` : ''}</div>`;
  }
  function hsPlanBeadsHtml(planItems, maxDefault) {
    const items = Array.isArray(planItems) ? planItems : [];
    if (!items.length) return '';
    const limit = maxDefault || 12;
    const cap = HS.planExpanded ? items.length : limit;
    const vis = items.slice(0, cap);
    const groups = [];
    vis.forEach((it, idx) => {
      const sec = it.sec || '';
      const last = groups[groups.length - 1];
      if (!last || last.sec !== sec) groups.push({ sec, list: [{ it, n: idx + 1 }] });
      else last.list.push({ it, n: idx + 1 });
    });
    const groupsHtml = groups.map((g) => {
      const secLabel = phSecName(g.sec);
      const dots = g.list.map(({ it, n }) => {
        const meta = TYPE[it.code] || {};
        const subTv = meta.tv || '';
        const isPick = HS.planPick === it.code;
        return `<div class="hs-pilw">
          <button type="button" class="hs-pb-dot${it.done ? ' done' : ''}${isPick ? ' pin' : ''}" data-a="hs-plan-pick" data-v="${esc(it.code)}" aria-label="${esc((it.sec ? it.sec + ' ' : '') + (it.title || it.code))}">${it.done ? '✓' : n}</button>
          <div class="hs-pill-pop" role="tooltip">
            <div class="hs-pop-hd"><span>${esc(it.sec)} · Dạng ${n}</span><span>${it.done ? 'Đã học ✓' : 'Chưa học'}</span></div>
            <div>${esc(it.title || meta.t || it.code)}</div>
            ${subTv ? `<div class="hs-pop-note" style="color:#cbd5e1">${esc(subTv)}</div>` : ''}
            <div class="hs-pop-hint">Bấm hạt để mở Learn / Ví dụ</div>
          </div>
        </div>`;
      }).join('');
      return `<div class="hs-pb-grp"><span class="hs-pb-sec" title="${esc(g.sec)} · ${esc(secLabel)}"><b>${esc(g.sec)}</b><span>${esc(secLabel)}</span></span><div class="hs-pb-dots">${dots}</div></div>`;
    }).join('');
    const more = items.length > limit
      ? `<button type="button" class="hs-plan-more" data-a="hs-plan-more">${HS.planExpanded ? 'Thu gọn ▴' : `+${items.length - cap} hạt nữa ▾`}</button>`
      : '';
    const pIdx = HS.planPick ? items.findIndex((x) => x.code === HS.planPick) : -1;
    let pinHtml = '';
    if (pIdx >= 0) {
      const picked = items[pIdx];
      const pMeta = TYPE[picked.code] || {};
      const pickedTv = pMeta.tv || '';
      pinHtml = `<div class="hs-plan-pin">
        <div class="hs-plan-pin-l"><span class="hs-pb-dot sm${picked.done ? ' done' : ''}">${picked.done ? '✓' : (pIdx + 1)}</span><span class="hs-code">${esc(picked.sec)}</span><b>${esc(picked.title || pMeta.t || picked.code)}</b>${pickedTv ? `<span class="hs-plan-pin-sub">· ${esc(pickedTv)}</span>` : ''}</div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn is-pri" data-a="hs-open-study" data-s="${esc(picked.sec)}" data-v="${esc(picked.code)}" data-m="learn">Learn</button>
          <button type="button" class="hs-qbtn" data-a="hs-open-study" data-s="${esc(picked.sec)}" data-v="${esc(picked.code)}" data-m="we">Ví dụ</button>
          <button type="button" class="hs-link mut" data-a="hs-plan-pick" data-v="">Đóng ×</button>
        </div>
      </div>`;
    }
    return `<div class="hs-plan-beads">${groupsHtml}${more}</div>${pinHtml}`;
  }
  function hsHwSectionHtml(snap) {
    const hwSecs = [...new Set(snap.hw.map((h) => h.sec).filter(Boolean))];
    hwSecs.forEach((sec) => { if (!(window.M3P && window.M3P[sec])) ensurePack(sec, () => { if (ROLE === 'hs') renderStudent(); }); });
    if (!snap.hw.length) {
      return '<div class="hint">Chưa có BTVN mới được giao. Em có thể xem lại phần <b>Cần xem lại</b> hoặc <b>Lộ trình 24 Chương</b> bên dưới.</div>';
    }
    const selHw = (HS.hwSel && snap.hw.find((h) => h.id === HS.hwSel)) || (HS.hwOpen && snap.hw.find((h) => h.id === HS.hwOpen)) || snap.hw[0];
    const beads = snap.hw.map((h, idx) => {
      const st = HS.hwAns[h.id] || {};
      const cls = st.ok ? ' ok' : (st.fb && st.fb.k === 'bad') ? ' bad' : '';
      const active = selHw && selHw.id === h.id ? ' on' : '';
      const stIc = st.ok ? ' ✓' : (st.fb && st.fb.k === 'bad') ? ' !' : '';
      const meta = TYPE[h.code] || {};
      return `<button type="button" class="hs-hw-bead${cls}${active}" data-a="hs-hw-select" data-v="${esc(h.id)}" title="${esc(h.sec)} · ${esc(meta.t || h.code)}">Bài ${idx + 1} · ${esc(h.sec)}${stIc}</button>`;
    }).join('');

    let activeCard = '';
    if (selHw) {
      const h = selHw, idx = snap.hw.indexOf(selHw);
      const T = findT(h.sec, h.code);
      const q = T ? allQs(T).find((x) => x.id === h.id) : null;
      const meta = TYPE[h.code] || {};
      if (!q) {
        activeCard = `<div class="hs-hw-card"><div><b>Bài ${idx + 1}</b> · <span class="hs-code">${esc(h.sec)}</span> ${esc(meta.t || '')}</div><div class="hint">Đang tải đề bài…</div></div>`;
      } else {
        const isOpen = HS.hwOpen === h.id;
        const st = HS.hwAns[h.id] || {};
        const m = q.mode || 'pair';
        const statusBadge = st.ok ? '<span class="hs-pill ok">Đã làm đúng</span>' : st.fb && st.fb.k === 'bad' ? '<span class="hs-pill warn">Thử lại</span>' : '';
        let workArea = '';
        if (isOpen) {
          if (m === 'mcq') {
            workArea = `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => {
              const cls = st.pick === o.id ? (o.correct ? 'ok' : 'bad') : '';
              const showWhy = st.pick === o.id && o.why;
              return `<div class="mcq-item"><button type="button" class="opt ${cls}" data-a="hs-hw-opt" data-hwid="${esc(h.id)}" data-v="${esc(o.id)}"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button>${showWhy ? `<div class="why">${o.why}</div>` : ''}</div>`;
            }).join('')}</div>`;
          } else if (m === 'open' || m === 'draw') {
            workArea = `<div class="selfbox">${m === 'draw' ? 'Làm trên giấy hoặc nháp rồi đối chiếu đáp án.' : 'Làm ra giấy rồi đối chiếu đáp án.'}</div><div class="acts"><button type="button" class="btn ok sm" data-a="hs-hw-self" data-hwid="${esc(h.id)}" data-v="ok">✓ Em làm đúng</button><button type="button" class="btn sm" data-a="hs-hw-self" data-hwid="${esc(h.id)}" data-v="sol">Xem đáp án</button></div>${st.showSol ? `<div class="fb ok">Đáp án: ${q.ans || '—'}</div>` : ''}`;
          } else {
            const vals = Array.isArray(st.vals) ? st.vals : [];
            const ins = hsMultiInputsHtml(q, vals, 'hwi', h.id);
            workArea = `<div class="ans">${ins}<button type="button" class="btn pri sm" data-a="hs-hw-chk" data-v="${esc(h.id)}">Kiểm tra</button></div>${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}`;
          }
        }
        activeCard = `<div class="hs-hw-card">
          <div class="hs-row-t"><b>Bài ${idx + 1}</b><span class="hs-code">${esc(h.sec)}</span><span>${esc(meta.t || '')}</span>${statusBadge}</div>
          <div class="hs-hw-prev">${q.p || ''}${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${q.fig ? `<div class="qfig" style="max-width:300px;margin-top:6px">${q.fig}</div>` : ''}</div>
          <div class="acts" style="gap:6px"><button type="button" class="hs-qbtn" data-a="hs-hw-open" data-v="${esc(h.id)}">${isOpen ? 'Thu gọn' : 'Làm bài này'}</button><button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(h.sec)}" data-v="${esc(h.code)}" data-m="learn">Learn</button><button type="button" class="hs-link mut" data-a="hs-open-study" data-s="${esc(h.sec)}" data-v="${esc(h.code)}" data-m="we">Ví dụ</button></div>
          ${workArea}
        </div>`;
      }
    }
    return `<div class="hs-hw-beads">${beads}</div>${activeCard}`;
  }
  function hsIsJunkDoneSess(it) {
    if (!it || !it.done) return false;
    const cwTot = (it.classwork || []).reduce((a, x) => a + (x.qCount || (x.qs ? x.qs.length : 0)), 0);
    const hwTot = (it.hwItems || []).reduce((a, h) => a + (h.qs || []).length, 0);
    return cwTot === 0 && hwTot === 0 && !String(it.teacherComment || '').trim();
  }
  function hsHomePortalHtml(snap, skSum) {
    const sum = skSum || buildSkillSummary(snap);
    const hsStu = hsRosterStudent() || { id: hsStudentId(), name: snap.studentName || 'Học sinh' };
    const sch = hsScheduleOf(snap);
    const todayISO = isoLocal(new Date());
    const nextCls = sch.find((it) => !it.done && it.dateISO >= todayISO) || sch.find((it) => !it.done);
    const doneSch = sch.filter((it) => it && it.done && !hsIsJunkDoneSess(it)).slice().sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
    const lastDone = doneSch[0] || null;
    const prev = snap.prevHw[0];

    const byCode = {};
    snap.log.forEach((e) => {
      if (!e || !e.code) return;
      const g = (byCode[e.code] = byCode[e.code] || { code: e.code, sec: e.sec || (TYPE[e.code] || {}).sec || '', n: 0, ok: 0 });
      g.n++;
      if (e.ok) g.ok++;
    });
    const todayList = Object.values(byCode);
    const rowHtml = (sec, code, title, sub, badgeCls, badgeTxt, dotCls) => `<div class="hs-row"><div class="hs-row-id"><span class="hs-dot ${dotCls}"></span><span class="hs-code">${esc(sec)}</span></div><div class="hs-row-m"><div class="hs-row-title">${esc(title)}</div><div class="hs-row-sub">${badgeTxt ? `<span class="hs-pill ${badgeCls}">${badgeTxt}</span>` : ''}${sub ? `<span class="hs-row-sub-txt">${esc(sub)}</span>` : ''}</div></div><div class="hs-row-acts"><button type="button" class="hs-qbtn is-pri" data-a="hs-open-study" data-s="${esc(sec)}" data-v="${esc(code)}" data-m="learn">Learn</button><button type="button" class="hs-qbtn" data-a="hs-open-study" data-s="${esc(sec)}" data-v="${esc(code)}" data-m="we">Ví dụ</button></div></div>`;

    const todayRows = todayList.map((it) => {
      const meta = TYPE[it.code] || {};
      const ok = it.ok === it.n;
      return rowHtml(it.sec, it.code, meta.t || it.code, meta.tv || '', ok ? 'ok' : 'warn', `${it.ok}/${it.n} đúng`, ok ? 'ok' : 'warn');
    }).join('');

    const flagItems = Object.values(snap.flags).filter((f) => f && !f.checked);
    const revSeen = new Set();
    const revList = [];
    flagItems.forEach((f) => { revSeen.add(f.code); revList.push({ code: f.code, sec: f.sec || (TYPE[f.code] || {}).sec || '', note: f.note || 'Giáo viên đánh dấu cần ôn lại', kind: 'flag' }); });
    if (prev && prev.items) prev.items.filter(weakItem).forEach((it) => {
      if (!revSeen.has(it.code)) {
        revSeen.add(it.code);
        const note = it.done > 0
          ? `Buổi trước đúng ${it.right}/${it.done} câu`
          : (it.n > 0 ? `Chưa làm BTVN buổi trước (${it.n} câu)` : 'Chưa luyện câu nào buổi trước');
        revList.push({ code: it.code, sec: it.sec, note, kind: 'weak' });
      }
    });
    const revCap = HS.revExpanded ? revList.length : 3;
    const revRows = revList.slice(0, revCap).map((r) => {
      const meta = TYPE[r.code] || {};
      return rowHtml(r.sec, r.code, meta.t || r.code, r.note, r.kind === 'flag' ? 'flag' : 'warn', r.kind === 'flag' ? 'GV nhắc ôn' : 'Cần ôn', r.kind === 'flag' ? 'bad' : 'warn');
    }).join('');
    const revMoreBtn = revList.length > 3
      ? `<div style="margin-top:8px"><button type="button" class="hs-link" data-a="hs-rev-more">${HS.revExpanded ? 'Thu gọn ▴' : `Xem thêm ${revList.length - 3} mục cần xem lại ▾`}</button></div>`
      : '';

    const nextStrip = nextCls ? (() => {
      const s0 = (nextCls.secs || [])[0] || '14.3', sm = secMeta(s0);
      const isToday = nextCls.dateISO === todayISO;
      const firstCode = sm && sm.types && sm.types[0] ? sm.types[0].code : '';
      const acts = isToday
        ? `<button type="button" class="hs-qbtn" data-a="hs-open-prep">Tài liệu chuẩn bị</button><button type="button" class="hs-join-btn" data-a="hs-tab" data-v="live">Vào buổi ›</button>`
        : `${firstCode ? `<button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(s0)}" data-v="${esc(firstCode)}" data-m="learn">Xem trước Learn</button>` : ''}<button type="button" class="hs-link mut" data-a="hs-tab" data-v="schedule">Lịch &amp; BTVN ›</button>`;
      return `<div class="hs-next-strip"><div class="hs-next-info"><span class="hs-dot ${isToday ? 'live' : 'blue'}"></span><span><b>${isToday ? 'Buổi hôm nay:' : 'Buổi tới:'}</b> ${isToday ? 'Hôm nay' : esc(viDayName(nextCls.dateISO))}, ${esc(fmtISO(nextCls.dateISO))} · ${esc(nextCls.time)}</span><span class="hs-code">${esc(s0)}</span><span>${esc(phCompactTopic(nextCls.secs || [], (sm && sm.title) || nextCls.note || ''))}</span></div><div class="hs-row-acts">${acts}</div></div>`;
    })() : '';

    const et = hsEntranceTestOf();
    const etTopicsHtml = (et.topics || []).map((t) => {
      const sk = sum.map[t.code];
      const action = sk && sk.learned
        ? `<button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(t.sec)}" data-v="${esc(t.code)}" data-m="learn">Learn</button>`
        : `<button type="button" class="hs-link mut" data-a="hs-go-skills" data-v="locked">Chưa học ›</button>`;
      return `<div class="hs-et-row">
        <div class="hs-et-top"><span><span class="hs-dot ${t.lv}"></span> ${esc(t.label)}</span><span>${t.ok}/${t.total} (${t.pct}%)</span></div>
        <div class="hs-et-bar"><i class="${t.lv}" style="width:${t.pct}%"></i></div>
        <div class="hs-et-foot"><span>${esc(t.note)}</span>${action}</div>
      </div>`;
    }).join('');

    const chSums = SYLLABUS24.map((ch) => ({ ch, m: chapterSummaryFor(ch, hsStu, sum) }));
    const chStarted = chSums.filter((x) => x.m.status !== 'todo').length;
    const chDone = chSums.filter((x) => x.m.status === 'done').length;
    const chRev = chSums.filter((x) => x.m.status === 'review').length;
    const chActive = Math.max(0, chStarted - chDone - chRev);
    const chTodo = SYLLABUS24.length - chStarted;

    const tNote = (hsStu && hsStu.teacherNote) || snap.teacherNote || (hsStudentId() === 'stu_phuc' ? 'Nền tảng tốt; cần nhắc đảo chiều dấu khi chia số âm và kiểm tra dấu Δ khi c < 0.' : '');
    const noteStrip = tNote ? `<div class="hs-note-strip"><b>📌 Lời dặn giáo viên:</b><span>${esc(tNote)}</span></div>` : '';

    const miniMeta = `<section class="hs-card hs-mini-meta-card">
      <div class="hs-mini-meta">
        <button type="button" class="hs-meta-btn" data-a="hs-et-toggle"><span class="hs-dot blue"></span><b>Đầu vào:</b> ${et.score != null ? `${et.score}/${et.total} (${et.pct}%)` : 'Chưa thi'}${et.topics && et.topics.length ? ` <span>${HS.etOpen ? '▴' : '▾'}</span>` : ''}</button>
        <span class="hs-meta-pill"><span class="hs-dot ok"></span><b>${chStarted}/24</b> chương (${sum.learned.length}/${sum.total} kỹ năng)</span>
        <span class="hs-meta-pill"><span class="hs-dot ${revList.length ? 'warn' : 'ok'}"></span><b>${revList.length}</b> mục cần xem</span>
        <span class="hs-meta-pill"><span class="hs-dot ${snap.hw.length ? 'blue' : 'mut'}"></span><b>${snap.hw.length}</b> câu BTVN</span>
      </div>
      ${HS.etOpen && et.topics && et.topics.length ? `<div class="hs-et-drop"><div class="hs-et-sum">${esc(et.summary)}</div><div class="hs-et-list">${etTopicsHtml}</div></div>` : ''}
    </section>`;

    // Card A: Nội dung hôm nay / sắp tới dưới dạng hạt GV assign
    const assignedPlan = hsPlanList(snap, nextCls);
    const isTodayNext = nextCls && nextCls.dateISO === todayISO;
    const planMatchesCls = !nextCls || !assignedPlan.length || assignedPlan.some((p) => (nextCls.secs || []).includes(p.sec));
    const cardPlanHtml = `<section class="hs-card">
      <div class="hs-card-h">
        <h2>${!planMatchesCls ? '🎯 Giáo án thầy/cô đang chuẩn bị' : (isTodayNext ? '🎯 Nội dung buổi hôm nay' : '📅 Nội dung buổi tới')}</h2>
        <button type="button" class="hs-link" data-a="hs-tab" data-v="schedule">Xem lịch tuần ›</button>
      </div>
      <div class="hs-row-sub" style="margin-bottom:8px">${!planMatchesCls ? 'Các dạng thầy/cô đang mở chuẩn bị' : (nextCls ? `${isTodayNext ? 'Hôm nay' : esc(viDayName(nextCls.dateISO))} (${esc(fmtISO(nextCls.dateISO))}) · ${esc(nextCls.time)}` : 'Các dạng giáo viên đã giao chuẩn bị')} · rê chuột hoặc bấm từng hạt để xem nhanh &amp; mở Learn:</div>
      ${hsPlanBeadsHtml(assignedPlan, 12) || '<div class="hint">Chưa có dạng bài được giao cho buổi tới.</div>'}
    </section>`;

    // Card B: Tóm tắt buổi trước + BTVN dạng hạt
    let lastDoneHtml = '';
    if (lastDone) {
      const cwList = lastDone.classwork || [];
      const cwOk = cwList.reduce((a, x) => a + (x.ok || 0), 0);
      const cwTot = cwList.reduce((a, x) => a + (x.qCount || 0), 0);
      const lastTitle = phCompactTopic(lastDone.secs || [], lastDone.note);
      const lastBalls = [];
      cwList.forEach((cw) => {
        (cw.qs || []).forEach((q) => {
          lastBalls.push(`<button type="button" class="hs-qball ${q.ok ? 'ok' : 'bad'}" data-a="hs-qm-open" data-sec="${esc(cw.sec)}" data-code="${esc(cw.code)}" data-st="${q.ok ? 'ok' : 'bad'}" data-lv="${esc(q.lv || 'Medium')}" data-qn="${q.n}" data-s="${q.s || 0}" data-lbl="${esc('Trên lớp · ' + fmtISO(lastDone.dateISO))}" data-note="${esc(q.note || '')}" data-qid="${esc(q.qid || '')}" title="${esc(cw.code)} · Câu ${q.n} (${q.ok ? 'Đúng' : 'Sai'}) — bấm xem chi tiết">${lastBalls.length + 1}</button>`);
        });
      });
      lastDoneHtml = `<div class="hs-last-box">
        <div class="hs-last-hd"><b>Buổi trước (${esc(fmtISO(lastDone.dateISO))}):</b><span>${esc(lastTitle)}</span>${cwTot ? `<span class="hs-pill ${cwOk * 2 >= cwTot ? 'ok' : 'warn'}">${cwOk}/${cwTot} đúng</span>` : ''}</div>
        ${lastBalls.length ? `<div class="hs-qballs" style="margin-top:6px">${lastBalls.slice(0, 14).join('')}${lastBalls.length > 14 ? `<button type="button" class="hs-link" data-a="hs-tab" data-v="schedule">+${lastBalls.length - 14} ›</button>` : ''}</div>` : ''}
      </div>`;
    } else if (prev && prev.items) {
      const prevSmall = prev.items.map((it) => {
        const meta = TYPE[it.code] || {};
        return `<span class="hs-meta-pill"><span class="hs-dot ${it.done && it.right === it.done ? 'ok' : 'warn'}"></span>${esc(it.sec)} ${esc(meta.t || it.code)}</span>`;
      }).join('');
      lastDoneHtml = `<div class="hs-last-box"><div class="hs-last-hd"><b>Buổi trước đã học</b></div><div class="hs-mini-meta" style="margin-top:6px">${prevSmall}</div></div>`;
    }
    const hwDueLbl = nextCls ? (nextCls.dateISO === todayISO ? 'trước buổi hôm nay' : `trước ${fmtISO(nextCls.dateISO)}`) : 'buổi tới';
    const cardHwHtml = `<section class="hs-card">
      <div class="hs-card-h">
        <h2>📝 Buổi trước &amp; BTVN (${snap.hw.length})</h2>
        <span class="hs-hw-due hs-tag warn">Hạn nộp: ${esc(hwDueLbl)}</span>
      </div>
      ${lastDoneHtml}
      <div class="hs-subh" style="margin-top:10px"><span>Bài tập về nhà hiện tại</span><button type="button" class="hs-link" data-a="hs-tab" data-v="schedule">Mở chi tiết ở Lịch ›</button></div>
      ${hsHwSectionHtml(snap)}
    </section>`;

    // Khối 3: Bảng tổng quan 24 Chapter (bấm chapter bất kỳ để xem kỹ năng + Learn/Ví dụ/Luyện ngay)
    const cf = HS.homeChFilter || 'all';
    const byNum = {};
    chSums.forEach((x) => { byNum[String(x.ch.num)] = x; });
    const colsHtml = PH_ROUTE_DOMAINS.map((col) => {
      const chRows = col.chs.map((n) => byNum[String(n)]).filter(Boolean).map(({ ch, m }) => {
        const dim = (cf === 'done' && m.status !== 'done')
          || (cf === 'active' && m.status !== 'active')
          || (cf === 'review' && m.status !== 'review')
          || (cf === 'todo' && m.status !== 'todo');
        const stCls = m.status === 'done' ? 'ok' : m.status === 'review' ? 'warn' : m.status === 'active' ? 'blue' : '';
        const stLbl = m.status === 'done' ? 'Đã học ✓' : m.status === 'review' ? 'Cần xem' : m.status === 'active' ? 'Đang học' : 'Chưa học';
        const isSel = HS.homeChSel != null && String(HS.homeChSel) === String(ch.num);
        return `<button type="button" class="hs-ch-item${m.status === 'todo' ? ' is-todo' : ''}${dim ? ' is-dim' : ''}${isSel ? ' on' : ''}" data-a="hs-home-ch" data-v="${esc(ch.num)}">
          <span class="hs-dot ${stCls || 'mut'}"></span>
          <span class="hs-ch-name"><b>Ch.${esc(ch.num)}</b> ${esc(ch.vi)}</span>
          <span class="hs-ch-st ${stCls}">${stLbl}</span>
        </button>`;
      }).join('');
      return `<div class="hs-ch-col"><div class="hs-ch-col-hd" style="--strand-c:${col.color}"><b>${esc(col.name)}</b></div><div class="hs-ch-list">${chRows}</div></div>`;
    }).join('');

    let chDetHtml = '';
    if (HS.homeChSel != null) {
      const selCh = SYLLABUS24.find((c) => String(c.num) === String(HS.homeChSel));
      if (selCh) {
        const bySecMap = {};
        sum.bySec.forEach((g) => { bySecMap[g.sec] = g; });
        const detRows = (selCh.secs || []).map((s) => {
          const g = bySecMap[s.sec];
          const items = (g && g.items) || [];
          const skRows = items.map((r) => {
            const stCls = r.flagged ? 'bad' : r.weak ? 'warn' : r.learned ? 'ok' : 'mut';
            const statTxt = r.pct !== null ? `${r.ok}/${r.n} (${r.pct}%)` : (r.learned ? 'Đã mở' : 'Chưa học');
            return `<div class="hs-ch-sk${r.learned ? '' : ' is-todo'}">
              <div class="hs-ch-sk-l">
                <span class="hs-dot ${stCls}"></span>
                <span class="hs-code">${esc(r.code)}</span>
                <div><b>${esc(r.t)}</b>${r.tv ? `<div class="hs-row-sub">${esc(r.tv)}</div>` : ''}</div>
              </div>
              <div class="hs-row-acts">
                <span class="hs-pill ${stCls === 'bad' ? 'flag' : stCls === 'warn' ? 'warn' : stCls === 'ok' ? 'ok' : ''}">${statTxt}</span>
                <button type="button" class="hs-qbtn is-pri" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="learn">Learn</button>
                <button type="button" class="hs-qbtn" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="we">Ví dụ</button>
                ${r.learned ? `<button type="button" class="hs-qbtn" data-a="hs-sk-prac" data-s="${esc(r.sec)}" data-v="${esc(r.code)}">Luyện ›</button>` : ''}
              </div>
            </div>`;
          }).join('');
          return `<div class="hs-ch-sec-blk"><div class="hs-ch-sec-hd"><span class="hs-code">${esc(s.sec)}</span><b>${esc(s.vi || s.title)}</b></div>${skRows || '<div class="hint">Chưa có kỹ năng trong mục này.</div>'}</div>`;
        }).join('');
        chDetHtml = `<div class="hs-ch-det">
          <div class="hs-ch-det-hd"><b>Chương ${esc(selCh.num)} · ${esc(selCh.vi)} (${esc(selCh.title)})</b><button type="button" class="hs-qbtn" data-a="hs-home-ch" data-v="${esc(selCh.num)}">Đóng ✕</button></div>
          ${detRows}
        </div>`;
      }
    }

    const chFilterBtns = [
      { id: 'all', lbl: `Tất cả (${SYLLABUS24.length})` },
      { id: 'done', lbl: `Đã học (${chDone})` },
      { id: 'active', lbl: `Đang học (${chActive})` },
      { id: 'review', lbl: `Cần xem (${chRev})` },
      { id: 'todo', lbl: `Chưa học (${chTodo})` },
    ].map((x) => `<button type="button" class="hs-tab${cf === x.id ? ' on' : ''}" data-a="hs-home-ch-filter" data-v="${x.id}">${x.lbl}</button>`).join('');

    const revCardHtml = (todayList.length || revList.length) ? `<section class="hs-card" style="margin-bottom:12px">
      ${todayList.length ? `<div class="hs-subh"><span>Vừa học hôm nay (${todayList.length})</span><small>Cập nhật trực tiếp</small></div><div class="hs-list" style="margin-bottom:10px">${todayRows}</div>` : ''}
      <div class="hs-card-h" style="margin-bottom:6px"><h2>🚩 Nội dung cần xem lại (${revList.length})</h2><small style="color:#64748b">Ưu tiên mở Learn / Ví dụ</small></div>
      <div class="hs-list">${revRows || '<div class="hint">Chưa có mục nào cần ôn lại.</div>'}</div>
      ${revMoreBtn}
    </section>` : '';

    const chMapCard = `<section class="hs-card">
      <div class="hs-sch-head" style="margin-bottom:10px">
        <div>
          <h2>📚 Bảng tổng quan 24 Chapter</h2>
          <div class="hs-row-sub">Bấm vào từng Chapter để xem kỹ năng đã học, chưa học và mở Learn / Ví dụ / Luyện tập.</div>
        </div>
        <div class="hs-row-acts">
          <div class="hs-tabs">${chFilterBtns}</div>
          <button type="button" class="hs-qbtn" data-a="hs-go-skills" data-v="all">🔍 Tìm ${sum.total} kỹ năng ›</button>
        </div>
      </div>
      <div class="hs-ch-map">${colsHtml}</div>
      ${chDetHtml}
    </section>`;

    return `${nextStrip}${noteStrip}${miniMeta}<div class="hs-home-2col">${cardPlanHtml}${cardHwHtml}</div>${revCardHtml}${chMapCard}`;
  }
  const PREP_TIPS_MAP = {
    '1.1': 'Chuẩn bị: phân loại tập hợp số & đọc ký hiệu =, ≠, <, >, ≤, ≥, ≈',
    '1.2': 'Chuẩn bị: tìm bội, ước chung lớn nhất (HCF) & bội chung nhỏ nhất (LCM)',
    '1.3': 'Chuẩn bị: số nguyên tố, hợp số & phân tích thừa số nguyên tố',
    '1.4': 'Chuẩn bị: quy tắc cộng, trừ, nhân, chia số âm dương trên trục số',
    '1.5': 'Chuẩn bị: quy tắc nhân/chia/lũy thừa cùng cơ số & số mũ 0, mũ âm',
    '1.6': 'Chuẩn bị: thứ tự BIDMAS (ngoặc, lũy thừa, nhân/chia, cộng/trừ)',
    '2.1': 'Chuẩn bị: viết biểu thức đại số từ lời văn đúng thứ tự phép tính',
    '2.2': 'Chuẩn bị: thế số (đặc biệt số âm trong ngoặc) vào biểu thức nhiều bước',
    '2.3': 'Chuẩn bị: thu gọn hạng tử đồng dạng (cùng phần biến & số mũ)',
    '2.4': 'Chuẩn bị: nhân phá ngoặc đơn & rút gọn, chú ý dấu trừ trước ngoặc',
    '2.5': 'Chuẩn bị: luật số mũ đại số với đơn thức, nhân chia & lũy thừa bậc',
    '3.1': 'Chuẩn bị: góc kề bù, đối đỉnh, góc đồng vị, so le & trong cùng phía',
    '3.2': 'Chuẩn bị: tổng ba góc tam giác 180°, tam giác cân/đều & góc ngoài',
    '3.3': 'Chuẩn bị: tổng bốn góc tứ giác 360° & tính chất cạnh/góc đặc biệt',
    '3.4': 'Chuẩn bị: góc trong/ngoài đa giác n cạnh ((n−2)×180°), dây cung & tiếp tuyến',
    '4.1': 'Chuẩn bị: phân biệt dữ liệu rời rạc, liên tục, bảng kiểm đếm & mẫu thu thập',
    '4.2': 'Chuẩn bị: lập bảng tần số ghép nhóm & bảng hai chiều từ số liệu thô',
    '4.3': 'Chuẩn bị: đọc & dựng biểu đồ tranh, cột, tròn & biểu đồ thân–lá',
    '5.1': 'Chuẩn bị: tìm mẫu chung & chia tử mẫu cho ước chung để rút gọn tối giản',
    '5.2': 'Chuẩn bị: đổi hỗn số sang phân số trước khi nhân/chia/cộng/trừ & BIDMAS',
    '5.3': 'Chuẩn bị: quy đổi phân số ↔ thập phân ↔ % & tính % của một lượng',
    '5.4': 'Chuẩn bị: dạng chuẩn A × 10ⁿ (1 ≤ A < 10) & đếm bước dịch dấu phẩy',
    '6.1': 'Chuẩn bị: chuyển vế đổi dấu, nhân quy đồng mẫu cho PT bậc nhất một ẩn',
    '6.2': 'Chuẩn bị: tìm ước chung lớn nhất của hệ số và phần biến khi đặt nhân tử chung',
    '6.3': 'Chuẩn bị: thực hiện phép toán ngược tuần tự để cô lập biến cần tìm',
    '7.1': 'Chuẩn bị: công thức chu vi, diện tích đa giác, hình tròn & hình quạt',
    '7.2': 'Chuẩn bị: nhận diện mặt, cạnh, đỉnh & hình trải phẳng (net) của khối 3D',
    '7.3': 'Chuẩn bị: diện tích xung quanh, toàn phần & thể tích lăng trụ, trụ, chóp, cầu',
    '8.1': 'Chuẩn bị: thang xác suất [0, 1], tính P(A) & xác suất biến cố đối 1 − P(A)',
    '8.2': 'Chuẩn bị: tần suất thực nghiệm, số kết quả kỳ vọng n × P & bảng hai chiều',
    '8.3': 'Chuẩn bị: phân biệt biến cố xung khắc (cộng P) và độc lập (nhân P)',
    '9.1': 'Chuẩn bị: tìm hiệu bậc 1/bậc 2 của dãy số, số hạng tổng quát Uₙ & dãy đặc biệt',
    '9.2': 'Chuẩn bị: phân loại số hữu tỉ/vô tỉ & đổi số thập phân vô hạn tuần hoàn ra phân số',
    '9.3': 'Chuẩn bị: rút gọn căn thức √ab = √a·√b, nhân/chia & trục căn thức ở mẫu',
    '9.4': 'Chuẩn bị: ký hiệu ∈, ⊂, A′, A ∩ B, A ∪ B, n(A) trên tập hợp & Venn',
    '10.1': 'Chuẩn bị: lập bảng vẽ đường thẳng, tính hệ số góc m & đọc y = mx + c',
    '10.2': 'Chuẩn bị: viết PT đường thẳng qua 1–2 điểm, song song, vuông góc & trung điểm',
    '10.3': 'Chuẩn bị: khai triển tích hai hoặc ba nhị thức & hằng đẳng thức (a ± b)²',
    '10.4': 'Chuẩn bị: phân tích tam thức x² + bx + c & hiệu hai bình phương a² − b²',
    '10.5': 'Chuẩn bị: giải PT bậc hai monic bằng nhân tử (đủ 2 nghiệm, đừng chia cho x)',
    '11.1': 'Chuẩn bị: a² + b² = c² (huyền c dài nhất), tam giác cân & kiểm chứng vuông',
    '11.2': 'Chuẩn bị: tỉ số k giữa các cạnh tương ứng & tam giác đồng dạng lồng/cắt nhau',
    '11.3': 'Chuẩn bị: đối chiếu cạnh và góc tương ứng của hai hình bằng nhau',
    '11.4': 'Chuẩn bị: tỉ số diện tích k² và tỉ số thể tích k³ khi tỉ số cạnh là k',
    '12.1': 'Chuẩn bị: sắp xếp dãy tăng dần cho median, tính mean = Σx ÷ n & tổng nhóm',
    '12.2': 'Chuẩn bị: so sánh hai phân phối dựa trên độ lớn (trung bình) & độ ổn định (range)',
    '12.3': 'Chuẩn bị: nhân f·x khi tính mean bảng tần số & đọc đúng Key thân–lá',
    '12.4': 'Chuẩn bị: lấy trung điểm mỗi lớp nhân tần số để ước lượng mean dữ liệu ghép nhóm',
    '12.5': 'Chuẩn bị: chia dãy thành Q₁, Q₂, Q₃ & tính IQR = Q₃ − Q₁',
    '13.1': 'Chuẩn bị: nhớ bậc 10, 10², 10³ khi đổi đơn vị độ dài, diện tích & thể tích',
    '13.2': 'Chuẩn bị: giờ 24h, cộng trừ theo cơ số 60 phút & đọc đúng cột thời gian biểu',
    '13.3': 'Chuẩn bị: lấy ± nửa đơn vị làm tròn cho LB/UB; chọn đúng tổ hợp cho +, −, ×, ÷',
    '13.4': 'Chuẩn bị: kiểm tra tỉ lệ chia vạch trên hai trục của đồ thị quy đổi',
    '13.5': 'Chuẩn bị: nhân tỉ giá khi đổi ra ngoại tệ & chia tỉ giá khi đổi ngược về tiền gốc',
    '17.1': 'Chuẩn bị: tách giờ thường, giờ tăng ca (×1.5/×2) & tính hoa hồng cộng lương cứng',
    '17.2': 'Chuẩn bị: tính mức khấu trừ, thuế theo bậc lũy tiến & phân biệt mean/median/mode',
    '17.3': 'Chuẩn bị: xác định % giá mới, chiết khấu, lãi/lỗ trên giá vốn & tăng/giảm phần trăm',
    '17.4': 'Chuẩn bị: phân biệt lãi đơn I = Prt/100 và lãi kép P(1 + r/100)ⁿ',
    '17.5': 'Chuẩn bị: quy đổi giá ban đầu trước % tăng/giảm (Reverse %) & đọc đồ thị tăng trưởng',
    '18.1': 'Chuẩn bị: lập bảng giá trị parabol, xác định đỉnh, trục đối xứng & tính đối xứng',
    '18.2': 'Chuẩn bị: tiệm cận đồ thị nghịch đảo y = a/x & loại x = 0',
    '18.3': 'Chuẩn bị: kẻ đường phụ y = mx + c để tìm nghiệm PT từ đồ thị parabol cho sẵn',
    '18.4': 'Chuẩn bị: đọc tọa độ giao điểm đường cong – đường thẳng & kiểm nghiệm bằng đồ thị',
    '18.5': 'Chuẩn bị: nhận diện dáng đồ thị bậc ba, hàm mũ aˣ & dịch chuyển theo tham số',
    '18.6': 'Chuẩn bị: vẽ tiếp tuyến tại một điểm trên đường cong & tính độ dốc rise/run',
    '18.7': 'Chuẩn bị: quy tắc hạ mũ nxⁿ⁻¹ lấy đạo hàm, giải dy/dx = 0 tìm cực trị & loại đỉnh',
    '19.1': 'Chuẩn bị: đếm số trục đối xứng & bậc đối xứng quay của đa giác phẳng 2D',
    '19.2': 'Chuẩn bị: đếm mặt phẳng đối xứng & trục đối xứng quay của hình khối 3D',
    '19.3': 'Chuẩn bị: dây cung bằng nhau cách đều tâm & bán kính vuông góc tại tiếp điểm',
    '19.4': 'Chuẩn bị: góc ở tâm = 2 × góc nội tiếp, góc nửa đường tròn = 90° & tứ giác nội tiếp',
    '19.5': 'Chuẩn bị: góc giữa tiếp tuyến và dây cung bằng góc nội tiếp cùng chắn một cung',
    '20.1': 'Chuẩn bị: phân biệt độ rộng lớp (class width) để đọc & kiểm lại mean ghép nhóm',
    '20.2': 'Chuẩn bị: công thức mật độ tần số FD = Tần số ÷ Độ rộng lớp khi vẽ Histogram',
    '20.3': 'Chuẩn bị: cộng dồn tần số tại cận trên mỗi lớp để vẽ Ogive & đọc Q₁, Q₂, Q₃, bách phân vị',
    '14.1': 'Chuẩn bị: giải hệ phương trình bằng đồ thị, thế & cộng trừ',
    '14.2': 'Chuẩn bị: đổi chiều dấu khi nhân/chia số âm',
    '14.3': 'Chuẩn bị: quy tắc nét đứt (<, >) và nét liền (≤, ≥)',
    '14.4': 'Chuẩn bị: tách hạng tử bậc nhất khi a ≠ 1 & giải PT bằng phân tích nhân tử',
    '14.5': 'Chuẩn bị: công thức hoàn thiện bình phương a(x + p)² + q & tìm đỉnh',
    '14.6': 'Chuẩn bị: máy tính, công thức Δ = b² − 4ac & đặt ẩn phụ',
    '14.7': 'Chuẩn bị: phân tích tử & mẫu trước khi rút gọn',
    '16.1': 'Chuẩn bị: đọc tọa độ (x, y), phân loại tương quan & vẽ đường thẳng khớp nhất bằng thước',
    '21.1': 'Chuẩn bị: rút gọn tỉ số & đổi cùng đơn vị trước khi chia',
    '21.2': 'Chuẩn bị: đổi km/m sang cm & quy tắc tỉ số diện tích 1 : n²',
    '21.3': 'Chuẩn bị: tốc độ trung bình, đổi km/h ↔ m/s & công thức mật độ/áp suất',
    '21.4': 'Chuẩn bị: độ dốc đồ thị D–T là vận tốc & đoạn ngang là đứng yên',
    '21.5': 'Chuẩn bị: độ dốc v–t là gia tốc & diện tích dưới đồ thị là quãng đường',
    '21.6': 'Chuẩn bị: phân biệt y/x = k (thuận) và xy = k (nghịch)',
    '21.7': 'Chuẩn bị: tìm hằng số k từ y = kxⁿ hoặc y = k/xⁿ',
    '22.1': 'Chuẩn bị: lập công thức & thay số âm có ngoặc cẩn thận',
    '22.2': 'Chuẩn bị: dịch đề lời văn ra phương trình bậc nhất',
    '22.3': 'Chuẩn bị: lập phương trình bậc hai từ số/hình học & loại nghiệm vô lý',
    '22.4': 'Chuẩn bị: đổi chủ thể bằng phép ngược, đưa biến lặp về 1 vế rồi đặt nhân tử chung',
    '22.5': 'Chuẩn bị: đọc ký hiệu f(a), giải f(x) = g(x) & kiểm miền xác định',
    '22.6': 'Chuẩn bị: tính hàm hợp từ trong ra ngoài & kiểm chứng ff⁻¹(x) = x',
    '23.1': 'Chuẩn bị: 4 phép biến hình cơ bản & tỉ số đồng dạng độ dài',
    '23.2': 'Chuẩn bị: gương chéo y = ±x, vị tự âm k < 0 & tỉ số diện tích k²',
    '23.3': 'Chuẩn bị: vectơ cột, phép cộng/trừ & độ dài √(x² + y²)',
    '23.4': 'Chuẩn bị: vectơ vị trí AB = b − a & chứng minh song song/thẳng hàng',
    '24.1': 'Chuẩn bị: sơ đồ cây độc lập (có hoàn lại) & bảng hai chiều',
    '24.2': 'Chuẩn bị: biểu đồ Venn 2–3 tập hợp (trừ phần giao trước khi điền)',
    '24.3': 'Chuẩn bị: sơ đồ cây không hoàn lại (giảm mẫu n − 1 ở tầng 2)',
    '24.4': 'Chuẩn bị: thu hẹp không gian mẫu cho xác suất có điều kiện',
    '15.1': 'Chuẩn bị: SOH-CAH-TOA & xác định Huyền, Đối, Kề trong tam giác vuông',
    '15.2': 'Chuẩn bị: bảng giá trị sin, cos, tan chính xác của 0°, 30°, 45°, 60°, 90°',
    '15.3': 'Chuẩn bị: góc nâng, góc hạ, tam giác cân & đường vuông góc ngắn nhất',
    '15.4': 'Chuẩn bị: tỉ lệ bản vẽ 1 : n & góc phương vị 3 chữ số theo chiều kim đồng hồ',
    '15.5': 'Chuẩn bị: đối xứng sin(180° − θ) = sin θ, cos(360° − θ) = cos θ & giải 0°–360°',
    '15.6': 'Chuẩn bị: chọn đúng Định lý Sin, Cosin (SAS/SSS), S = ½ab sin C & Bearings',
    '15.7': 'Chuẩn bị: tìm hình chiếu vuông góc để xác định độ dài & góc trong không gian 3D',
  };
  function prepMaterialsHtml(sec, note, planItems) {
    const sm = secMeta(sec);
    const ts = (sm && sm.types) || [];
    const matched = Array.isArray(planItems) ? planItems.filter((p) => p && (!sec || p.sec === sec)) : [];
    const usePlan = matched.length ? matched : (Array.isArray(planItems) ? planItems : []);
    const p0 = usePlan[0], p1 = usePlan[1];
    const t0 = p0 ? (TYPE[p0.code] || { code: p0.code, t: p0.code }) : ts[0];
    const s0 = (p0 && p0.sec) || sec;
    const t1 = p1 ? (TYPE[p1.code] || { code: p1.code, t: p1.code }) : ts[1];
    const s1 = (p1 && p1.sec) || sec;
    const pinnedFirst = usePlan.find((p) => Array.isArray(p.qids) && p.qids.length);
    const chips = [
      t0 ? `<button type="button" class="hs-prep-chip" data-a="hs-open-study" data-s="${esc(s0)}" data-v="${esc(t0.code)}" data-m="learn">Learn · ${esc(t0.t)}</button>` : '',
      t1 ? `<button type="button" class="hs-prep-chip" data-a="hs-open-study" data-s="${esc(s1)}" data-v="${esc(t1.code)}" data-m="learn">Learn · ${esc(t1.t)}</button>` : '',
      t0 ? `<button type="button" class="hs-prep-chip" data-a="hs-open-study" data-s="${esc(s0)}" data-v="${esc(t0.code)}" data-m="we">Ví dụ mẫu · ${esc(t0.code)}</button>` : '',
      pinnedFirst ? `<button type="button" class="hs-prep-chip" data-a="hs-prep-open-q" data-s="${esc(pinnedFirst.sec || sec)}" data-v="${esc(pinnedFirst.code)}">📌 Câu GV chuẩn bị (${pinnedFirst.qids.length})</button>` : '',
    ].filter(Boolean).join('');
    const tip = PREP_TIPS_MAP[sec] || note || '';
    return `<div class="hs-prep-strip">
      <b style="color:#0f172a">Tài liệu chuẩn bị (${esc(sec)}):</b>
      ${chips}
      ${tip ? `<span style="margin-left:auto;color:#64748b;font-size:11.5px">${esc(tip)}</span>` : ''}
    </div>`;
  }
  function hsScheduleHtml(snap) {
    const todayISO = isoLocal(new Date()), tomISO = isoLocal(dayOff(1));
    const list = hsScheduleOf(snap).filter((it) => it && !hsIsJunkDoneSess(it));
    const upList = list.filter((it) => !it.done && String(it.dateISO || '') >= todayISO)
      .sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
    const doneList = list.filter((it) => !!it.done)
      .sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)) || String(b.time).localeCompare(String(a.time)));
    const staleList = list.filter((it) => !it.done && String(it.dateISO || '') < todayISO)
      .sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)) || String(b.time).localeCompare(String(a.time)));
    const ordered = [...upList, ...doneList, ...staleList];
    const nextCls = upList[0] || null;
    const isMonth = HS.schMode !== 'list';
    const activeSessId = HS.schOpen || HS.schPrepOpen || null;
    const activeSess = activeSessId ? ordered.find((x) => x.id === activeSessId) : null;

    const renderSessDetailInner = (it, inDrawer) => {
      if (!it) return '';
      const s0 = (it.secs || [])[0] || '14.2', sm = secMeta(s0);
      const compactTitle = phCompactTopic(it.secs || [], (sm && sm.title) || it.note || '');
      const cwList = it.classwork || [];
      const hwList = it.hwItems || [];
      if (!it.done) {
        const secsToPrep = (it.secs && it.secs.length) ? it.secs : [s0];
        let sessPlan = [];
        if (Array.isArray(it.plan) && it.plan.length) {
          sessPlan = it.plan.map((p) => ({
            sec: p.sec, code: p.code, title: (TYPE[p.code] || {}).t || p.code,
            done: !!(snap.manualDone && snap.manualDone[p.code]) || snap.log.some((e) => e.code === p.code && (e.ok || e.sol)),
            qids: Array.isArray(p.qids) ? p.qids.slice() : [],
          }));
        } else if (nextCls && nextCls.id === it.id) {
          sessPlan = hsPlanList(snap, it);
        } else {
          secsToPrep.forEach((sc) => {
            const m0 = secMeta(sc);
            if (!m0 || !m0.types) return;
            m0.types.slice(0, 4).forEach((t) => sessPlan.push({ sec: sc, code: t.code, title: t.t, done: snap.log.some((e) => e.code === t.code && (e.ok || e.sol)) }));
          });
        }
        const planMatches = !sessPlan.length || sessPlan.some((p) => (it.secs || []).includes(p.sec));
        const isToday = it.dateISO === todayISO, isStale = it.dateISO < todayISO;
        const stBadge = isToday ? '<span class="hs-sch-st is-live">● Hôm nay</span>' : (isStale ? '<span class="hs-sch-st is-stale">○ Chưa cập nhật</span>' : '<span class="hs-sch-st is-up">● Sắp tới</span>');
        const headHtml = inDrawer ? `<div class="hs-drawer-hd">
          <div class="hs-drawer-hl">${stBadge}<span>${esc(viDayName(it.dateISO))} ${esc(fmtISO(it.dateISO))} · ${esc(it.time)}</span><b>${esc(compactTitle)}</b></div>
          <div class="hs-row-acts">${isToday || HS.livePane || HS.q ? '<button type="button" class="hs-join-btn" data-a="hs-tab" data-v="live">Vào buổi ›</button>' : ''}<button type="button" class="hs-qbtn" data-a="hs-cal-close">Đóng ×</button></div>
        </div>` : '';
        const beadsHtml = sessPlan.length ? `<div class="hs-sch-beads-wrap" style="padding:2px 0 8px"><small>${planMatches ? `Nội dung dự kiến (${sessPlan.length} dạng):` : `Giáo án thầy/cô đang chuẩn bị (${sessPlan.length} dạng):`}</small>${hsPlanBeadsHtml(sessPlan, 12)}</div>` : '';
        const prepBoxes = `<div class="hs-sch-prep-box" style="display:flex;flex-direction:column;gap:8px">${secsToPrep.map((sc) => prepMaterialsHtml(sc, it.note, (it.plan && it.plan.length) ? it.plan : (nextCls && nextCls.id === it.id ? snap.plan : null))).join('')}</div>`;
        return `${headHtml}${beadsHtml}${prepBoxes}`;
      }

      const cwOk = cwList.reduce((a, x) => a + (x.ok || 0), 0);
      const cwTot = cwList.reduce((a, x) => a + (x.qCount || 0), 0);
      const hwOkQ = hwList.reduce((a, h) => a + ((h.qs || []).filter((q) => q.st === 'ok').length), 0);
      const hwTotQ = hwList.reduce((a, h) => a + ((h.qs || []).length), 0);
      const headHtml = inDrawer ? `<div class="hs-drawer-hd">
        <div class="hs-drawer-hl"><span class="hs-sch-st is-ok">✓ Đã học</span><span>${esc(viDayName(it.dateISO))} ${esc(fmtISO(it.dateISO))} · ${esc(it.time)}</span><b>${esc(compactTitle)}</b><span class="hs-sch-stats"><span>Lớp ${cwOk}/${cwTot}</span><span>BTVN ${hwOkQ}/${hwTotQ}</span></span></div>
        <div class="hs-row-acts"><button type="button" class="hs-qbtn" data-a="hs-cal-close">Đóng ×</button></div>
      </div>` : '';

      const cwRows = cwList.map((cw) => {
        const meta = TYPE[cw.code] || {};
        const balls = (cw.qs || []).map((q) => {
          const pk = `${it.id}|cw|${cw.id}|${q.n}`;
          const isPin = HS.schPin === pk;
          return `<div class="hs-pilw">
            <button type="button" class="hs-qball ${q.ok ? 'ok' : 'bad'}${isPin ? ' pin' : ''}" data-a="hs-sch-pin" data-v="${esc(pk)}">${q.n}</button>
            <div class="hs-pill-pop" role="tooltip">
              <div class="hs-pop-hd"><span>${esc(cw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${q.ok ? 'Đúng' : 'Sai'} · ${q.s ? fmtSec(q.s) : 'chưa ghi nhận'}</span></div>
              ${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}
              <div class="hs-pop-hint">Bấm viên tròn để xem chi tiết</div>
            </div>
          </div>`;
        }).join('');
        return `<div class="hs-qrow">
          <div class="hs-qrow-info"><span class="hs-code">${esc(cw.code)}</span><span>${esc(meta.t || cw.code)}</span><span class="hs-qrow-meta">${cw.ok}/${cw.qCount} đúng · ${cw.mins}p</span></div>
          <div class="hs-qballs">${balls}</div>
          <div class="hs-row-acts"><button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(cw.sec)}" data-v="${esc(cw.code)}" data-m="learn">Learn</button><button type="button" class="hs-link mut" data-a="hs-open-study" data-s="${esc(cw.sec)}" data-v="${esc(cw.code)}" data-m="we">Ví dụ</button></div>
        </div>`;
      }).join('');

      let hwOkAll = 0, hwBadAll = 0, hwTodoAll = 0;
      const hwRows = hwList.map((hw) => {
        const qs = hw.qs || [];
        const okN = qs.filter((q) => q.st === 'ok').length;
        hwOkAll += okN;
        hwBadAll += qs.filter((q) => q.st === 'bad').length;
        hwTodoAll += qs.filter((q) => q.st === 'todo').length;
        const balls = qs.map((q) => {
          const pk = `${it.id}|hw|${hw.id}|${q.n}`;
          const isPin = HS.schPin === pk;
          const stLbl = q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm';
          return `<div class="hs-pilw">
            <button type="button" class="hs-qball ${q.st}${isPin ? ' pin' : ''}" data-a="hs-sch-pin" data-v="${esc(pk)}">${q.n}</button>
            <div class="hs-pill-pop" role="tooltip">
              <div class="hs-pop-hd"><span>${esc(hw.code)} · Câu ${q.n} (${esc(q.lv)})</span><span>${stLbl}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>
              ${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}
              <div class="hs-pop-hint">Bấm viên tròn để cập nhật trạng thái</div>
            </div>
          </div>`;
        }).join('');
        return `<div class="hs-qrow">
          <div class="hs-qrow-info"><span class="hs-code">${esc(hw.code)}</span><span>${esc(hw.title)}</span><span class="hs-qrow-meta">${okN}/${qs.length} đúng${hw.mins ? ' · ' + hw.mins + 'p' : ' · Chưa làm'}</span></div>
          <div class="hs-qballs">${balls}</div>
          <div class="hs-row-acts"><button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(hw.sec)}" data-v="${esc(hw.code)}" data-m="learn">Learn</button></div>
        </div>`;
      }).join('');

      let pinBox = '';
      if (HS.schPin && String(HS.schPin).startsWith(it.id + '|')) {
        const parts = String(HS.schPin).split('|'), kind = parts[1], pid = parts[2], qn = +(parts[3] || 0);
        if (kind === 'cw') {
          const cw = cwList.find((x) => x.id === pid);
          const q = cw && (cw.qs || []).find((x) => x.n === qn);
          if (cw && q) {
            const stCls = q.ok ? 'ok' : 'bad';
            pinBox = `<div class="hs-pin-box">
              <span><span class="hs-dot ${stCls}"></span> <b>${esc(cw.code)} · Câu ${q.n}</b> (${esc(q.lv)}) · ${q.ok ? 'Đúng' : 'Sai'} · ${q.s ? fmtSec(q.s) : 'chưa ghi nhận'}${q.note ? ` · <span style="color:#b91c1c">${esc(q.note)}</span>` : ''}</span>
              <div class="hs-row-acts"><button type="button" class="hs-qbtn" data-a="hs-qm-open" data-sec="${esc(cw.sec)}" data-code="${esc(cw.code)}" data-st="${q.ok ? 'ok' : 'bad'}" data-lv="${esc(q.lv || 'Medium')}" data-qn="${q.n}" data-s="${q.s || 0}" data-lbl="${esc('Trên lớp · ' + fmtISO(it.dateISO))}" data-note="${esc(q.note || '')}" data-qid="${esc(q.qid || '')}">Xem đề &amp; làm tương tự ›</button><button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(cw.sec)}" data-v="${esc(cw.code)}" data-m="learn">Learn</button><button type="button" class="hs-link mut" data-a="hs-sch-pin" data-v="">Đóng ×</button></div>
            </div>`;
          }
        } else if (kind === 'hw') {
          const hw = hwList.find((x) => x.id === pid);
          const q = hw && (hw.qs || []).find((x) => x.n === qn);
          if (hw && q) {
            const stLbl = q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm';
            pinBox = `<div class="hs-pin-box">
              <span><span class="hs-dot ${q.st === 'ok' ? 'ok' : q.st === 'bad' ? 'bad' : 'mut'}"></span> <b>BTVN ${esc(hw.code)} · Câu ${q.n}</b> (${esc(q.lv)}) · ${stLbl}${q.s ? ' · ' + fmtSec(q.s) : ''}${q.note ? ` · <span style="color:#b45309">${esc(q.note)}</span>` : ''}</span>
              <div class="hs-row-acts">
                <button type="button" class="hs-qbtn" data-a="hs-qm-open" data-sec="${esc(hw.sec)}" data-code="${esc(hw.code)}" data-st="${esc(q.st)}" data-lv="${esc(q.lv || 'Medium')}" data-qn="${q.n}" data-s="${q.s || 0}" data-lbl="${esc('BTVN · ' + fmtISO(it.dateISO))}" data-note="${esc(q.note || '')}" data-qid="${esc(q.qid || '')}">Xem đề &amp; làm tương tự ›</button>
                <button type="button" class="hs-qbtn" data-a="hs-sch-qst" data-sid="${esc(it.id)}" data-hid="${esc(hw.id)}" data-qn="${q.n}" data-v="ok">Đúng</button>
                <button type="button" class="hs-qbtn" data-a="hs-sch-qst" data-sid="${esc(it.id)}" data-hid="${esc(hw.id)}" data-qn="${q.n}" data-v="bad">Sai</button>
                <button type="button" class="hs-qbtn" data-a="hs-sch-qst" data-sid="${esc(it.id)}" data-hid="${esc(hw.id)}" data-qn="${q.n}" data-v="todo">Chưa làm</button>
                <button type="button" class="hs-link mut" data-a="hs-sch-pin" data-v="">Đóng ×</button>
              </div>
            </div>`;
          }
        }
      }
      const cmtStrip = it.teacherComment ? `<div class="ph-sess-comment"><b>💬 Nhận xét giáo viên:</b> ${esc(it.teacherComment)}</div>` : '';
      return `${headHtml}${cmtStrip}
        ${!cwList.length && it.zeroQNote ? `<div class="hs-row-sub">${esc(it.zeroQNote)}</div>` : ''}
        ${cwList.length ? `<div class="hs-pill-grp"><div class="hs-pill-lbl"><span>Nội dung đã học</span><small style="color:#94a3b8;font-weight:500">Rê chuột vào viên tròn xem chi tiết từng câu</small></div><div class="hs-qlist">${cwRows}</div></div>` : ''}
        ${hwList.length ? `<div class="hs-pill-grp"><div class="hs-pill-lbl"><span>BTVN buổi này</span><small style="color:#64748b;font-weight:500">${hwOkAll} đúng · ${hwBadAll} sai · ${hwTodoAll} chưa làm</small></div><div class="hs-qlist">${hwRows}</div></div>` : ''}
        ${pinBox}`;
    };

    let nextHtml = '';
    if (nextCls) {
      const s0 = (nextCls.secs || [])[0] || '14.3', sm = secMeta(s0);
      const isTodayCls = nextCls.dateISO === todayISO;
      const heroTopic = phCompactTopic(nextCls.secs || [], (sm && sm.title) || nextCls.note || '');
      const prepActive = HS.schPrepOpen === nextCls.id;
      nextHtml = `<div class="hs-sch-hero">
        <div class="hs-sch-hero-m">
          <span class="hs-dot ${isTodayCls ? 'live' : 'blue'}"></span>
          <b>${isTodayCls ? 'Hôm nay' : 'Buổi tới'}:</b><span>${esc(fmtISO(nextCls.dateISO))} · ${esc(nextCls.time)}</span>
          <span class="hs-code">${esc(s0)}</span><span class="hs-sch-hero-t">${esc(heroTopic)}</span>
        </div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="hs-prep-toggle">${prepActive ? 'Ẩn nội dung ▴' : 'Nội dung &amp; Chuẩn bị ▾'}</button>
          ${isTodayCls || HS.livePane || HS.q ? '<button type="button" class="hs-join-btn" data-a="hs-tab" data-v="live">Vào buổi ›</button>' : ''}
        </div>
      </div>`;
    } else {
      nextHtml = '<div class="hs-row-sub">Chưa có buổi học sắp tới — bấm vào từng buổi trên lịch để xem chi tiết.</div>';
    }

    const segHtml = `<div class="hs-seg" role="tablist" aria-label="Chế độ xem lịch">
      <button type="button" class="${isMonth ? 'on' : ''}" data-a="hs-sch-mode" data-v="month">Lịch tháng</button>
      <button type="button" class="${!isMonth ? 'on' : ''}" data-a="hs-sch-mode" data-v="list">Theo buổi (${ordered.length})</button>
    </div>`;
    const topBarHtml = `<div class="hs-sch-bar">${segHtml}${nextHtml}</div>`;

    let bodyHtml = '';
    if (isMonth) {
      const now = new Date();
      const viewDate = new Date(now.getFullYear(), now.getMonth() + (HS.calOffset || 0), 1);
      const y = viewDate.getFullYear(), m = viewDate.getMonth();
      const firstDow = (viewDate.getDay() + 6) % 7;
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const totalCells = (firstDow + daysInMonth > 35) ? 42 : 35;
      const weeksCount = totalCells / 7;
      const startCell = new Date(y, m, 1 - firstDow);

      const byDate = {};
      ordered.forEach((s) => {
        if (!s || !s.dateISO) return;
        (byDate[s.dateISO] = byDate[s.dateISO] || []).push(s);
      });

      let drawerRenderedInGrid = false;
      const weekRows = [];
      for (let w = 0; w < weeksCount; w++) {
        let weekHasActive = false;
        const cells = [];
        for (let d = 0; d < 7; d++) {
          const dt = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + w * 7 + d);
          const iso = isoLocal(dt);
          const dim = dt.getMonth() !== m;
          const isToday = iso === todayISO;
          const dayList = byDate[iso] || [];
          const hasSes = dayList.length > 0;
          const isSelDay = !!(activeSess && activeSess.dateISO === iso);
          if (isSelDay) { weekHasActive = true; drawerRenderedInGrid = true; }

          const pills = dayList.slice(0, 2).map((s) => {
            const isSel = activeSess && activeSess.id === s.id;
            if (s.done) {
              const knCnt = (s.classwork || []).length || (s.secs || []).length || 1;
              return `<button type="button" class="hs-cal-item past${isSel ? ' on' : ''}" data-a="hs-cal-open-sess" data-v="${esc(s.id)}" title="✓ Đã học · ${esc(phCompactTopic(s.secs || [], s.note))} — bấm xem chi tiết">✓ Đã học (${knCnt} KN)</button>`;
            }
            const tShort = String(s.time || '').split(/[–-]/)[0] || '';
            const sCode = (s.secs || [])[0] || 'Học';
            if (iso === todayISO) {
              return `<button type="button" class="hs-cal-item today-cls${isSel ? ' on' : ''}" data-a="hs-cal-open-sess" data-v="${esc(s.id)}" title="● Hôm nay ${esc(s.time)} · ${esc(phCompactTopic(s.secs || [], s.note))} — bấm xem nội dung">● Hôm nay${tShort ? ' · ' + esc(tShort) : ''}</button>`;
            }
            if (iso < todayISO) {
              return `<button type="button" class="hs-cal-item stale${isSel ? ' on' : ''}" data-a="hs-cal-open-sess" data-v="${esc(s.id)}" title="○ Chưa cập nhật · ${esc(phCompactTopic(s.secs || [], s.note))}">○ Chưa cập nhật</button>`;
            }
            return `<button type="button" class="hs-cal-item next${isSel ? ' on' : ''}" data-a="hs-cal-open-sess" data-v="${esc(s.id)}" title="● Sắp tới ${esc(s.time)} · ${esc(phCompactTopic(s.secs || [], s.note))}">${esc(sCode)}${tShort ? ' · ' + esc(tShort) : ''}</button>`;
          }).join('');
          const morePill = dayList.length > 2 ? `<button type="button" class="hs-cal-item stale" data-a="hs-cal-open-sess" data-v="${esc(dayList[2].id)}">+${dayList.length - 2} buổi nữa</button>` : '';
          const cellAct = hasSes ? ` data-a="hs-cal-cell" data-v="${esc(dayList[0].id)}"` : '';
          cells.push(`<div class="hs-cal-cell${dim ? ' dim' : ''}${isToday ? ' today' : ''}${hasSes ? ' has-ses' : ''}${isSelDay ? ' is-sel' : ''}"${cellAct}>
            <div class="hs-cal-day"><span>${dt.getDate()}${isToday ? ' · nay' : ''}</span></div>
            ${pills}${morePill}
          </div>`);
        }
        weekRows.push(cells.join(''));
        if (weekHasActive && activeSess) {
          weekRows.push(`<div class="hs-cal-drawer">${renderSessDetailInner(activeSess, true)}</div>`);
        }
      }
      const fallbackDrawer = (activeSess && !drawerRenderedInGrid)
        ? `<div class="hs-cal-drawer is-top">${renderSessDetailInner(activeSess, true)}</div>`
        : '';
      bodyHtml = `${fallbackDrawer}<div class="hs-cal-head">
        <h3>Tháng ${m + 1}/${y}</h3>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="hs-cal-nav" data-v="-1">← Trước</button>
          <button type="button" class="hs-qbtn" data-a="hs-cal-nav" data-v="0">Hôm nay</button>
          <button type="button" class="hs-qbtn" data-a="hs-cal-nav" data-v="1">Sau →</button>
        </div>
      </div>
      <div class="hs-cal-wrap">
        <div class="hs-cal-dow"><span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span></div>
        <div class="hs-cal-grid">${weekRows.join('')}</div>
      </div>`;
    } else {
      const upC = upList.length, dnC = doneList.length, stC = staleList.length;
      const shown = ordered.filter((it) => {
        if (HS.schDay && it.dateISO !== HS.schDay) return false;
        if (HS.schFilter === 'up') return !it.done && String(it.dateISO || '') >= todayISO;
        if (HS.schFilter === 'done') return !!it.done;
        if (HS.schFilter === 'stale') return !it.done && String(it.dateISO || '') < todayISO;
        return true;
      });
      const useCap = !HS.schShowAll && !HS.schDay && HS.schFilter === 'all';
      const visCards = useCap ? shown.slice(0, 5) : shown;

      const cards = visCards.map((it) => {
        const s0 = (it.secs || [])[0] || '14.2', sm = secMeta(s0);
        const firstCode = sm && sm.types && sm.types[0] ? sm.types[0].code : '';
        const isStale = !it.done && String(it.dateISO || '') < todayISO;
        const isToday = !it.done && it.dateISO === todayISO;
        const stCls = it.done ? 'is-ok' : isToday ? 'is-live' : isStale ? 'is-stale' : 'is-up';
        const stTxt = it.done ? '✓ Đã học' : isToday ? '● Hôm nay' : isStale ? '○ Chưa cập nhật' : '● Sắp tới';
        const compactTitle = phCompactTopic(it.secs || [], it.note);
        const fullTip = (it.secs || []).map((s) => `${s} · ${(secMeta(s) || {}).title || ''}`).join(' | ') + (it.note ? ` — ${it.note}` : '');
        const cwList = it.classwork || [];
        const hwList = it.hwItems || [];
        const hasDetails = !!(it.done && (cwList.length || hwList.length || it.zeroQNote));
        const isOpen = hasDetails && HS.schOpen === it.id;
        const isPrepOpen = !it.done && HS.schPrepOpen === it.id;
        let summaryStats = '';
        if (hasDetails) {
          const cwOk = cwList.reduce((a, x) => a + (x.ok || 0), 0);
          const cwTot = cwList.reduce((a, x) => a + (x.qCount || 0), 0);
          const hwOkQ = hwList.reduce((a, h) => a + ((h.qs || []).filter((q) => q.st === 'ok').length), 0);
          const hwTotQ = hwList.reduce((a, h) => a + ((h.qs || []).length), 0);
          summaryStats = `<span class="hs-sch-stats"><span>Lớp ${cwOk}/${cwTot}</span><span>BTVN ${hwOkQ}/${hwTotQ}</span></span>`;
        } else {
          summaryStats = `<span class="hs-sch-stats"><span>${esc(viDayName(it.dateISO))} · ${esc(it.time)}</span></span>`;
        }
        const extraHtml = (isPrepOpen || isOpen) ? `<div class="hs-sch-extra">${renderSessDetailInner(it, false)}</div>` : '';
        const rowClick = hasDetails ? 'clickable" data-a="hs-sch-open" data-v="' + esc(it.id) + '"' : '"';
        return `<div class="hs-sch-card${it.done ? ' done' : ''}${isStale ? ' is-stale' : ''}${isOpen || isPrepOpen ? ' is-open' : ''}">
          <div class="hs-sch-row is-slim">
            <div class="hs-sch-line ${rowClick} title="${esc(fullTip)}">
              <span class="hs-sch-date"><b>${esc(fmtISO(it.dateISO))}</b> <small>${esc(shortDay(it.dateISO))}</small></span>
              <span class="hs-sch-st ${stCls}">${stTxt}</span>
              <span class="hs-sch-topic">${esc(compactTitle)}</span>
              ${summaryStats}
            </div>
            <div class="hs-row-acts">
              ${isToday
                ? `<button type="button" class="hs-link" data-a="hs-sch-prep" data-v="${esc(it.id)}">${isPrepOpen ? 'Tài liệu ▴' : 'Tài liệu ▾'}</button><button type="button" class="hs-join-btn" data-a="hs-tab" data-v="live">Vào buổi</button>`
                : hasDetails
                  ? `<button type="button" class="hs-link" data-a="hs-sch-open" data-v="${esc(it.id)}">${isOpen ? 'Thu gọn ▴' : 'Chi tiết ▾'}</button>`
                  : `${!it.done ? `<button type="button" class="hs-link" data-a="hs-sch-prep" data-v="${esc(it.id)}">${isPrepOpen ? 'Tài liệu ▴' : 'Tài liệu ▾'}</button>` : ''}${firstCode ? `<button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(s0)}" data-v="${esc(firstCode)}" data-m="learn">Learn</button>` : ''}`}
            </div>
          </div>
          ${extraHtml}
        </div>`;
      }).join('');
      const moreSchBtn = (useCap && shown.length > 5) || HS.schShowAll
        ? (shown.length > 5 ? `<div class="ph-more-wrap"><button type="button" class="ph-more-btn" data-a="hs-sch-more">${HS.schShowAll ? 'Thu gọn ▴' : `Xem thêm ${shown.length - 5} buổi ▾`}</button></div>` : '')
        : '';
      bodyHtml = `<div class="hs-sch-head" style="margin-top:10px">
        <div class="hs-tabs">
          <button type="button" class="hs-tab${HS.schFilter === 'all' ? ' on' : ''}" data-a="hs-sch-filter" data-v="all">Tất cả (${ordered.length})</button>
          <button type="button" class="hs-tab${HS.schFilter === 'up' ? ' on' : ''}" data-a="hs-sch-filter" data-v="up">Sắp tới (${upC})</button>
          <button type="button" class="hs-tab${HS.schFilter === 'done' ? ' on' : ''}" data-a="hs-sch-filter" data-v="done">Đã học (${dnC})</button>
          ${stC > 0 ? `<button type="button" class="hs-tab${HS.schFilter === 'stale' ? ' on' : ''}" data-a="hs-sch-filter" data-v="stale">Chưa cập nhật (${stC})</button>` : ''}
        </div>
        <div class="hs-row-acts">
          ${HS.schDay ? `<button type="button" class="hs-qbtn" data-a="hs-sch-day" data-v="${esc(HS.schDay)}">Ngày ${esc(fmtISO(HS.schDay))} ×</button>` : ''}
          <span class="hs-row-sub">Chỉ đọc · đồng bộ từ lịch giáo viên</span>
        </div>
      </div>
      <div class="hs-sch-list">${cards || (HS.schDay ? `<div class="hint">Ngày <b>${esc(fmtISO(HS.schDay))}</b> không có buổi học · <button type="button" class="hs-link" data-a="hs-sch-day" data-v="${esc(HS.schDay)}">Xem tất cả các buổi ›</button></div>` : '<div class="hint">Không có buổi học nào trong bộ lọc này.</div>')}</div>
      ${moreSchBtn}`;
    }

    const hwDoneC = snap.hw.filter((h) => (HS.hwAns[h.id] || {}).ok).length;
    const schHwBar = snap.hw.length ? `<div class="hs-sch-hwbar">
      <span>📝 <b>BTVN đang chờ:</b> ${snap.hw.length} bài${hwDoneC ? ` (${hwDoneC}/${snap.hw.length} đã đúng)` : ''}</span>
      <button type="button" class="hs-link" data-a="hs-tab" data-v="home">Mở làm bài ở Tổng quan ›</button>
    </div>` : '';
    return `<section class="hs-card">${topBarHtml}${bodyHtml}</section>${schHwBar}`;
  }
  function hsSkillDetailHtml(r) {
    const ch15 = isCh15Code(r.code);
    if (ch15 && !(window.M3P && window.M3P[r.sec])) ensurePack(r.sec, () => { if (ROLE === 'hs') renderStudent(); });
    const T = ch15 ? findT(r.sec, r.code) : null;
    const patSum = ch15 ? ch15SkillPatSummary(r.sec, r.code, r) : null;
    const wrongN = Math.max(0, r.n - r.ok);
    const todoN = r.sessions.reduce((acc, s) => acc + s.qs.filter((q) => q.st === 'todo').length, 0);
    const avgSec = r.n > 0 && r.totalSec > 0 ? Math.round(r.totalSec / r.n) : 0;
    const barClr = r.pct === null ? '#94a3b8' : r.pct >= 70 ? '#16a34a' : '#d97706';
    const lvParts = ['Easy', 'Medium', 'Hard']
      .map((lv) => r.byLv[lv] && r.byLv[lv].n ? `${lv[0]} ${r.byLv[lv].ok}/${r.byLv[lv].n}` : '')
      .filter(Boolean);

    let pinQ = null, pinSess = null;
    const rowsHtml = r.sessions.map((s) => {
      const balls = s.qs.map((q) => {
        const pk = `${r.code}|${s.id}|${q.n}`;
        const isPin = HS.skPin === pk;
        if (isPin) { pinQ = q; pinSess = s; }
        const stLbl = q.st === 'ok' ? 'Đúng' : q.st === 'bad' ? 'Sai' : 'Chưa làm';
        const inf = ch15 ? ch15StepInfoOfQ(T, r.code, q.qid || '', q.stepId, q.stepLbl) : null;
        const ctxLbl = ch15 ? (inf ? inf.label : '') : (q.lv || 'Medium');
        const tag = inf ? inf.tag : '';
        const body = tag ? `${q.n}<small class="pa4-qb-tag">·${esc(tag)}</small>` : `${q.n}`;
        return `<div class="hs-pilw">
          <button type="button" class="hs-qball ${q.st}${tag ? ' has-tag' : ''}${isPin ? ' pin' : ''}" data-a="hs-sk-pin" data-v="${esc(pk)}" data-sec="${esc(r.sec)}" data-code="${esc(r.code)}" data-st="${esc(q.st)}" data-lv="${esc(q.lv)}" data-qn="${q.n}" data-s="${q.s || 0}" data-lbl="${esc(s.label)}" data-note="${esc(q.note || '')}" data-qid="${esc(q.qid || '')}">${body}</button>
          <div class="hs-pill-pop" role="tooltip">
            <div class="hs-pop-hd"><span>${esc(r.code)} · Câu ${q.n}${ctxLbl ? ' (' + esc(ctxLbl) + ')' : ''}</span><span>${stLbl}${q.s ? ' · ' + fmtSec(q.s) : ''}</span></div>
            ${q.note ? `<div class="hs-pop-note">${esc(q.note)}</div>` : ''}
            <div class="hs-pop-hint">${q.st === 'bad' ? 'Bấm để mở đề sai & làm câu tương tự' : 'Bấm để xem câu & làm tương tự'}</div>
          </div>
        </div>`;
      }).join('');
      return `<div class="hs-qrow">
        <div class="hs-qrow-info"><span>${esc(s.label)}</span><span class="hs-qrow-meta">${s.ok}/${s.n} đúng${s.mins ? ' · ' + s.mins + 'p' : ''}</span></div>
        <div class="hs-qballs">${balls}</div>
      </div>`;
    }).join('');

    const pinCtxLbl = pinQ ? (ch15 ? ((ch15StepInfoOfQ(T, r.code, pinQ.qid || '', pinQ.stepId, pinQ.stepLbl) || {}).label || '') : pinQ.lv) : '';
    const pinHtml = pinQ ? `<div class="hs-pin-box">
      <span><b>${esc(pinSess.label)} · Câu ${pinQ.n}</b>${pinCtxLbl ? ` (${esc(pinCtxLbl)})` : ''} · ${pinQ.st === 'ok' ? 'Đúng' : pinQ.st === 'bad' ? 'Sai' : 'Chưa làm'}${pinQ.s ? ' · ' + fmtSec(pinQ.s) : ''}${pinQ.note ? ' — ' + esc(pinQ.note) : ''}</span>
      <div class="hs-row-acts">
        <button type="button" class="hs-qbtn" data-a="hs-qm-open" data-sec="${esc(r.sec)}" data-code="${esc(r.code)}" data-st="${esc(pinQ.st)}" data-lv="${esc(pinQ.lv)}" data-qn="${pinQ.n}" data-s="${pinQ.s || 0}" data-lbl="${esc(pinSess.label)}" data-note="${esc(pinQ.note || '')}" data-qid="${esc(pinQ.qid || '')}">Xem đề &amp; làm tương tự ›</button>
        <button type="button" class="hs-qbtn" data-a="hs-sk-pin" data-v="">Đóng ×</button>
      </div>
    </div>` : '';

    const notesHtml = (r.flagNote || r.notes.length) ? `<div class="hs-skd-notes">
      ${r.flagNote ? `<div><b>GV nhắc ôn:</b> ${esc(r.flagNote)}</div>` : ''}
      ${r.notes.slice(0, 4).map((n) => `<div>• Lỗi hay gặp: ${esc(n)}</div>`).join('')}
    </div>` : '';

    const kpi4Html = ch15
      ? `<div class="hs-skd-kpi"><small>Theo từng dạng</small><b>${patSum ? esc(patSum.steps.filter((b) => b.n > 0).map((b) => `${b.tag} ${b.ok}/${b.n}`).join(' · ') || '—') : '—'}</b><div class="hs-skd-sub">${patSum ? `${patSum.steps.filter((b) => b.st === 'ok').length}/${patSum.steps.length} dạng vững` : 'Đang tải…'}</div></div>`
      : `<div class="hs-skd-kpi"><small>Theo độ khó</small><b>${lvParts.length ? esc(lvParts.join(' · ')) : '—'}</b><div class="hs-skd-sub">${lvParts.length ? 'Easy / Medium / Hard' : 'Chưa có lượt làm'}</div></div>`;

    return `<div class="hs-sk-detail" data-code="${esc(r.code)}">
      <div class="hs-skd-hd">
        <div class="hs-row-t">
          <span class="hs-code">${esc(r.code)}</span>
          <b>${esc(r.t)}</b>
          ${r.tv ? `<span class="hs-row-sub">· ${esc(r.tv)}</span>` : ''}
          ${r.flagged ? '<span class="hs-tag bad">GV nhắc ôn</span>' : r.weak ? '<span class="hs-tag warn">Cần ôn</span>' : '<span class="hs-tag ok">Ổn định</span>'}
        </div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="learn">Learn</button>
          <button type="button" class="hs-qbtn" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="we">Ví dụ</button>
          <button type="button" class="btn pri sm" data-a="hs-sk-prac" data-s="${esc(r.sec)}" data-v="${esc(r.code)}">Luyện ngay ›</button>
          <button type="button" class="hs-qbtn" data-a="hs-sk-open" data-v="${esc(r.code)}">Đóng ×</button>
        </div>
      </div>
      <div class="hs-skd-kpis">
        <div class="hs-skd-kpi"><small>Đã làm</small><b>${r.n} câu</b><div class="hs-skd-sub">${r.ok} đúng · ${wrongN} sai${todoN ? ` · ${todoN} chưa làm` : ''}</div></div>
        <div class="hs-skd-kpi"><small>Độ chính xác</small><b>${r.pct !== null ? r.pct + '%' : '—'}</b><div class="hs-sk-bar"><i style="width:${r.pct || 0}%;background:${barClr}"></i></div></div>
        <div class="hs-skd-kpi"><small>Thời gian</small><b>${r.totalSec ? fmtSec(r.totalSec) : (r.mins ? r.mins + 'p' : '—')}</b><div class="hs-skd-sub">TB ${avgSec ? fmtSec(avgSec) + '/câu' : '—'}</div></div>
        ${kpi4Html}
      </div>
      <div>
        <div class="hs-skd-sec-lbl">Chi tiết từng lần làm · rê hoặc bấm viên tròn để xem từng câu</div>
        ${r.sessions.length ? `<div class="hs-qlist">${rowsHtml}</div>` : '<div class="hint" style="margin-top:4px">Chưa có lượt làm bài nào được ghi nhận cho skill này.</div>'}
      </div>
      ${pinHtml}
      ${notesHtml}
    </div>`;
  }
  function hsSkillsHtml(snap, skSum) {
    const sum = skSum || buildSkillSummary(snap);
    const chFilter = HS.skCh || 'all';
    const baseBySec = chFilter === 'all' ? sum.bySec : sum.bySec.filter((g) => String(g.sec).startsWith(chFilter + '.'));
    const chItems = chFilter === 'all' ? sum.all : baseBySec.flatMap((g) => g.items || []);
    const chTotal = chItems.length;
    const chLearned = chItems.filter((r) => r.learned);
    const chReview = chItems.filter((r) => r.needReview);
    const chUnlearned = chItems.filter((r) => !r.learned);
    const pct = chTotal ? Math.round((chLearned.length * 100) / chTotal) : 0;
    const chHeading = chFilter === 'all' ? 'Bản đồ kỹ năng (Ch.01–24)' : `Bản đồ kỹ năng · Chương ${chFilter}`;
    const f = HS.skFilter || 'all';
    const q = noAcc(HS.skSearch || '').trim();
    const matchF = (r) => f === 'all' || (f === 'learned' && r.learned) || (f === 'weak' && r.needReview) || (f === 'locked' && !r.learned);
    const matchQ = (r) => !q || noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`).includes(q);

    const secsHtml = baseBySec.map((g) => {
      const visItems = g.items.filter((r) => matchF(r) && matchQ(r));
      if (!visItems.length) return '';
      const tiles = visItems.map((r) => {
        const searchStr = esc(noAcc(`${r.code} ${r.sec} ${r.secTitle} ${r.t} ${r.tv}`));
        if (r.learned) {
          const dotCls = r.flagged ? 'bad' : r.weak ? 'warn' : 'ok';
          const statTxt = r.pct !== null ? `${r.ok}/${r.n} (${r.pct}%)` : 'Đã mở';
          const flagTxt = r.flagged ? ' · GV nhắc ôn' : r.weak ? ' · Cần ôn' : '';
          const isSel = HS.skSel === r.code;
          return `<div class="hs-sk-tile unlocked${isSel ? ' sel' : ''}" data-a="hs-sk-open" data-v="${esc(r.code)}" data-q="${searchStr}">
            <div class="hs-row-t" style="justify-content:space-between">
              <span class="hs-code">${esc(r.code)}</span>
              <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:#475569"><span class="hs-dot ${dotCls}"></span>${statTxt}${flagTxt}</span>
            </div>
            <div style="font:600 13px var(--ui);color:#0f172a">${esc(r.t)}</div>
            ${r.tv ? `<div class="hs-row-sub">${esc(r.tv)}${r.mins ? ` · ${r.mins}p` : ''}</div>` : ''}
            <div class="hs-row-acts" style="margin-top:auto">
              <button type="button" class="hs-link" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="learn">Learn</button>
              <button type="button" class="hs-link mut" data-a="hs-open-study" data-s="${esc(r.sec)}" data-v="${esc(r.code)}" data-m="we">Ví dụ</button>
              <span class="hs-link mut" style="margin-left:auto;font-size:11.5px">${isSel ? 'Thu gọn ▴' : 'Chi tiết ▾'}</span>
            </div>
          </div>`;
        }
        return `<div class="hs-sk-tile locked" aria-disabled="true" data-q="${searchStr}" title="Sẽ mở sau khi học trên lớp">
          <div class="hs-row-t" style="justify-content:space-between"><span class="hs-code">${esc(r.code)}</span><span style="font-size:11px;color:#94a3b8">Chưa học</span></div>
          <div style="font:600 13px var(--ui)">${esc(r.t)}</div>
          ${r.tv ? `<div class="hs-row-sub">${esc(r.tv)}</div>` : ''}
        </div>`;
      }).join('');
      const selItem = HS.skSel ? visItems.find((r) => r.learned && r.code === HS.skSel) : null;
      return `<section class="hs-sk-sec" data-sec="${esc(g.sec)}">
        <div class="hs-card-h">
          <h2><span class="hs-code">${esc(g.sec)}</span> ${esc(g.title)}${g.tv ? ` <small>· ${esc(g.tv)}</small>` : ''}</h2>
          <small>${g.learnedCount}/${g.totalCount} đã học</small>
        </div>
        <div class="hs-sk-grid">${tiles}</div>
        ${selItem ? hsSkillDetailHtml(selItem) : ''}
      </section>`;
    }).join('');

    const showUpcoming = (f === 'all' || f === 'locked') && chFilter === 'all';
    const liveNums = LIVE_CH_NUMS();
    const upChaps = Array.isArray(PREVIEW_CHAPTERS) ? PREVIEW_CHAPTERS.filter((c) => !liveNums.has(String(c.num)) && (!q || noAcc(`ch ${c.num} ${c.title} ` + c.sections.map((s) => `${s.sec} ${s.title}`).join(' ')).includes(q))) : [];
    const upHtml = showUpcoming && upChaps.length ? `<section class="hs-sk-upcoming" data-q="${esc(noAcc(upChaps.map((c) => `ch ${c.num} ${c.title}`).join(' ')))}">
      <div class="hs-card-h"><h2>Lộ trình tiếp theo (chưa mở khóa)</h2><small>Mở dần theo tiến độ học</small></div>
      <div class="hs-un-chips" style="margin-top:8px">${upChaps.map((c) => `<span class="hs-un-chip">Ch.${esc(c.num)} · ${esc(c.title)} (${c.sections.length} mục)</span>`).join('')}</div>
    </section>` : '';
    const chBtns = [`<button type="button" class="hs-tab${chFilter === 'all' ? ' on' : ''}" data-a="hs-sk-ch" data-v="all">Tất cả</button>`]
      .concat(LIVE_CHS().map((c) => `<button type="button" class="hs-tab${chFilter === String(c.num) ? ' on' : ''}" data-a="hs-sk-ch" data-v="${esc(c.num)}">Ch.${esc(c.num)}</button>`)).join('');

    const backLbl = HS.backTab === 'schedule' ? 'Lịch & BTVN' : 'Tổng quan';
    const backBar = `<div class="hs-backbar"><button type="button" class="hs-qbtn" data-a="hs-tab" data-v="${esc(HS.backTab || 'home')}">← Quay lại ${backLbl}</button><span>Tra cứu toàn bộ 24 chương · 431 kỹ năng</span></div>`;
    return `${backBar}<section class="hs-sk-hero">
      <div class="hs-card-h">
        <h2>${esc(chHeading)}</h2>
        <span style="font-size:12.5px;color:#475569">Đã mở <b>${chLearned.length}/${chTotal}</b> skill · Còn <b>${chUnlearned.length}</b> skill đang mờ</span>
      </div>
      <div class="hs-sk-bar"><i style="width:${pct}%"></i></div>
      <div class="hs-sk-tools">
        <div class="hs-tabs">${chBtns}</div>
        <div class="hs-tabs">
          <button type="button" class="hs-tab${f === 'all' ? ' on' : ''}" data-a="hs-sk-filter" data-v="all">Tất cả (${chTotal})</button>
          <button type="button" class="hs-tab${f === 'learned' ? ' on' : ''}" data-a="hs-sk-filter" data-v="learned">Đã học (${chLearned.length})</button>
          <button type="button" class="hs-tab${f === 'weak' ? ' on' : ''}" data-a="hs-sk-filter" data-v="weak">Cần ôn (${chReview.length})</button>
          <button type="button" class="hs-tab${f === 'locked' ? ' on' : ''}" data-a="hs-sk-filter" data-v="locked">Chưa học (${chUnlearned.length})</button>
        </div>
        <input type="search" id="hsSkSearch" class="hs-sk-search" value="${esc(HS.skSearch || '')}" placeholder="Tìm mã hoặc tên skill…">
      </div>
    </section>
    <div id="hsSkBody">${secsHtml || ''}${upHtml || ''}<div class="empty" id="hsSkEmpty" style="${!secsHtml && !upHtml ? '' : 'display:none'}">Không có kỹ năng phù hợp bộ lọc.</div></div>`;
  }
  function hsStudyHtml(snap) {
    const liveSecs = SECS.filter((s) => s.types && s.types.length);
    const curSecObj = liveSecs.find((s) => s.sec === HS.studySec) || liveSecs[0];
    if (curSecObj) HS.studySec = curSecObj.sec;
    const studyCh = String(HS.studySec || '14.2').split('.')[0];
    const types = (curSecObj && curSecObj.types) || [];
    if (!types.some((t) => t.code === HS.studyCode)) HS.studyCode = types[0] ? types[0].code : '';
    const studied = new Set(snap.log.map((e) => e.code));
    if (snap.prevHw && snap.prevHw[0] && snap.prevHw[0].items) snap.prevHw[0].items.forEach((x) => studied.add(x.code));
    const chTabs = LIVE_CHS().map((c) => `<button type="button" class="hs-tab${studyCh === String(c.num) ? ' on' : ''}" data-a="hs-study-ch" data-v="${esc(c.num)}">Ch.${esc(c.num)}</button>`).join('');
    const secPills = liveSecs.filter((s) => String(s.chNum) === studyCh).map((s) => {
      const sc = secCls(s.sec);
      return `<button type="button" class="hs-sec-pill ${sc}${s.sec === HS.studySec ? ' on' : ''}" data-a="hs-study-sec" data-v="${esc(s.sec)}"><b>${esc(s.sec)}</b><span>${esc(s.title)}</span></button>`;
    }).join('');
    const skChips = types.map((t) => {
      const on = t.code === HS.studyCode, seen = studied.has(t.code);
      return `<button type="button" class="hs-sk-chip${on ? ' on' : ''}${seen ? ' seen' : ''}" data-a="hs-study-code" data-v="${esc(t.code)}">${seen ? '✓ ' : ''}${esc(t.t)}</button>`;
    }).join('');
    const modeSw = `<div class="hs-tabs" style="margin-left:auto"><button type="button" class="hs-tab${HS.studyMode !== 'we' ? ' on' : ''}" data-a="hs-study-mode" data-v="learn">📖 Learn</button><button type="button" class="hs-tab${HS.studyMode === 'we' ? ' on' : ''}" data-a="hs-study-mode" data-v="we">📝 Worked example</button></div>`;
    const backLbl = HS.backTab === 'schedule' ? 'Lịch & BTVN' : 'Tổng quan';
    const backBar = `<div class="hs-backbar"><button type="button" class="hs-qbtn" data-a="hs-tab" data-v="${esc(HS.backTab || 'home')}">← Quay lại ${backLbl}</button><span>📖 Tự xem lý thuyết &amp; ví dụ mẫu</span></div>`;
    return `${backBar}<div class="hs-study-bar"><div class="hs-sec-pills"><div class="hs-tabs" role="tablist">${chTabs}</div>${secPills}${modeSw}</div><div class="hs-sk-chips">${skChips}</div></div>
      ${hsLiveLearnWeHtml(HS.studyMode, HS.studySec, HS.studyCode, 0, 1, false)}`;
  }

  function hsPlanList(snap, todayCls) {
    const isLiveSession = !!(HS.livePane || HS.q);
    if (isLiveSession && Array.isArray(HS.livePlan) && HS.livePlan.length) return HS.livePlan;
    const rawPlan = (snap.plan && snap.plan.length) ? snap.plan : ((todayCls && Array.isArray(todayCls.plan) && todayCls.plan.length) ? todayCls.plan : null);
    if (rawPlan) {
      return rawPlan.map((p) => ({
        sec: p.sec,
        code: p.code,
        title: (TYPE[p.code] || {}).t || p.code,
        done: !!(snap.manualDone && snap.manualDone[p.code]) || snap.log.some((e) => e.code === p.code && (e.ok || e.sol)),
        qids: Array.isArray(p.qids) ? p.qids.slice() : [],
      }));
    }
    if (Array.isArray(HS.livePlan) && HS.livePlan.length) return HS.livePlan;
    const baseSecs = (todayCls && todayCls.secs && todayCls.secs.length ? todayCls.secs : []);
    const secs = [...new Set([].concat(HS.liveSec ? [HS.liveSec] : [], baseSecs, ['14.2', '14.3']))].slice(0, HS.liveSec && !['14.2', '14.3'].includes(HS.liveSec) ? 3 : 2);
    const out = [];
    secs.forEach((sec) => {
      const m = secMeta(sec);
      if (!m || !m.types) return;
      m.types.slice(0, 4).forEach((t) => {
        out.push({
          sec,
          code: t.code,
          title: t.t,
          done: snap.log.some((e) => e.code === t.code && (e.ok || e.sol)),
        });
      });
    });
    return out;
  }

  function hsLiveSessionHtml(snap) {
    const sch = hsScheduleOf(snap), todayISO = isoLocal(new Date());
    const todayCls = sch.find((it) => !it.done && it.dateISO === todayISO) || sch.find((it) => !it.done);
    const gvMode = HS.livePane || (HS.q ? 'practise' : null);
    const isPaired = !!gvMode;
    const isDetour = isPaired && !!(HS.liveView || HS.liveDetour);
    const isPreClassPreview = !HS.waitPractice && (!isPaired || isDetour);
    const activeMode = HS.liveView || gvMode || 'learn';
    const planList = hsPlanList(snap, todayCls);
    const firstPlan = planList[0] || null;
    const activeSec = (isPaired && !isDetour
      ? (HS.liveSec || HS.sec)
      : (HS.livePracSec || (firstPlan && firstPlan.sec) || HS.liveSec || HS.sec || (todayCls && todayCls.secs && todayCls.secs[0]) || '14.3'));
    const sm = secMeta(activeSec) || SECS.find((s) => s.types && s.types.length);
    const useSec = sm ? sm.sec : '14.3';
    const types = (sm && sm.types) || [];
    const firstInSec = planList.find((p) => p.sec === useSec);
    const wantCode = (isPaired && !isDetour ? HS.liveCode : HS.livePracCode) || (firstInSec && firstInSec.code) || HS.liveCode || (types[0] && types[0].code) || '';
    const activeCode = types.some((t) => t.code === wantCode) ? wantCode : (types[0] ? types[0].code : '');
    const activeMeta = TYPE[activeCode] || {};
    const groups = [];
    planList.forEach((p, k) => {
      const last = groups[groups.length - 1];
      if (last && last.sec === p.sec) last.items.push({ p, k });
      else groups.push({ sec: p.sec, items: [{ p, k }] });
    });
    const curPlanIt = planList.find((p) => p.code === activeCode);
    const curPrepQids = (curPlanIt && Array.isArray(curPlanIt.qids)) ? curPlanIt.qids : [];
    const gvCode = isPaired ? (HS.liveCode || '') : '';
    const gvSec = isPaired ? (HS.liveSec || '') : '';

    let barLeft = '', barRight = '';
    const roadBtn = planList.length ? `<button type="button" class="hs-qbtn${HS.roadOpen ? ' on' : ''}" data-a="hs-road-toggle" title="Ẩn/hiện cột lộ trình hôm nay bên phải">📋 Lộ trình</button>` : '';
    if (isPaired) {
      const qPill = gvMode === 'practise' && !isDetour && HS.nq ? `<span class="hs-tag">Câu ${HS.nq}</span>` : '';
      const pausePill = HS.sessionPaused ? '<span class="hs-tag warn">⏸ Tạm dừng</span>' : '';
      const stText = isDetour ? `Đang xem mục khác · GV đang dạy ${gvSec}` : 'Đang học cùng thầy/cô';
      barLeft = `<div class="hs-live-info">
        <span class="hs-dot live"></span>
        <span class="hs-code">${esc(useSec)}</span>
        <b>${esc(activeMeta.t || (sm && sm.title) || '')}</b>
        ${qPill}${pausePill}
        <small style="color:#64748b;font-weight:500">· ${esc(stText)}</small>
      </div>`;
      const actionBtn = isDetour
        ? '<button type="button" class="hs-join-btn" data-a="hs-live-mode" data-v="follow">Theo thầy/cô ›</button>'
        : (gvMode !== 'learn' ? '<button type="button" class="hs-qbtn" data-a="hs-live-mode" data-v="learn">📖 Xem lý thuyết</button>' : '');
      barRight = `${actionBtn}${roadBtn}`;
    } else {
      const skPick = types.length > 1
        ? `<select class="hs-live-sel" id="hsLiveSel" data-s="${esc(useSec)}" aria-label="Chọn dạng bài">${types.map((t) => `<option value="${esc(t.code)}"${t.code === activeCode ? ' selected' : ''}>${esc(t.t)}</option>`).join('')}</select>`
        : `<b>${esc(activeMeta.t || (sm && sm.title) || '')}</b>`;
      barLeft = `<div class="hs-live-info">
        <span class="hs-dot blue"></span>
        <span class="hs-code">${esc(useSec)}</span>
        ${skPick}
        <span class="hs-tag" style="background:#f1f5f9;color:#475569">${HS.waitReason === 'ended' ? 'Buổi vừa kết thúc' : 'Chờ GV bắt đầu'}</span>
      </div>`;
      barRight = `<div class="hs-tabs" role="tablist">
        <button type="button" class="hs-tab${activeMode === 'learn' ? ' on' : ''}" data-a="hs-live-mode" data-v="learn">Learn</button>
        <button type="button" class="hs-tab${activeMode === 'we' ? ' on' : ''}" data-a="hs-live-mode" data-v="we">Worked example</button>
        <button type="button" class="hs-tab${activeMode === 'practise' ? ' on' : ''}" data-a="hs-live-mode" data-v="practise">${isPreClassPreview ? (curPrepQids.length ? `📌 Câu GV chuẩn bị (${curPrepQids.length})` : 'Xem trước đề') : 'Practise'}</button>
      </div>${roadBtn}`;
    }

    const topBar = `<section class="hs-live-bar">
      <div class="hs-live-bar-top">
        ${barLeft}
        ${barRight ? `<div class="hs-row-acts">${barRight}</div>` : ''}
      </div>
    </section>`;

    const planStripHtml = groups.length ? `<div class="hs-plan-strip" aria-label="Thanh lộ trình hôm nay">${groups.map((g) => {
      const sc = secCls(g.sec);
      const secT = (secMeta(g.sec) || {}).title || '';
      const dots = g.items.map(({ p, k }) => {
        const isGvNow = isPaired && gvCode === p.code;
        const isViewing = activeCode === p.code;
        return `<button type="button" class="hs-pl-dot${isGvNow ? ' on' : ''}${isViewing && !isGvNow ? ' viewing' : ''}${p.done ? ' dn' : ''}" data-a="hs-road-pick" data-s="${esc(p.sec)}" data-v="${esc(p.code)}" title="${esc(p.sec + ' · ' + p.title + (isGvNow ? ' (GV đang dạy)' : p.done ? ' (Đã xong)' : ' (Sắp học)'))}">${k + 1}</button>`;
      }).join('');
      return `<div class="rgrp ${sc}" title="${esc(g.sec + ' · ' + secT)}"><span class="rgrp-tag">${esc(g.sec)}</span><div class="rgrp-dots">${dots}</div></div>`;
    }).join('')}</div>` : '';

    const doneRoad = planList.filter((p) => p.done).length;
    const roadHtml = (HS.roadOpen && groups.length) ? `<aside class="hs-live-road" aria-label="Lộ trình hôm nay">
      <div class="hs-road-hd"><span>Lộ trình hôm nay</span><small style="color:#64748b">${doneRoad}/${planList.length} xong</small></div>
      ${groups.map((g) => {
        const secT = (secMeta(g.sec) || {}).title || '';
        const rows = g.items.map(({ p, k }) => {
          const isGvNow = isPaired && gvCode === p.code;
          const isViewing = activeCode === p.code;
          const badge = isGvNow ? '<span class="hs-tag ok" style="font-size:10px;padding:0 5px">GV</span>' : (p.done ? '<span style="color:#16a34a;font-size:11px">✓</span>' : '');
          return `<button type="button" class="hs-road-it${isGvNow ? ' now' : ''}${isViewing && !isGvNow ? ' viewing' : ''}${p.done ? ' dn' : ''}" data-a="hs-road-pick" data-s="${esc(p.sec)}" data-v="${esc(p.code)}" title="${esc(p.title)}">
            <span class="hs-road-num">${k + 1}</span>
            <span class="hs-road-ttl">${esc(p.title)}</span>
            ${badge}
          </button>`;
        }).join('');
        return `<div class="hs-road-grp"><div class="hs-road-gh"><span class="sec-tag ${secCls(g.sec)}">${esc(g.sec)}</span><span>${esc(secT)}</span></div>${rows}</div>`;
      }).join('')}
    </aside>` : '';

    const previewBannerHtml = !isPaired
      ? `<div class="hs-preview-banner">
          <div>${isPreClassPreview
            ? (HS.waitReason === 'ended'
              ? '<b>Buổi học vừa kết thúc</b> · Em có thể xem lại <b>Learn</b>, <b>Ví dụ mẫu</b> và các câu giáo viên đã chọn (ẩn đáp án tới buổi tới).'
              : '<b>⏳ Chờ GV bắt đầu</b> · Em có thể xem trước <b>Learn</b>, <b>Ví dụ mẫu</b> và câu giáo viên đã chuẩn bị (ẩn đáp án tới khi vào buổi).')
            : '<b>📝 Đang tự luyện</b> · Khi giáo viên bấm Vào buổi và đồng bộ, bài giảng sẽ tự động hiện tại đây.'}</div>
          <div class="hs-row-acts">${curPrepQids.length && activeMode !== 'practise' ? `<button type="button" class="hs-qbtn" data-a="hs-live-mode" data-v="practise">📌 Xem ${curPrepQids.length} câu GV chuẩn bị</button>` : ''}<button type="button" class="hs-qbtn" data-a="hs-tab" data-v="home">Về Trang chủ</button></div>
        </div>`
      : '';
    const wrapLive = (inner) => `${topBar}${planStripHtml}<div class="hs-live-grid${roadHtml ? '' : ' no-road'}"><div class="hs-live-main">${previewBannerHtml}${inner}</div>${roadHtml}</div>`;

    let content = '';
    if (activeMode === 'learn' || activeMode === 'we') {
      if (isPaired && !isDetour && gvMode === activeMode) {
        content = hsLiveLearnWeHtml(activeMode, useSec, activeCode, activeMode === 'learn' ? HS.liveLp : HS.liveWi, activeMode === 'learn' ? HS.liveLs : HS.liveWe, true);
      } else {
        HS.studySec = useSec;
        HS.studyCode = activeCode;
        content = hsLiveLearnWeHtml(activeMode, useSec, activeCode, 0, 1, false);
      }
      return wrapLive(content);
    }

    const hsHintsPanelHtml = (q, st) => {
      const nh = (q.hint || []).length, hCnt = Math.min(st.hints || 0, nh);
      if (!nh || hCnt <= 0 || st.hintsOpen === false) return '';
      return `<section class="prac-hints"><div class="prac-below-hd"><span>💡 Gợi ý từng bước (${hCnt}/${nh})</span><div class="prac-below-acts">${hCnt < nh ? `<button type="button" class="mini-b" data-a="hs-lp-hint" data-v="${esc(q.id)}">+ Gợi ý ${hCnt + 1}</button>` : ''}<button type="button" class="mini-b" data-a="hs-lp-hhide" data-v="${esc(q.id)}">Ẩn gợi ý</button></div></div><div class="prac-hints-grid">${(q.hint || []).slice(0, hCnt).map((ht, i) => {
        const sh = st.hshown && st.hshown[i];
        const rowsHtml = (ht.rows || []).map((r) => r.v === undefined ? `<div class="srow"><b>${r.k}</b>${r.s || ''}</div>` : (sh ? `<div class="srow"><b>${r.k}</b>${r.lhs ? r.lhs + ' = ' : ''}${esc(r.v)}</div>` : `<div class="srow"><b>${r.k}</b>${r.lhs ? r.lhs + ' = ?' : '…'}</div>`)).join('');
        const canShow = (ht.rows || []).some((r) => r.v !== undefined) && !sh;
        return `<div class="hs${sh ? ' done' : ''}"><div class="hn">Gợi ý ${i + 1}</div><div class="say">${ht.say}</div><div class="bls">${rowsHtml}${canShow ? `<button type="button" class="btn sm" data-a="hs-lp-hshow" data-v="${esc(q.id)}" data-h="${i}">Hiện bước</button>` : ''}</div></div>`;
      }).join('')}</div></section>`;
    };

    if (isPaired && HS.q && !isDetour) {
      cur = { q: HS.q, vals: HS.vals || [], fields: HS.fields || [], ok: HS.ok, fb: HS.fb, pick: HS.pick, wrong: HS.wrong || [], hints: 0, hs: [], sol: false, attempts: 0 };
      const q = HS.q, m = q.mode || 'pair', stP = HS.livePracSt[q.id] || {};
      const ro = !!HS.sessionPaused, inEx = !!HS.exam;
      const nhP = inEx ? 0 : (q.hint || []).length, hCntP = Math.min(stP.hints || 0, nhP), hOpenP = hCntP > 0 && stP.hintsOpen !== false;
      const hintBtnP = nhP > 0 && !inEx ? `<button type="button" class="btn sm${hOpenP ? ' on' : ''}" data-a="hs-lp-hint" data-v="${esc(q.id)}"${ro ? ' disabled' : ''}>💡 Gợi ý (${hCntP}/${nhP})</button>` : '';
      const exNotice = inEx ? '<div class="fb warn" style="margin-bottom:8px">📝 Bài thi đang diễn ra — không có gợi ý hoặc đáp án tới khi nộp bài.</div>' : '';
      const pauseNotice = ro ? '<div class="fb warn" style="margin-top:8px">⏸ Giáo viên đang tạm dừng buổi học — tạm khóa nộp bài.</div>' : '';
      const fb = hsLiveFbHtml(HS.fb, HS.ok, HS.gvOverride, HS.canonAns);
      const sendBtn = !['mcq', 'open', 'draw'].includes(m) && !HS.ok && !ro ? `<button class="btn pri" data-a="hs-send">${inEx ? 'Lưu đáp án' : 'Gửi đáp án ›'}</button>` : '';
      const actsRow = (sendBtn || hintBtnP) ? `<div class="acts">${sendBtn}${hintBtnP}</div>` : '';
      const card = `<div class="q-col"><div class="q">${exNotice}<div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}${inputsHtml(q, ro)}${actsRow}${pauseNotice}${fb}</div>${inEx ? '' : hsHintsPanelHtml(q, stP)}${!inEx && HS.sol ? `<div class="prac-sol"><div class="prac-below-hd"><span>✅ Lời giải chi tiết</span></div><div class="fb ok" style="margin:0 0 6px">Đáp án: ${HS.ans}</div>${stepsHtml(HS.steps || [])}</div>` : ''}</div>`;
      content = `<div class="${q.fig ? 'grid2' : ''}">${card}${q.fig ? `<div class="fig">${q.fig}</div>` : ''}</div>`;
      return wrapLive(content);
    }

    const P = window.M3P && window.M3P[useSec];
    if (!P) {
      ensurePack(useSec, () => { if (ROLE === 'hs') renderStudent(); });
      return wrapLive(`<div class="empty">Đang tải bài tập ${esc(useSec)}…</div>`);
    }
    const T = P.types.find((t) => t.code === activeCode) || P.types[0];
    const allPool = T ? allQs(T) : [];
    const lvPool = allPool.filter((x) => lvOf(x) === HS.livePracLv);
    const byId = new Map(allPool.map((x) => [x.id, x]));
    const pinnedQs = isPreClassPreview ? curPrepQids.map((id) => byId.get(id)).filter(Boolean) : [];
    const basePool = lvPool.length ? lvPool : allPool;
    const qs = pinnedQs.length ? pinnedQs : (isPreClassPreview ? basePool.slice(0, 3) : basePool);
    if (!qs.length) return wrapLive('<div class="empty">Chưa có câu hỏi Practise cho dạng này.</div>');
    const idx = ((HS.livePracIdx % qs.length) + qs.length) % qs.length;
    const q = qs[idx];
    const st = HS.livePracSt[q.id] || {};
    const m = q.mode || 'pair';
    const nh = (q.hint || []).length;
    const hCnt = Math.min(st.hints || 0, nh);
    const hOpen = hCnt > 0 && st.hintsOpen !== false;
    const hintBtn = (!isPreClassPreview && nh > 0) ? `<button type="button" class="btn sm${hOpen ? ' on' : ''}" data-a="hs-lp-hint" data-v="${esc(q.id)}">💡 Gợi ý (${hCnt}/${nh})</button>` : '';
    const previewLockNote = isPreClassPreview
      ? `<div class="hs-spoiler-lock">🔒 Đáp án &amp; lời giải được giữ kín đến khi giáo viên bắt đầu buổi — dùng <b>Bảng nháp</b> hoặc giấy để chuẩn bị trước.</div>`
      : '';
    let workHtml = '';
    if (isPreClassPreview) {
      if (m === 'mcq') {
        workHtml = `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => `<div class="mcq-item"><button type="button" class="opt" disabled style="cursor:default"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button></div>`).join('')}</div>${previewLockNote}`;
      } else if (m === 'open' || m === 'draw') {
        workHtml = `<div class="selfbox">${m === 'draw' ? 'Làm nháp trên Bảng nháp hoặc giấy — thầy/cô sẽ chữa khi vào buổi.' : 'Đọc đề và chuẩn bị hướng giải ra giấy hoặc Bảng nháp.'}</div>${previewLockNote}`;
      } else {
        const vals = Array.isArray(st.vals) ? st.vals : [];
        const ins = hsMultiInputsHtml(q, vals, 'lpi', q.id);
        const kbBtn = kbToggleBtnHtml();
        const kbBar = mathKbBarHtml(MATH_KB_OPEN, symsForQ(q), ` data-lpi="${esc(q.id)}"`);
        workHtml = `<div class="ans${m === 'labels' ? ' is-labels' : ''}">${ins}${kbBtn}</div>${kbBar}${previewLockNote}`;
      }
    } else if (m === 'mcq') {
      workHtml = `<div class="${mcqWrapCls(q.mcq)}">${(q.mcq || []).map((o) => {
        const cls = st.pick === o.id ? (o.correct ? 'ok' : 'bad') : '';
        const showWhy = st.pick === o.id && o.why;
        return `<div class="mcq-item"><button type="button" class="opt ${cls}" data-a="hs-lp-opt" data-qid="${esc(q.id)}" data-v="${esc(o.id)}"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button>${showWhy ? `<div class="why">${o.why}</div>` : ''}</div>`;
      }).join('')}</div>` + `<div class="acts" style="margin-top:8px">${hintBtn}<button type="button" class="btn sm" data-a="hs-lp-sol" data-v="${esc(q.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>`;
    } else if (m === 'open' || m === 'draw') {
      workHtml = `<div class="selfbox">${m === 'draw' ? 'Làm trên giấy hoặc Bảng nháp rồi đối chiếu đáp án.' : 'Làm ra giấy rồi đối chiếu đáp án.'}</div><div class="acts"><button type="button" class="btn ok sm" data-a="hs-lp-self" data-qid="${esc(q.id)}" data-v="ok">Em làm đúng</button>${hintBtn}<button type="button" class="btn sm" data-a="hs-lp-sol" data-v="${esc(q.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}`;
    } else {
      const vals = Array.isArray(st.vals) ? st.vals : [];
      const ins = hsMultiInputsHtml(q, vals, 'lpi', q.id);
      const kbBtn = !st.ok ? kbToggleBtnHtml() : '';
      const kbBar = !st.ok ? mathKbBarHtml(MATH_KB_OPEN, symsForQ(q), ` data-lpi="${esc(q.id)}"`) : '';
      workHtml = `<div class="ans${m === 'labels' ? ' is-labels' : ''}">${ins}${kbBtn}<button type="button" class="btn pri sm" data-a="hs-lp-chk" data-v="${esc(q.id)}">Kiểm tra</button>${hintBtn}<button type="button" class="btn sm" data-a="hs-lp-sol" data-v="${esc(q.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>${kbBar}${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}`;
    }
    const solTxt = q.ans || ((q.mcq || []).find((o) => o.correct) || {}).body || '—';
    const lvTabs = (!isPreClassPreview || !pinnedQs.length) ? LV.map((lv) => `<button type="button" class="lv${HS.livePracLv === lv ? ' on' : ''}" data-a="hs-lp-lv" data-v="${lv}">${lv}</button>`).join('') : '';
    const qDots = isPreClassPreview && qs.length > 1
      ? `<div class="hs-q-dots">${qs.map((_, i) => `<button type="button" class="hs-q-dot${i === idx ? ' on' : ''}${pinnedQs.length ? ' pin' : ''}" data-a="hs-lp-jump" data-v="${i}">${i + 1}</button>`).join('')}</div>`
      : '';
    const pinTag = isPreClassPreview && pinnedQs.length
      ? `<span class="hs-tag" style="background:#dbeafe;color:#1d4ed8">📌 Câu GV chuẩn bị</span>`
      : (isPreClassPreview ? `<span class="hs-tag" style="background:#f1f5f9;color:#475569">Xem trước (${lvOf(q) || HS.livePracLv})</span>` : '');
    const hsHintsBlk = isPreClassPreview ? '' : hsHintsPanelHtml(q, st);
    const hsSolBlk = (!isPreClassPreview && st.showSol) ? `<section class="prac-sol"><div class="prac-below-hd"><span>✅ Lời giải chi tiết</span><div class="prac-below-acts"><button type="button" class="mini-b" data-a="hs-lp-sol" data-v="${esc(q.id)}">Ẩn đáp án</button></div></div><div class="fb ok" style="margin:0 0 6px">Đáp án: ${solTxt}</div>${q.solFig ? `<div class="qfig" style="margin:6px auto;max-width:290px">${q.solFig}</div>` : ''}${stepsHtml(q.steps || [])}</section>` : '';
    const card = `<div class="q-col"><div class="q">
      <div class="hs-prac-hd">
        <div class="hs-row-acts">${pinTag}${lvTabs}${qDots}<span class="hs-qrow-meta">Câu ${idx + 1}/${qs.length}</span></div>
        <div class="hs-row-acts">
          <button type="button" class="hs-qbtn" data-a="hs-lp-pad" data-s="${esc(useSec)}" data-c="${esc(activeCode)}" data-v="${esc(q.id)}">Bảng nháp</button>
          <button type="button" class="btn sm" data-a="hs-lp-next">Câu tiếp ›</button>
        </div>
      </div>
      <div class="prompt">${q.p}</div>${(q.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}
      ${workHtml}
    </div>${hsHintsBlk}${hsSolBlk}</div>`;
    const visFig = q.fig || (st.ok && q.solFig) || '';
    return wrapLive(`<div class="${visFig ? 'grid2' : ''}">${card}${visFig ? `<div class="fig">${visFig}</div>` : ''}</div>`);
  }

  function hsResolveModalQs(m) {
    if (!m) return { P: null, T: null, origQ: null, simQ: null, simCount: 0 };
    const P = window.M3P && window.M3P[m.sec];
    const T = P && (P.types.find((t) => t.code === m.code) || P.types[0]);
    const pool = T ? allQs(T) : [];
    let origQ = m.qid ? pool.find((x) => x.id === m.qid) : null;
    if (!origQ && pool.length) {
      const lvPool = pool.filter((x) => lvOf(x) === m.lv);
      const usePool = lvPool.length ? lvPool : pool;
      origQ = usePool[((Math.max(1, m.n || 1) - 1) % usePool.length)];
    }
    const baseLv = origQ ? lvOf(origQ) : (m.lv || 'Medium');
    const others = pool.filter((x) => !origQ || x.id !== origQ.id);
    const sameLv = others.filter((x) => lvOf(x) === baseLv);
    const restLv = others.filter((x) => lvOf(x) !== baseLv);
    const ordered = sameLv.concat(restLv);
    const simPool = ordered.length ? ordered : pool;
    const simQ = simPool.length ? simPool[((m.simIdx || 0) % simPool.length + simPool.length) % simPool.length] : null;
    return { P, T, origQ, simQ, simCount: simPool.length };
  }
  function hsWrongModalHtml() {
    const m = HS.qModal;
    if (!m) return '';
    const { P, T, origQ, simQ, simCount } = hsResolveModalQs(m);
    if (!P) {
      ensurePack(m.sec, () => { if (ROLE === 'hs') renderStudent(); });
      return `<div class="hs-qmodal-ovl" data-a="hs-qm-bg"><div class="hs-qmodal" role="dialog" aria-modal="true"><div class="hs-qm-hd"><div class="hs-row-t"><span class="hs-code">${esc(m.code)}</span><b>${esc(m.label)} · Câu ${m.n}</b></div><button type="button" class="hs-qbtn" data-a="hs-qm-close">Đóng ×</button></div><div class="empty">Đang tải đề ${esc(m.sec)}…</div></div></div>`;
    }
    const stTag = m.st === 'bad' ? '<span class="hs-tag bad">Sai</span>' : m.st === 'ok' ? '<span class="hs-tag ok">Đúng</span>' : '<span class="hs-tag">Chưa làm</span>';
    const noteHtml = m.note ? `<div class="hs-qm-note"><b>Ghi chú / lỗi sai:</b> ${esc(m.note)}</div>` : '';

    let origHtml = '<div class="hs-qm-card orig"><div class="hs-qm-eyebrow"><span>Không tìm thấy đề gốc cho dạng này.</span></div></div>';
    if (origQ) {
      const origSolTxt = origQ.ans || ((origQ.mcq || []).find((o) => o.correct) || {}).body || '—';
      const origMcq = origQ.mode === 'mcq' && origQ.mcq && origQ.mcq.length
        ? `<div class="hs-row-acts" style="gap:6px">${origQ.mcq.map((o) => `<span class="hs-tag">${esc(String(o.id).toUpperCase())}. ${o.lead || ''}${o.body}</span>`).join('')}</div>`
        : '';
      origHtml = `<div class="hs-qm-card orig">
        <div class="hs-qm-eyebrow">
          <span>${m.st === 'bad' ? 'CÂU ĐÃ LÀM SAI' : 'CÂU ĐÃ CHỌN'}${origQ.ref ? ` · ${esc(origQ.ref)}` : ''}</span>
          <button type="button" class="hs-qbtn" data-a="hs-qm-orig-sol">${m.showOrigSol ? 'Ẩn lời giải' : 'Xem lời giải'}</button>
        </div>
        <div class="hs-qm-prompt">${origQ.p}</div>
        ${(origQ.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}
        ${origMcq}
        ${origQ.fig ? `<div class="hs-qm-fig">${origQ.fig}</div>` : ''}
        ${m.showOrigSol ? `<div class="fb ok">Đáp án: ${origSolTxt}</div>${stepsHtml(origQ.steps || [])}` : ''}
      </div>`;
    }

    let simHtml = '<div class="hs-qm-card sim"><div class="hs-qm-eyebrow"><span>Chưa có câu tương tự cho dạng này.</span></div></div>';
    if (simQ) {
      const st = HS.qmSimSt[simQ.id] || {};
      const smMode = simQ.mode || 'pair';
      const simSolTxt = simQ.ans || ((simQ.mcq || []).find((o) => o.correct) || {}).body || '—';
      let simWork = '';
      if (smMode === 'mcq') {
        simWork = `<div class="${mcqWrapCls(simQ.mcq)}">${(simQ.mcq || []).map((o) => {
          const cls = st.pick === o.id ? (o.correct ? 'ok' : 'bad') : '';
          const showWhy = st.pick === o.id && o.why;
          return `<div class="mcq-item"><button type="button" class="opt ${cls}" data-a="hs-qm-opt" data-qid="${esc(simQ.id)}" data-v="${esc(o.id)}"><span class="oid">${esc(String(o.id).toUpperCase())}</span><span>${o.lead || ''}${o.body}</span></button>${showWhy ? `<div class="why">${o.why}</div>` : ''}</div>`;
        }).join('')}</div>` + `<div class="acts" style="margin-top:6px"><button type="button" class="hs-qbtn" data-a="hs-qm-sim-sol" data-v="${esc(simQ.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>`;
      } else if (smMode === 'open' || smMode === 'draw') {
        simWork = `<div class="selfbox">${smMode === 'draw' ? 'Làm nháp rồi đối chiếu đáp án bên dưới.' : 'Giải ra giấy rồi đối chiếu đáp án bên dưới.'}</div><div class="acts"><button type="button" class="btn ok sm" data-a="hs-qm-self" data-qid="${esc(simQ.id)}">Em làm đúng</button><button type="button" class="hs-qbtn" data-a="hs-qm-sim-sol" data-v="${esc(simQ.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}`;
      } else {
        const vals = Array.isArray(st.vals) ? st.vals : [];
        const ins = hsMultiInputsHtml(simQ, vals, 'qmi', simQ.id);
        simWork = `<div class="ans">${ins}<button type="button" class="btn pri sm" data-a="hs-qm-chk" data-v="${esc(simQ.id)}">Kiểm tra</button><button type="button" class="hs-qbtn" data-a="hs-qm-sim-sol" data-v="${esc(simQ.id)}">${st.showSol ? 'Ẩn đáp án' : 'Xem đáp án'}</button></div>${st.fb ? `<div class="fb ${st.fb.k}">${esc(st.fb.t)}</div>` : ''}`;
      }
      simHtml = `<div class="hs-qm-card sim">
        <div class="hs-qm-eyebrow">
          <span>LÀM THÊM CÂU TƯƠNG TỰ · ${esc(m.code)} · ${esc(lvOf(simQ))}</span>
          <div class="hs-row-acts">
            <button type="button" class="hs-qbtn" data-a="hs-qm-sim-next"${simCount <= 1 ? ' disabled' : ''}>Đổi câu khác ↻</button>
            <button type="button" class="hs-link" data-a="hs-sk-prac" data-s="${esc(m.sec)}" data-v="${esc(m.code)}">Luyện tiếp ở Trong buổi ›</button>
          </div>
        </div>
        <div class="hs-qm-prompt">${simQ.p}</div>
        ${(simQ.eq || []).map((e) => `<div class="eq">${e}</div>`).join('')}
        ${simQ.fig ? `<div class="hs-qm-fig">${simQ.fig}</div>` : ''}
        ${simWork}
        ${st.showSol ? `<div class="fb ok">Đáp án: ${simSolTxt}</div>${stepsHtml(simQ.steps || [])}` : ''}
      </div>`;
    }

    return `<div class="hs-qmodal-ovl" data-a="hs-qm-bg">
      <div class="hs-qmodal" role="dialog" aria-modal="true" data-code="${esc(m.code)}" data-orig-id="${esc(origQ ? origQ.id : '')}" data-sim-id="${esc(simQ ? simQ.id : '')}">
        <div class="hs-qm-hd">
          <div class="hs-row-t">
            <span class="hs-code">${esc(m.code)}</span>
            <b>${esc(T ? T.t : m.code)}</b>
            <span class="hs-row-sub">· ${esc(m.label)} · Câu ${m.n} (${esc(m.lv)})${m.s ? ' · ' + fmtSec(m.s) : ''}</span>
            ${stTag}
          </div>
          <button type="button" class="hs-qbtn" data-a="hs-qm-close">Đóng ×</button>
        </div>
        ${noteHtml}
        ${origHtml}
        ${simHtml}
      </div>
    </div>`;
  }

  function renderStudent() {
    if (padRO) { padRO.disconnect(); padRO = null; }
    const snap = readTeacherSnap();
    const skSum = buildSkillSummary(snap, hsScheduleOf(snap));
    document.title = `Portal ${snap.studentName} · v5+ Demo`;
    const h = HS;
    const padQ = h.q || h.localPadQ;
    if (h.pad && padQ) {
      const lpSt = h.q ? null : (h.livePracSt[padQ.id] = h.livePracSt[padQ.id] || { vals: [] });
      cur = h.q
        ? { q: padQ, vals: h.vals || [], fields: h.fields || [], ok: h.ok, fb: h.fb, pick: h.pick, wrong: h.wrong || [], hints: 0, hs: [], sol: false, attempts: 0 }
        : { q: padQ, vals: Array.isArray(lpSt.vals) ? lpSt.vals : [], fields: lpSt.fields || [], ok: !!lpSt.ok, fb: lpSt.fb || null, pick: lpSt.pick || '', wrong: lpSt.wrong || [], hints: 0, hs: [], sol: !!lpSt.showSol, attempts: 0 };
      $('#app').className = 'wrap stu sb-active';
      $('#app').innerHTML = scratchStudioHtml(true);
      mountPad();
      const i = $('.sb-qpane .qinp'); if (i && !cur.ok && h.focus) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
      return;
    }
    const nav = hsNavHtml(snap, skSum);
    let body = '';
    if (h.tab === 'home') {
      body = hsHomePortalHtml(snap, skSum);
    } else if (h.tab === 'skills') {
      body = hsSkillsHtml(snap, skSum);
    } else if (h.tab === 'schedule') {
      body = hsScheduleHtml(snap);
    } else if (h.tab === 'study') {
      body = hsStudyHtml(snap);
    } else {
      body = hsLiveSessionHtml(snap);
    }
    const hasRoad = h.tab === 'live' && h.roadOpen;
    $('#app').className = 'wrap stu' + (hasRoad ? ' hs-has-road' : '') + scaleCls(HS.uiScale || 100);
    $('#app').innerHTML = nav + body + hsWrongModalHtml();
    applyLayers();
    if (h.tab === 'live' && !h.liveView && !h.liveDetour && h.livePane !== 'learn' && h.livePane !== 'we' && h.q) {
      const i = $('.qinp'); if (i && !h.ok && h.focus) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    }
  }

  // ---------- Sổ liên lạc Phụ huynh (?role=ph&stu=...) · Tổng quan 1 trang, Chỉ đọc ----------
  let PH = { schFilter: 'all', chSel: null, chFilter: 'all', etOpen: false, copied: false, openSess: {}, showFutureBySess: {}, showAllSess: false };
  const PH_ROUTE_DOMAINS = [
    { id: 'num', name: 'Số học & Tỉ lệ', sub: '6 chương nền tảng & tỉ lệ', color: '#2563eb', chs: [1, 5, 9, 13, 17, 21] },
    { id: 'alg', name: 'Đại số & Đồ thị', sub: '6 chương phương trình & hàm số', color: '#7c3aed', chs: [2, 6, 10, 14, 18, 22] },
    { id: 'geo', name: 'Hình học & Lượng giác', sub: '6 chương hình phẳng & lượng giác', color: '#0d9488', chs: [3, 7, 11, 15, 19, 23] },
    { id: 'sta', name: 'Xác suất & Thống kê', sub: '6 chương dữ liệu & xác suất', color: '#db2777', chs: [4, 8, 12, 16, 20, 24] },
  ];
  function phReadJSON(k) {
    try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function phContext() {
    const r = phReadJSON(ROSTER_KEY);
    const seed = defaultRosterSeed();
    const list = (r && Array.isArray(r.list) && r.list.length) ? r.list : seed.list;
    const rawStu = QSP.get('stu');
    const reqId = rawStu || 'stu_phuc';
    const matched = list.find((x) => x.id === reqId);
    if (rawStu && !matched) return { notFound: true, reqId };
    const stu = matched || list[0];
    const savedS = phReadJSON(KEY);
    const useSavedS = !!(savedS && savedS.studentId && savedS.studentId === stu.id);
    const isPhuc = stu.id === 'stu_phuc';
    const todayISO = isoLocal(new Date());
    const liveFlag = !!(useSavedS ? savedS.sessionLive : stu.sessionLive);
    const liveStart = +(useSavedS ? savedS.sessionStartedAt : stu.sessionStartedAt) || 0;
    const isLiveNow = !!(liveFlag && liveStart && isoLocal(new Date(liveStart)) === todayISO);
    const isPausedNow = !!(isLiveNow && (useSavedS ? savedS.sessionPaused : stu.sessionPaused));
    const snap = {
      studentName: (useSavedS && savedS.studentName) || stu.name || 'Học sinh',
      sessionStartedAt: liveStart,
      log: isLiveNow ? [] : ((useSavedS ? savedS.log : stu.log) || []).slice(),
      prevHw: (useSavedS && savedS.prevHw && savedS.prevHw.length) ? savedS.prevHw : ((stu.prevHw && stu.prevHw.length) ? stu.prevHw : (isPhuc ? seedPrev() : [])),
      hw: ((useSavedS ? savedS.hw : stu.hw) || []).slice(),
      flags: (useSavedS ? savedS.flags : stu.flags) || {},
      plan: ((useSavedS ? savedS.plan : stu.plan) || []).slice(),
      manualDone: (useSavedS ? savedS.manualDone : stu.manualDone) || {},
    };
    snap.planSecs = [...new Set((snap.plan || []).map((p) => p && p.sec).filter(Boolean))];
    let sch;
    if (isPhuc) {
      const rawSch = phReadJSON(HS_SCH_KEY);
      const baseSch = defaultSchedule(snap);
      if (Array.isArray(rawSch)) {
        const bySeed = {};
        baseSch.forEach((s) => { bySeed[s.id] = s; });
        sch = rawSch.map((it) => {
          const ref = bySeed[it.id];
          if (!ref) return it;
          return Object.assign({}, it, {
            classwork: Array.isArray(it.classwork) ? it.classwork : ref.classwork,
            hwItems: Array.isArray(it.hwItems) ? it.hwItems : ref.hwItems,
          });
        });
        if (sch.length) migrateScheduleList(sch);
      } else {
        sch = baseSch;
      }
    } else {
      sch = Array.isArray(stu.schedule) ? stu.schedule.slice() : [];
    }
    sch.sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
    const hsHwMap = phReadJSON(HS_HW_KEY + '_' + stu.id) || (isPhuc ? phReadJSON(HS_HW_KEY) : null) || {};
    const curHwDone = snap.hw.filter((h) => {
      const d = h && hsHwMap[h.id];
      return !!(d && (d.ok || d.pick || d.selfGraded || (d.fb && d.fb.k === 'bad')));
    }).length;
    const curHwRight = snap.hw.filter((h) => !!(h && hsHwMap[h.id] && hsHwMap[h.id].ok)).length;
    const curHwSt = { total: snap.hw.length, done: curHwDone, right: curHwRight, map: hsHwMap };
    const sum = buildSkillSummary(snap, sch);
    const et = entranceTestFor(stu);
    const hwSt = latestHwStatsFor(stu, snap, sch);
    const chSums = SYLLABUS24.map((ch) => ({ ch, m: chapterSummaryFor(ch, stu, sum) }));
    const chDone = chSums.filter((x) => x.m.status === 'done').length;
    const chRev = chSums.filter((x) => x.m.status === 'review').length;
    const chStarted = chSums.filter((x) => x.m.status !== 'todo').length;
    const otherNames = list.filter((x) => x && x.id !== stu.id && x.name).map((x) => String(x.name).trim()).filter((nm) => nm.length >= 2);
    const phCleanComment = (txt) => {
      const s = String(txt || '').trim();
      if (!s) return '';
      if (otherNames.some((nm) => s.includes(nm) && (!stu.name || !s.includes(stu.name)))) return '';
      return s;
    };
    const isJunkDoneSess = (it) => {
      const cwTot = (it.classwork || []).reduce((a, x) => a + (x.qCount || (x.qs ? x.qs.length : 0)), 0);
      const hwTot = (it.hwItems || []).reduce((a, h) => a + (h.qs || []).length, 0);
      const cmt = phCleanComment(it.teacherComment);
      return cwTot === 0 && hwTot === 0 && !cmt && /^(0|1)\s*phút$/i.test(String(it.dur || '').trim());
    };
    const doneSessions = sch
      .filter((it) => it && it.done && !isJunkDoneSess(it))
      .map((it) => Object.assign({}, it, { cleanComment: phCleanComment(it.teacherComment) }))
      .sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)) || String(b.time).localeCompare(String(a.time)));
    const upcomingSessions = sch
      .filter((it) => it && !it.done && String(it.dateISO || '') >= todayISO)
      .sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)) || String(a.time).localeCompare(String(b.time)));
    return { stu, snap, sch, sum, et, hwSt, curHwSt, chSums, chDone, chRev, chStarted, todayISO, doneSessions, upcomingSessions, isLiveNow, isPausedNow };
  }
  function phBuildShareText(ctx) {
    if (ctx.notFound) return '';
    const { stu, sum, et, hwSt, curHwSt, chDone, chRev, chStarted, doneSessions, upcomingSessions } = ctx;
    const totQ = sum.all.reduce((a, r) => a + r.n, 0), totOk = sum.all.reduce((a, r) => a + r.ok, 0);
    const acc = totQ ? `${Math.round((totOk * 100) / totQ)}% (${totOk}/${totQ} câu)` : 'Chưa có bài chấm';
    const last = doneSessions[0], nxt = upcomingSessions[0];
    return [
      `Sổ liên lạc học tập — ${stu.name} (${stu.grade || 'IGCSE 0580'})`,
      `• Lộ trình 24 chương: đã mở ${chStarted}/${SYLLABUS24.length} chương (${chDone} nắm chắc${chRev ? `, ${chRev} cần lưu ý` : ''}) · Tỉ lệ đúng chung ${acc} (${doneSessions.length} buổi đã học)`,
      `• Chất lượng BTVN gần nhất: ${hwSt.total ? `${hwSt.done}/${hwSt.total} đã làm (${hwSt.right} đúng)` : 'Chưa giao'}${curHwSt.total ? ` · BTVN mới giao: ${curHwSt.done}/${curHwSt.total} đã làm (${curHwSt.right} đúng)` : ''}`,
      et.score != null ? `• Đánh giá đầu vào: ${et.score}/${et.total} (${et.pct}% · ${et.band})` : '• Đánh giá đầu vào: Chưa đánh giá',
      last ? `• Buổi gần nhất (${fmtISO(last.dateISO)}${last.dur ? ' · ' + last.dur : ''}): ${[...new Set((last.secs || []).map((s) => (secMeta(s) || {}).tv || (secMeta(s) || {}).title || '').filter(Boolean))].join(', ')}` : '',
      last && last.cleanComment ? `• Nhận xét buổi gần nhất: ${last.cleanComment}` : '',
      nxt ? `• Buổi sắp tới (${fmtISO(nxt.dateISO)} ${nxt.time}): ${[...new Set((nxt.secs || []).map((s) => (secMeta(s) || {}).tv || (secMeta(s) || {}).title || '').filter(Boolean))].join(', ')}` : '',
      stu.teacherNote ? `• Nhận xét của giáo viên: ${stu.teacherNote}` : '',
    ].filter(Boolean).join('\n');
  }
  const phSecName = (sec) => {
    const sm = secMeta(sec) || {};
    return sm.tv || sm.title || `Mục ${sec}`;
  };
  const phCleanList = (arr) => [...new Set((arr || []).map((x) => String(x || '').trim()).filter(Boolean))];
  function phNavHtml(ctx) {
    const { stu, doneSessions, isLiveNow, isPausedNow } = ctx;
    const last = doneSessions[0];
    const statusPill = isPausedNow
      ? '<span class="ph-status is-warn">⏸ Tạm dừng buổi học</span>'
      : isLiveNow
        ? '<span class="ph-status is-live"><i class="hs-dot live"></i> Đang học trực tiếp</span>'
        : last
          ? `<span class="ph-status is-ok">✓ Cập nhật ${esc(fmtISO(last.dateISO))}</span>`
          : '<span class="ph-status">Hồ sơ mới</span>';
    const prevBar = QSP.get('preview') === 'gv'
      ? `<div class="ph-prev-bar">
          <span>👁️ <b>Chế độ xem trước của Giáo viên</b> · Đây là giao diện tổng quan chỉ đọc mà Phụ huynh của <b>${esc(stu.name)}</b> nhìn thấy</span>
          <button type="button" class="hs-qbtn" data-a="ph-back-gv">← Quay lại Portal GV</button>
        </div>`
      : '';
    return `${prevBar}<nav class="ph-nav" aria-label="Sổ liên lạc Phụ huynh">
      <div class="ph-brand" style="--stu-c:${esc(stu.color || '#2563eb')}">
        <span class="gv-ava">${esc((stu.name || 'H').slice(0, 1).toUpperCase())}</span>
        <div class="ph-brand-t">
          <div class="ph-brand-top"><b>Sổ liên lạc · ${esc(stu.name)}</b>${statusPill}</div>
          <small>${esc(stu.grade || 'IGCSE 0580')}${stu.target ? ' · ' + esc(stu.target) : ''}</small>
        </div>
      </div>
      <div class="ph-quick-nav">
        <a href="#ph-route" class="ph-qjump">Lộ trình 24 chương</a>
        <a href="#ph-sessions" class="ph-qjump">Lịch &amp; Buổi học (${doneSessions.length})</a>
      </div>
      <div class="ph-acts">
        <button type="button" class="hs-qbtn" data-a="ph-copy">${PH.copied ? 'Đã sao chép ✓' : '📋 Sao chép'}</button>
        <button type="button" class="hs-qbtn" data-a="ph-print">🖨 In / PDF</button>
      </div>
    </nav>`;
  }
  function phTopSummaryHtml(ctx) {
    const { stu, snap, sum, et, hwSt, curHwSt, chDone, chRev, chStarted, todayISO, doneSessions, upcomingSessions, isLiveNow, isPausedNow } = ctx;
    const totQ = sum.all.reduce((a, r) => a + r.n, 0), totOk = sum.all.reduce((a, r) => a + r.ok, 0);
    const acc = totQ ? Math.round((totOk * 100) / totQ) : null;
    const hwPct = hwSt.total ? Math.round((hwSt.done * 100) / hwSt.total) : 0;
    const hwRightPct = hwSt.total ? Math.round((hwSt.right * 100) / hwSt.total) : 0;
    const hwBarCls = hwRightPct >= 75 ? '' : hwRightPct >= 45 ? 'is-warn' : 'is-bad';
    const nxt = upcomingSessions[0] || null;

    const liveBanner = isPausedNow
      ? '<div class="ph-live-bar"><span>⏸ <b>Buổi học trực tiếp đang tạm dừng.</b></span><small>Thầy/cô sẽ tiếp tục và cập nhật tổng kết sau khi kết thúc buổi.</small></div>'
      : isLiveNow
        ? '<div class="ph-live-bar"><span><i class="hs-dot live"></i> <b>Con đang trong buổi học trực tiếp với giáo viên.</b></span><small>Kết quả buổi hôm nay sẽ được cập nhật tự động sau khi chốt buổi.</small></div>'
        : '';

    const kpis = `<section class="ph-kpis" aria-label="Chỉ số tổng quan">
      <div class="hs-kpi"><small>Buổi học đã chốt</small><b>${doneSessions.length} buổi</b><div class="hs-kpi-sub">${nxt ? `Buổi tới: ${nxt.dateISO === todayISO ? 'Hôm nay' : fmtISO(nxt.dateISO)} · ${esc(nxt.time)}` : 'Chưa xếp buổi tiếp theo'}</div></div>
      <div class="hs-kpi"><small>Tiến độ &amp; nắm bài</small><b>${chStarted}/${SYLLABUS24.length} chương</b><div class="hs-kpi-sub">${totQ ? `${chDone} nắm chắc · ${totOk}/${totQ} câu đúng (${acc}%)` : `${chDone} chương nắm chắc${chRev ? ` · ${chRev} cần lưu ý` : ''}`}</div></div>
      <div class="hs-kpi"><small>Chất lượng BTVN gần nhất</small><b>${hwSt.total ? `${hwSt.done}/${hwSt.total} đã làm` : (curHwSt.total ? `${curHwSt.done}/${curHwSt.total} câu mới` : 'Chưa giao')}</b>${hwSt.total ? `<div class="ph-bar"><i class="${hwBarCls}" style="width:${hwPct}%"></i></div><div class="hs-kpi-sub">${hwSt.right}/${hwSt.total} câu đúng (${hwRightPct}%)${curHwSt.total ? ` · +${curHwSt.total} câu mới` : ''}</div>` : `<div class="hs-kpi-sub">${curHwSt.total ? `${curHwSt.right}/${curHwSt.total} câu đúng (mới giao)` : 'Chưa có bài tồn'}</div>`}</div>
      <div class="hs-kpi"><small>Đánh giá đầu vào</small><b>${et.score != null ? `${et.score}/${et.total}` : 'Chưa đánh giá'}</b><div class="hs-kpi-sub">${et.pct != null ? `${et.pct}% · ${esc(et.band)}` : 'Chưa có bài kiểm tra'}</div></div>
    </section>`;

    const curHwTopics = phCleanList(snap.hw.map((h) => {
      const sec = h.sec || (TYPE[h.code] && TYPE[h.code].sec) || '';
      return sec ? phSecName(sec) : ((TYPE[h.code] || {}).tv || '');
    })).slice(0, 4);
    const curHwBox = curHwSt.total ? `<div class="ph-hw-new"><b>📚 BTVN mới giao (${curHwSt.done}/${curHwSt.total} đã làm · ${curHwSt.right} đúng):</b> ${curHwTopics.map(esc).join(' · ')}</div>` : '';

    const etHasRows = et && ((et.topics && et.topics.length) || et.summary);
    const etSummaryRow = etHasRows
      ? `<div class="ph-et-tog"><button type="button" class="hs-link" data-a="ph-et-toggle">${PH.etOpen ? 'Thu gọn đánh giá đầu vào ▴' : 'Xem tóm tắt đánh giá đầu vào ▾'}</button></div>`
      : '';
    const etExpand = (PH.etOpen && etHasRows)
      ? `<div class="ph-et-pop">${et.summary ? `<div class="hs-et-sum">${esc(et.summary)}</div>` : ''}${et.topics && et.topics.length ? `<div class="hs-et-list">${et.topics.map((t) => {
        const cleanLbl = String(t.label || '').replace(/^\d+(?:\.\d+)?\s+/, '');
        return `<div class="hs-et-row"><div class="hs-et-top"><span><span class="hs-dot ${t.lv}"></span> ${esc(cleanLbl)}</span><span>${t.ok}/${t.total} (${t.pct}%)</span></div><div class="hs-et-bar"><i class="${t.lv}" style="width:${t.pct}%"></i></div></div>`;
      }).join('')}</div>` : ''}</div>`
      : '';

    const noteCard = `<section class="ph-overview-note">
      ${stu.teacherNote ? `<div class="ph-note-box"><b>📝 Nhận xét của giáo viên:</b> ${esc(stu.teacherNote)}</div>` : ''}
      ${curHwBox}
      ${etSummaryRow}${etExpand}
    </section>`;

    return `${liveBanner}${kpis}${(stu.teacherNote || curHwBox || etSummaryRow) ? noteCard : ''}`;
  }
  function phRouteMapHtml(ctx) {
    const { stu, sum, chSums, chDone, chRev, chStarted } = ctx;
    const chActive = Math.max(0, chStarted - chDone - chRev);
    const cf = PH.chFilter || 'all';
    const byNum = {};
    chSums.forEach((x) => { byNum[Number(x.ch.num)] = x; });
    const cp = getStuChProgress(stu), doneSet = new Set(cp.doneSecs), revSet = new Set(cp.reviewSecs);

    const chNoteText = (ch, m) => {
      if (m.status === 'done') return 'Đã nắm vững';
      if (m.status === 'todo') return 'Chưa học';
      const chPrefix = String(ch.num) + '.';
      const secGroups = (sum.bySec || []).filter((g) => String(g.sec).startsWith(chPrefix));
      const weakSecs = [];
      secGroups.forEach((g) => {
        if ((g.items || []).some((r) => r.needReview)) weakSecs.push(phSecName(g.sec));
      });
      if (!weakSecs.length) {
        (ch.secs || []).forEach((s) => { if (revSet.has(s.sec)) weakSecs.push(s.vi || phSecName(s.sec)); });
      }
      if (m.status === 'review') {
        const uniq = phCleanList(weakSecs).slice(0, 2);
        return uniq.length ? `Cần lưu ý: ${uniq.join(' · ')}` : 'Cần ôn tập thêm';
      }
      const actSecs = secGroups.filter((g) => (g.items || []).some((r) => r.learned)).map((g) => phSecName(g.sec));
      const uniqAct = phCleanList(actSecs).slice(0, 2);
      return uniqAct.length ? `Đang học: ${uniqAct.join(' · ')}` : 'Đang học trên lớp';
    };

    const dotPctOf = (m) => {
      const segs = m.segs || [];
      if (!segs.length) return m.status === 'active' ? 45 : 0;
      let pts = 0;
      segs.forEach((sg) => { if (sg === 'ok') pts += 1; else if (sg === 'act' || sg === 'warn' || sg === 'bad') pts += 0.5; });
      return Math.max(22, Math.min(88, Math.round((pts * 100) / segs.length)));
    };

    const filterPills = [
      ['all', `Tất cả (${chSums.length})`, ''],
      ['done', `Đã học vững (${chDone})`, '<i class="ph-rt-dot got sm"></i>'],
      ['active', `Đang học (${chActive})`, '<i class="ph-rt-dot prog sm"></i>'],
      ['review', `Cần lưu ý (${chRev})`, '<i class="ph-rt-dot rev sm"></i>'],
      ['todo', `Chưa học (${chSums.length - chStarted})`, '<i class="ph-rt-dot off sm"></i>'],
    ].map(([k, lbl, dot]) => `<button type="button" class="ph-rt-flt${cf === k ? ' on' : ''}" data-a="ph-ch-filter" data-v="${k}">${dot}<span>${lbl}</span></button>`).join('');

    const colsHtml = PH_ROUTE_DOMAINS.map((dom) => {
      const items = dom.chs.map((n, idx) => {
        const entry = byNum[n];
        if (!entry) return '';
        const { ch, m } = entry;
        const st = m.status;
        const matched = cf === 'all' || cf === st;
        const isSel = PH.chSel != null && String(PH.chSel) === String(ch.num);
        const dotCls = st === 'done' ? 'got' : st === 'review' ? 'rev' : st === 'active' ? 'prog' : 'off';
        const rowCls = [
          'ph-rt-ch',
          st === 'done' ? 'is-done' : st === 'review' ? 'is-review' : st === 'active' ? 'is-active' : 'is-off',
          idx === dom.chs.length - 1 ? 'is-last' : '',
          isSel ? 'is-sel' : '',
          !matched ? 'is-dim' : '',
        ].filter(Boolean).join(' ');
        const pill = st === 'active'
          ? '<span class="ph-rt-pill active">Đang học</span>'
          : st === 'review'
            ? '<span class="ph-rt-pill rev">Cần lưu ý</span>'
            : '';
        return `<div class="${rowCls}">
          <button type="button" class="ph-rt-btn" data-a="ph-ch" data-v="${esc(ch.num)}" aria-expanded="${isSel}">
            <span class="ph-rt-dot ${dotCls}" style="--p:${dotPctOf(m)}%"></span>
            <span class="ph-rt-body">
              <span class="ph-rt-ttl"><b>Chương ${esc(ch.num)}.</b> ${esc(ch.vi)} ${pill}</span>
              <span class="ph-rt-sub">${esc(chNoteText(ch, m))}</span>
            </span>
          </button>
        </div>`;
      }).join('');
      const doneInDom = dom.chs.filter((n) => byNum[n] && byNum[n].m.status !== 'todo').length;
      return `<div class="ph-rt-col" style="--c:${dom.color}">
        <div class="ph-rt-col-hd"><h3><i></i><span>${esc(dom.name)}</span></h3><small>${doneInDom}/${dom.chs.length} chương</small></div>
        <div class="ph-rt-list">${items}</div>
      </div>`;
    }).join('');

    let detHtml = '';
    const selCh = PH.chSel != null ? SYLLABUS24.find((c) => String(c.num) === String(PH.chSel)) : null;
    if (selCh) {
      const chNum = String(selCh.num);
      const secGroups = (sum.bySec || []).filter((g) => String(g.sec).startsWith(chNum + '.'));
      const bySecMap = {};
      secGroups.forEach((g) => { bySecMap[g.sec] = g; });
      const rows = (selCh.secs || []).map((s) => {
        const g = bySecMap[s.sec];
        const items = (g && g.items) || [];
        const hasLearned = items.some((r) => r.learned);
        const hasRev = items.some((r) => r.needReview) || (!hasLearned && revSet.has(s.sec));
        const hasDone = (items.length > 0 && items.every((r) => r.learned && !r.needReview)) || (!items.length && doneSet.has(s.sec)) || (!hasLearned && doneSet.has(s.sec));
        const stCls = hasRev ? 'warn' : hasDone ? 'ok' : hasLearned ? 'blue' : '';
        const stLbl = hasRev ? 'Cần lưu ý' : hasDone ? 'Đã học ✓' : hasLearned ? 'Đang học' : 'Chưa học';
        return `<div class="ph-rt-sec-row"><span class="hs-dot ${stCls || 'mut'}"></span><span class="ph-rt-sec-name">${esc(s.vi || phSecName(s.sec))}</span><span class="hs-pill ${stCls}">${stLbl}</span></div>`;
      }).join('');
      detHtml = `<div class="ph-rt-det">
        <div class="ph-rt-det-hd"><b>Chương ${esc(selCh.num)} · ${esc(selCh.vi)}</b><button type="button" class="hs-qbtn" data-a="ph-ch" data-v="${esc(selCh.num)}">Đóng ✕</button></div>
        <div class="ph-rt-sec-list">${rows}</div>
      </div>`;
    }

    return `<section class="hs-card" id="ph-route">
      <div class="ph-rt-top">
        <div>
          <h2>Lộ trình 24 chương IGCSE 0580</h2>
          <p class="ph-rt-desc">${chStarted}/24 chương đã mở · ${chDone} chương nắm chắc · ${chRev} chương cần lưu ý. Bấm vào từng chương để xem các phần đã học và phần còn lại.</p>
        </div>
        <div class="ph-rt-flts" role="group" aria-label="Lọc trạng thái chương">${filterPills}</div>
      </div>
      <div class="ph-rt-map">${colsHtml}</div>
      ${detHtml}
    </section>`;
  }
  function phCompactTopic(secs, fallback) {
    const clean = phCleanList(secs).filter((s) => secMeta(s));
    if (!clean.length) return fallback || 'Buổi học theo lộ trình';
    const chNums = phCleanList(clean.map((s) => String(s).split('.')[0]));
    if (chNums.length === 1 && clean.length >= 3) {
      const ch = SYLLABUS24.find((c) => String(c.num) === chNums[0]);
      if (ch) return `Chương ${ch.num} · ${ch.vi} (${clean.length} mục)`;
    }
    const names = phCleanList(clean.map(phSecName));
    if (names.length <= 2) return names.join(' · ');
    return `${names.slice(0, 2).join(' · ')} (+${names.length - 2} mục)`;
  }
  function phHwPillHtml(it) {
    if (!it.done) return '<span class="ph-pill-tag is-up">Sắp học</span>';
    const hwList = it.hwItems || [];
    const hwTot = hwList.reduce((a, h) => a + (h.qs || []).length, 0);
    if (!hwTot) return '<span class="ph-pill-tag is-muted">Chưa giao BTVN</span>';
    const hwDone = hwList.reduce((a, h) => a + (h.qs || []).filter((q) => q.st === 'ok' || q.st === 'bad').length, 0);
    const hwOk = hwList.reduce((a, h) => a + (h.qs || []).filter((q) => q.st === 'ok').length, 0);
    const hwOkPct = Math.round((hwOk * 100) / hwTot);
    if (hwDone === 0) return `<span class="ph-pill-tag is-todo">📌 BTVN: ${hwTot} câu</span>`;
    if (hwDone < hwTot) return `<span class="ph-pill-tag is-warn">⏳ BTVN ${hwDone}/${hwTot}</span>`;
    if (hwOkPct >= 80) return `<span class="ph-pill-tag is-ok">✓ BTVN ${hwOk}/${hwTot} (${hwOkPct}%)</span>`;
    return `<span class="ph-pill-tag is-warn">⚠ BTVN ${hwOk}/${hwTot} (${hwOkPct}%)</span>`;
  }
  function phSessMasteryHtml(code, recMap, cw) {
    const rec = recMap[code];
    const ok = cw ? (cw.ok || 0) : (rec ? rec.ok : 0);
    const n = cw ? (cw.qCount || (cw.qs ? cw.qs.length : 0)) : (rec ? rec.n : 0);
    if (!n) return '<span class="ph-ms is-learned">✓ Đã học</span>';
    const pct = Math.round((ok * 100) / n);
    if (pct >= 80) return '<span class="ph-ms is-ok">🟢 Nắm chắc</span>';
    if (pct >= 50) return '<span class="ph-ms is-warn">🟡 Cần ôn lại</span>';
    return '<span class="ph-ms is-bad">🔴 Cần giảng lại</span>';
  }
  function phSessAccordionHtml(it, ctx, isOpen) {
    const sid = it.id || `${it.dateISO}_${it.time || ''}`;
    const isToday = it.dateISO === ctx.todayISO;
    const topicLine = phCompactTopic(it.secs || [], it.note);
    const cwList = it.classwork || [], hwList = it.hwItems || [];
    const cwOk = cwList.reduce((a, x) => a + (x.ok || 0), 0);
    const cwTot = cwList.reduce((a, x) => a + (x.qCount || (x.qs ? x.qs.length : 0)), 0);
    const cwMins = cwList.reduce((a, x) => a + (x.mins || 0), 0);
    const cwPct = cwTot ? Math.round((cwOk * 100) / cwTot) : null;
    const cwInline = !it.done
      ? (it.dur ? `Dự kiến ${it.dur}` : 'Theo lộ trình')
      : (cwTot ? `Trên lớp: ${cwOk}/${cwTot} đúng (${cwPct}%)` : `Thời lượng: ${it.dur || (cwMins ? cwMins + ' phút' : '90 phút')}`);
    const badgeCls = it.done ? 'is-done' : (isToday ? 'is-live' : 'is-up');
    const badgeLbl = it.done ? 'Đã học' : (isToday ? 'Hôm nay' : 'Sắp tới');

    let bodyHtml = '';
    if (isOpen) {
      const recMap = (ctx.sum && ctx.sum.map) || {};
      const hwByCode = {};
      hwList.forEach((h) => {
        if (!h || !h.code) return;
        const arr = h.qs || [];
        const prev = hwByCode[h.code] || { tot: 0, done: 0, ok: 0 };
        prev.tot += arr.length;
        prev.done += arr.filter((q) => q.st === 'ok' || q.st === 'bad').length;
        prev.ok += arr.filter((q) => q.st === 'ok').length;
        hwByCode[h.code] = prev;
      });
      const learnedCodes = [];
      const seenCode = {};
      cwList.forEach((cw) => { if (cw && cw.code && !seenCode[cw.code]) { seenCode[cw.code] = 1; learnedCodes.push({ code: cw.code, cw }); } });
      hwList.forEach((hw) => { if (hw && hw.code && !seenCode[hw.code]) { seenCode[hw.code] = 1; learnedCodes.push({ code: hw.code, cw: null }); } });

      const futureRows = [];
      phCleanList(it.secs || []).forEach((sec) => {
        const sm = secMeta(sec);
        if (!sm || !sm.types) return;
        sm.types.forEach((t) => {
          if (t && t.code && !seenCode[t.code]) {
            seenCode[t.code] = 1;
            futureRows.push({ code: t.code, name: t.tv || t.t || t.code });
          }
        });
      });

      const mkHwCell = (code) => {
        const h = hwByCode[code];
        if (!h || !h.tot) return '<span class="ph-cell-mut">Chưa giao</span>';
        return h.done === h.tot
          ? `<span class="ph-cell-ok">${h.ok}/${h.tot} câu</span>`
          : `<span>${h.done}/${h.tot} câu</span>`;
      };

      const mainRowsHtml = learnedCodes.map(({ code, cw }) => {
        const tm = TYPE[code] || {};
        const name = tm.tv || tm.t || (cw && cw.title) || code;
        const ok = cw ? (cw.ok || 0) : 0;
        const tot = cw ? (cw.qCount || (cw.qs ? cw.qs.length : 0)) : 0;
        const stCell = !it.done
          ? '<span class="ph-cell-mut">Sắp học</span>'
          : (tot ? `<span class="ph-cell-ok">✓ Đã học · ${ok}/${tot}</span>` : '<span class="ph-cell-ok">✓ Đã học</span>');
        const msCell = it.done ? phSessMasteryHtml(code, recMap, cw) : '<span class="ph-cell-mut">—</span>';
        return `<tr><td>${esc(name)}</td><td>${stCell}</td><td>${mkHwCell(code)}</td><td>${msCell}</td></tr>`;
      }).join('');

      const showFut = !!PH.showFutureBySess[sid];
      const futToggleRow = futureRows.length
        ? `<tr class="ph-fut-tog-row"><td colspan="4"><button type="button" class="ph-future-btn" data-a="ph-sess-future" data-v="${esc(sid)}">${showFut ? `▴ Thu gọn ${futureRows.length} dạng sắp học` : `↳ + Xem thêm ${futureRows.length} dạng sắp học (${esc(futureRows[0].name)}${futureRows.length > 1 ? '…' : ''}) ▾`}</button></td></tr>`
        : '';
      const futRowsHtml = (futureRows.length && (!learnedCodes.length || showFut))
        ? futureRows.map((fr) => `<tr class="is-future"><td>${esc(fr.name)}</td><td><span class="ph-cell-mut">Sắp học</span></td><td>${mkHwCell(fr.code)}</td><td><span class="ph-cell-mut">—</span></td></tr>`).join('')
        : '';

      const tblHtml = (learnedCodes.length || futureRows.length)
        ? `<div class="ph-acc-tbl-wrap"><table class="ph-acc-tbl"><thead><tr><th>Bài học &amp; Kỹ năng</th><th>Tiến độ học</th><th>BTVN</th><th>Mức hiểu</th></tr></thead><tbody>${mainRowsHtml}${learnedCodes.length ? futToggleRow : ''}${futRowsHtml}</tbody></table></div>`
        : '';

      bodyHtml = `<div class="ph-acc-body">
        ${it.cleanComment ? `<div class="ph-sess-comment"><b>📝 Nhận xét của GV:</b> ${esc(it.cleanComment)}</div>` : ''}
        ${tblHtml || (!it.done ? '<div class="ph-acc-note">Nội dung chuẩn bị theo lộ trình giảng dạy.</div>' : '')}
      </div>`;
    }

    return `<div class="ph-acc${it.done ? ' is-done' : ' is-up'}${isOpen ? ' is-open' : ''}">
      <button type="button" class="ph-acc-hd" data-a="ph-sess-toggle" data-v="${esc(sid)}" aria-expanded="${isOpen}">
        <div class="ph-srow-date"><b>${esc(fmtISO(it.dateISO))}</b><small>${esc(shortDay(it.dateISO))}</small></div>
        <div class="ph-acc-mid">
          <div class="ph-srow-meta"><span class="ph-srow-badge ${badgeCls}">${badgeLbl}</span><span>${esc(viDayName(it.dateISO))}${it.time ? ' · ' + esc(it.time) : ''}</span><span class="ph-dur-pill">${esc(cwInline)}</span></div>
          <div class="ph-acc-title" title="${esc(topicLine)}">${esc(topicLine)}</div>
        </div>
        <div class="ph-acc-right">${phHwPillHtml(it)}</div>
        <span class="ph-acc-caret" aria-hidden="true">${isOpen ? '▾' : '▸'}</span>
      </button>
      ${bodyHtml}
    </div>`;
  }
  function phSessionsOverviewHtml(ctx) {
    const { stu, sch, todayISO, doneSessions, upcomingSessions } = ctx;
    const dowMon = (parseISO(todayISO).getDay() + 6) % 7;
    const mon = new Date(parseISO(todayISO)); mon.setDate(mon.getDate() - dowMon);
    const weekStrip = Array.from({ length: 7 }, (_, i) => {
      const dd = new Date(mon); dd.setDate(mon.getDate() + i);
      const iso = isoLocal(dd), onDay = sch.filter((x) => x.dateISO === iso), isToday = iso === todayISO;
      const tag = onDay.length
        ? onDay.map((sl) => {
          const names = phCleanList((sl.secs || []).map(phSecName)).slice(0, 2).join(' · ') || 'Buổi học';
          return `<div class="hs-day-tag" title="${esc(names)}">${esc(names)}</div><div class="hs-day-sub">${esc(sl.time || '')}</div>`;
        }).join('')
        : '<div class="hs-day-sub" style="margin-top:auto">Nghỉ</div>';
      return `<div class="hs-day${isToday ? ' today' : ''}${onDay.length ? ' has-cls' : ''}"><div class="hs-day-hd"><span>${shortDay(iso)}${isToday ? ' · Hôm nay' : ''}</span><span class="hs-day-dt">${fmtISO(iso)}</span></div>${tag}</div>`;
    }).join('');

    const sortedAll = doneSessions.concat(upcomingSessions);
    const shown = sortedAll.filter((it) => PH.schFilter === 'done' ? !!it.done : PH.schFilter === 'up' ? !it.done : true);
    const defaultOpenId = doneSessions.length ? (doneSessions[0].id || `${doneSessions[0].dateISO}_${doneSessions[0].time || ''}`) : (upcomingSessions[0] ? (upcomingSessions[0].id || `${upcomingSessions[0].dateISO}_${upcomingSessions[0].time || ''}`) : '');
    const VISIBLE_LIMIT = 4;
    const sliced = (!PH.showAllSess && shown.length > VISIBLE_LIMIT) ? shown.slice(0, VISIBLE_LIMIT) : shown;
    const cards = sliced.map((it) => {
      const sid = it.id || `${it.dateISO}_${it.time || ''}`;
      const isOpen = Object.prototype.hasOwnProperty.call(PH.openSess, sid) ? !!PH.openSess[sid] : (sid === defaultOpenId);
      return phSessAccordionHtml(it, ctx, isOpen);
    }).join('');
    const moreBtn = shown.length > VISIBLE_LIMIT
      ? `<div class="ph-more-wrap"><button type="button" class="ph-more-btn" data-a="ph-sess-more">${PH.showAllSess ? 'Thu gọn bớt ▴' : `Xem thêm ${shown.length - VISIBLE_LIMIT} buổi khác ▾`}</button></div>`
      : '';

    return `<section class="hs-sch-topcard" id="ph-sessions">
      <div class="hs-card-h"><h2>Lịch học tuần này của ${esc(stu.name)}</h2><small style="color:#64748b">Chỉ đọc · đồng bộ tự động từ giáo viên</small></div>
      <div class="hs-week">${weekStrip}</div>
    </section>
    <section class="hs-card">
      <div class="hs-sch-head">
        <h2>Lịch &amp; Nội dung từng buổi học</h2>
        <div class="hs-tabs">
          <button type="button" class="hs-tab${PH.schFilter === 'all' ? ' on' : ''}" data-a="ph-sch-filter" data-v="all">Tất cả (${sortedAll.length})</button>
          <button type="button" class="hs-tab${PH.schFilter === 'done' ? ' on' : ''}" data-a="ph-sch-filter" data-v="done">Đã học (${doneSessions.length})</button>
          <button type="button" class="hs-tab${PH.schFilter === 'up' ? ' on' : ''}" data-a="ph-sch-filter" data-v="up">Sắp tới (${upcomingSessions.length})</button>
        </div>
      </div>
      <div class="ph-sess-list">${cards || '<div class="gv-empty">Chưa có buổi học nào trong mục này.</div>'}</div>
      ${moreBtn}
    </section>`;
  }
  function renderParent() {
    if (padRO) { padRO.disconnect(); padRO = null; }
    const ctx = phContext();
    if (ctx.notFound) {
      document.title = 'Không tìm thấy học sinh · IGCSE 0580';
      $('#app').className = 'wrap ph';
      $('#app').innerHTML = `<div class="ph-empty-guard"><h2>Không tìm thấy hồ sơ học sinh</h2><p style="color:#64748b;margin:8px 0 0">Liên kết Sổ liên lạc này không khớp với học sinh nào hiện có (mã: <code>${esc(ctx.reqId)}</code>). Vui lòng liên hệ giáo viên để lấy liên kết mới.</p></div>`;
      return;
    }
    document.title = `Sổ liên lạc ${ctx.stu.name} · IGCSE 0580`;
    const body = `${phTopSummaryHtml(ctx)}${phRouteMapHtml(ctx)}${phSessionsOverviewHtml(ctx)}`;
    $('#app').className = 'wrap ph';
    $('#app').innerHTML = `${phNavHtml(ctx)}<main class="ph-main">${body}</main>`;
  }
  function studentMsg(m) {
    if (!m || (m.studentId && m.studentId !== hsStudentId())) return;
    if (m.t === 'gv-ready') { bcast({ t: 'hello' }); return; }
    if (m.t === 'q' || m.t === 'pane') {
      if (!m.sessionLive || !m.sessionId) {
        Object.assign(HS, { sessionId: '', q: null, livePane: null, liveView: null, liveDetour: false, localPadQ: null, pad: false, exam: false, sessionPaused: false, waitReason: m.reason || 'preview' });
        if (Array.isArray(m.plan)) HS.livePlan = m.plan;
        renderStudent(); return;
      }
    }
    if (m.t === 'q') {
      const keepFocus = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('qinp') && document.activeElement.dataset.hwi === undefined && document.activeElement.dataset.lpi === undefined;
      if (m.q && m.q.id && Array.isArray(m.strokes) && m.strokes.length) {
        m.strokes.forEach((st) => upsertStroke(m.q.id, st));
      }
      const firstJoin = !HS._joined;
      const doJump = firstJoin || !!m.force || m.follow !== false;
      Object.assign(HS, {
        _joined: true, sessionId: m.sessionId || '', waitReason: '',
        q: m.q, lv: m.lv, dg: m.dg, sec: m.sec, nq: m.nq,
        vals: (keepFocus && HS.q && HS.q.id === m.q.id) ? HS.vals : m.vals,
        fields: m.fields, ok: m.ok, fb: m.fb, pick: m.pick, wrong: m.wrong,
        gvOverride: m.gvOverride || '', canonAns: m.canonAns || '',
        sol: m.sol, ans: m.ans, steps: m.steps, focus: keepFocus, exam: !!m.exam,
        livePane: 'practise', liveSec: m.sec, liveCode: m.code || HS.liveCode || '',
        followSync: m.follow !== false, sessionPaused: !!m.sessionPaused,
        pad: m.pad !== undefined ? !!m.pad : HS.pad,
        padLayer: m.padLayer || HS.padLayer || 'q',
        padAns: m.padAns !== undefined ? m.padAns : (m.padLayer !== 'ans' ? null : HS.padAns),
      });
      if (Array.isArray(m.plan)) HS.livePlan = m.plan;
      if (doJump) { HS.tab = 'live'; HS.liveView = null; HS.liveDetour = false; HS.localPadQ = null; }
      renderStudent();
    } else if (m.t === 'pane') {
      const firstJoin = !HS._joined;
      const doJump = firstJoin || !!m.force || m.follow !== false;
      Object.assign(HS, {
        _joined: true, sessionId: m.sessionId || '', waitReason: '', exam: false, q: null,
        livePane: m.pane, liveSec: m.sec, liveCode: m.code, liveDg: m.dg,
        liveLp: m.lp || 0, liveLs: m.ls || 1, liveWi: m.wi || 0, liveWe: m.we || 1,
        liveFmSel: m.fmSel || 0, liveFmVar: m.fmVar || 0, liveWeQid: m.weQid || '', liveWeSol: m.weSol !== false,
        pad: false, followSync: m.follow !== false, sessionPaused: !!m.sessionPaused,
      });
      if (Array.isArray(m.plan)) HS.livePlan = m.plan;
      if (doJump) { HS.tab = 'live'; HS.liveView = null; HS.liveDetour = false; HS.localPadQ = null; }
      if (m.sec && !(window.M3P && window.M3P[m.sec])) ensurePack(m.sec, () => { if (ROLE === 'hs') renderStudent(); });
      renderStudent();
    } else if (m.t === 'idle') {
      Object.assign(HS, { sessionId: '', q: null, livePane: null, liveView: null, liveDetour: false, localPadQ: null, pad: false, exam: false, sessionPaused: false, waitPractice: false, waitReason: m.reason || '' });
      if (Array.isArray(m.plan)) HS.livePlan = m.plan;
      renderStudent();
    } else if (m.t === 'pad-open') {
      if (!m.sessionId || m.sessionId !== HS.sessionId) return;
      HS.pad = !!m.open;
      if (HS.pad) { if (m.q) HS.q = m.q; HS.tab = 'live'; HS.liveView = null; HS.liveDetour = false; HS.localPadQ = null; }
      if (m.layer) HS.padLayer = m.layer;
      if (m.padAns !== undefined) HS.padAns = m.padAns;
      if (m.qid && Array.isArray(m.strokes) && m.strokes.length) {
        m.strokes.forEach((st) => upsertStroke(m.qid, st));
      }
      renderStudent();
    } else if (m.t === 'pad-layer') {
      if (!m.sessionId || m.sessionId !== HS.sessionId) return;
      HS.padLayer = m.layer || 'q';
      if (m.padAns !== undefined) HS.padAns = m.padAns;
      renderStudent();
    } else if (m.t === 'pad-stroke') {
      if (!m.sessionId || m.sessionId !== HS.sessionId || !HS.q || m.qid !== HS.q.id) return;
      if (m.qid && m.stroke) upsertStroke(m.qid, m.stroke);
      if (window.__padRedraw) window.__padRedraw(m.role, !!m.live);
    } else if (m.t === 'pad-strokes') {
      if (!m.sessionId || m.sessionId !== HS.sessionId || !HS.q || m.qid !== HS.q.id) return;
      if (m.qid) padStrokes[m.qid] = Array.isArray(m.strokes) ? m.strokes.slice() : [];
      if (window.__padRedraw) window.__padRedraw(m.role, false);
    }
  }

  // ---------- sự kiện ----------
  let hsTimer = 0;
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'skq') { SKQ = t.value; applySkFilter(); return; }
    if (t.id === 'gvStuNote') {
      const stu = activeStudent();
      if (stu) { stu.teacherNote = t.value; saveRoster(); }
      return;
    }
    if (t.id === 'sumSessComment') {
      S.sessionComment = t.value;
      const repEl = $('#reptxt');
      if (repEl) repEl.value = reportText();
      if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
      save();
      return;
    }
    if (t.id === 'gvSkSearch') {
      GV.skSearch = t.value;
      const pos = t.selectionStart != null ? t.selectionStart : t.value.length;
      render();
      const inp = $('#gvSkSearch');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(pos, pos); } catch (err) { /* bỏ qua */ }
      }
      return;
    }
    if (t.id === 'gvRosterSearch') {
      GV.rosterSearch = t.value;
      const toks = noAcc(GV.rosterSearch).trim().split(/\s+/).filter(Boolean);
      let vis = 0;
      document.querySelectorAll('.gv-rcard[data-q]').forEach((card) => {
        const ok = card.dataset.rf === '1' && (!toks.length || toks.every((tk) => (card.dataset.q || '').includes(tk)));
        card.style.display = ok ? '' : 'none';
        if (ok) vis++;
      });
      const em = $('#gvRosterEmpty');
      if (em) em.style.display = vis ? 'none' : '';
      return;
    }
    if (t.id === 'gvSwSearch') {
      const toks = noAcc(t.value).trim().split(/\s+/).filter(Boolean);
      document.querySelectorAll('.gv-sw-pop .gv-sw-item[data-q]').forEach((btn) => {
        btn.style.display = (!toks.length || toks.every((tk) => (btn.dataset.q || '').includes(tk))) ? '' : 'none';
      });
      return;
    }
    if (t.id === 'qbq') { QB.q = t.value; applyQbFilter(); return; }
    if (t.id === 'pa4q') { PA4.q = t.value; applyPa4Filter(); return; }
    if (t.id === 'palq') { PAL.q = t.value; PAL.i = 0; const l = $('#pall'); if (l) l.innerHTML = palHtml(); return; }
    if (t.dataset && t.dataset.flgn) { const f = S.flags && S.flags[t.dataset.flgn]; if (f) { f.note = t.value; save(); } return; }
    if (ROLE === 'hs' && t.id === 'hsSkSearch') {
      HS.skSearch = t.value;
      const toks = noAcc(HS.skSearch).trim().split(/\s+/).filter(Boolean);
      const body = $('#hsSkBody');
      if (body) {
        body.querySelectorAll('.hs-sk-sec').forEach((secEl) => {
          let vis = 0;
          secEl.querySelectorAll('.hs-sk-tile').forEach((tile) => {
            const ok = !toks.length || toks.every((tk) => (tile.dataset.q || '').includes(tk));
            tile.style.display = ok ? '' : 'none';
            if (ok) vis++;
          });
          secEl.style.display = vis ? '' : 'none';
        });
        body.querySelectorAll('.hs-sk-upcoming').forEach((upEl) => {
          const ok = !toks.length || toks.every((tk) => (upEl.dataset.q || '').includes(tk));
          upEl.style.display = ok ? '' : 'none';
        });
        const anyVis = Array.from(body.querySelectorAll('.hs-sk-sec, .hs-sk-upcoming')).some((el) => el.style.display !== 'none');
        const emp = $('#hsSkEmpty');
        if (emp) emp.style.display = anyVis ? 'none' : '';
      }
      return;
    }
    if (ROLE === 'hs' && t.dataset && t.dataset.lpi !== undefined) {
      const qid = t.dataset.lpi, idx = +(t.dataset.idx || 0);
      const st = (HS.livePracSt[qid] = HS.livePracSt[qid] || { vals: [] });
      st.vals = Array.isArray(st.vals) ? st.vals : [];
      st.vals[idx] = t.value;
      return;
    }
    if (ROLE === 'hs' && t.dataset && t.dataset.qmi !== undefined) {
      const qid = t.dataset.qmi, idx = +(t.dataset.idx || 0);
      const st = (HS.qmSimSt[qid] = HS.qmSimSt[qid] || { vals: [] });
      st.vals = Array.isArray(st.vals) ? st.vals : [];
      st.vals[idx] = t.value;
      return;
    }
    if (ROLE === 'hs' && t.dataset && t.dataset.hwi !== undefined) {
      const hid = t.dataset.hwi, idx = +(t.dataset.idx || 0);
      const st = (HS.hwAns[hid] = HS.hwAns[hid] || { vals: [] });
      st.vals = Array.isArray(st.vals) ? st.vals : [];
      st.vals[idx] = t.value;
      saveHsHw();
      return;
    }
    if (ROLE === 'gv' && t.dataset && t.dataset.sri !== undefined && SUM.retry) {
      const qid = t.dataset.sri, idx = +(t.dataset.idx || 0);
      const st = (SUM.retry.st[qid] = SUM.retry.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      st.vals = Array.isArray(st.vals) ? st.vals : [];
      st.vals[idx] = t.value;
      st.fields = [];
      lastRetryInp = { qid, idx };
      return;
    }
    if (t.dataset && t.dataset.qi !== undefined && cur) {
      cur.vals[+t.dataset.qi] = t.value; lastInp = t; lastAct = Date.now();
      if (ROLE === 'hs') {
        if (!HS.q && HS.localPadQ) {
          const lpSt = (HS.livePracSt[HS.localPadQ.id] = HS.livePracSt[HS.localPadQ.id] || { vals: [] });
          lpSt.vals = Array.isArray(lpSt.vals) ? lpSt.vals : [];
          lpSt.vals[+t.dataset.qi] = t.value;
          lpSt.fields = [];
          return;
        }
        clearTimeout(hsTimer); hsTimer = setTimeout(() => { if (HS.sessionId && HS.q && !HS.sessionPaused) bcast({ t: 'vals', qid: HS.q.id, vals: cur.vals }); }, 150); HS.vals = cur.vals; return;
      }
      save(); return;
    }
    if (ROLE === 'gv' && t.dataset && t.dataset.h !== undefined && cur) {
      const i = +t.dataset.h, j = +t.dataset.b, st = cur.q.hint[i], hs = (cur.hs[i] = cur.hs[i] || { vals: [], ok: false, shown: false });
      hs.vals[j] = t.value; lastAct = Date.now();
      const box = t.closest('.hs');
      hs.ok = hs.shown || stepOk(st, hs.vals);
      box.querySelectorAll('input').forEach((el) => { const k = +el.dataset.b, v = (hs.vals[k] || '').trim(), r = v ? evalRow(st, k, v) : null; el.className = r === true ? 'ok' : r === false ? 'bad' : ''; });
      box.classList.toggle('done', hs.ok); box.querySelector('.tick').textContent = hs.ok ? ' ✓' : '';
      const sb = box.querySelector('[data-a=hshow]'); if (sb) sb.disabled = hs.ok;
      save();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (e.target.dataset && (e.target.dataset.qi !== undefined || e.target.dataset.lpi !== undefined)) lastInp = e.target;
    if (e.target.dataset && e.target.dataset.sri !== undefined) lastRetryInp = { qid: e.target.dataset.sri, idx: +(e.target.dataset.idx || 0) };
  });
  document.addEventListener('focusout', (e) => {
    if (e.target.id === 'stuInp' && EDIT_STU) {
      const nm = e.target.value.trim();
      if (nm) S.studentName = nm;
      EDIT_STU = false; save(); render();
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (ROLE === 'hs' && t.id === 'hsLiveSel') {
      HS.livePracSec = t.dataset.s || HS.livePracSec;
      HS.livePracCode = t.value || '';
      HS.livePracIdx = 0;
      renderStudent();
      return;
    }
    if (ROLE !== 'gv') return;
    if (t.id === 'ppTotal') { S.total = +t.value; save(); render(); }
    else if (t.id === 'gvPrepSlotSel') {
      GV.prepSlotId = t.value || null;
      const sch0 = studentScheduleOf(activeStudent());
      const sl0 = sch0.find((x) => x.id === GV.prepSlotId);
      if (sl0 && Array.isArray(sl0.plan) && sl0.plan.length) {
        S.plan = sl0.plan.map(normPlanItem);
      }
      save(); render();
    }
    else if (t.dataset && t.dataset.pm !== undefined) { const i = +t.dataset.pm; S.plan[i].min = Math.max(1, Math.min(90, +t.value || 1)); syncPlanToTargetSlot(); save(); render(); }
    else if (t.dataset && t.dataset.a === 'sum-share-comment') { S.shareCommentPh = t.checked; if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); }
    else if (t.dataset && t.dataset.a === 'auto') { S.auto = t.checked; save(); render(); }
    else if (t.dataset && t.dataset.a === 'adapt') { S.adapt = t.checked; if (S.adapt && S.pane === 'practise') { finish(); startQ(); } save(); render(); }
    else if (t.dataset && t.dataset.a === 'sharesol') { S.shareSol = t.checked; save(); syncOut(); render(); }
    else if (t.dataset && t.dataset.a === 'followsync') { S.followSync = t.checked; save(); syncOut(); render(); }
  });
  const typing = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
  document.addEventListener('keydown', (e) => {
    lastAct = Date.now();
    if (ROLE === 'ph') return;
    if (ROLE === 'hs') {
      if (e.key === 'Escape' && HS.qModal) { HS.qModal = null; HS.skPin = null; renderStudent(); e.preventDefault(); return; }
      if (e.key === 'Escape' && HS.pad) { HS.pad = false; renderStudent(); if (HS.q && HS.sessionId) bcast({ t: 'pad-open', open: false, sessionId: HS.sessionId }); e.preventDefault(); return; }
      if (e.key === 'Enter' && e.target.dataset) {
        const ds = e.target.dataset;
        if (ds.hwi !== undefined) { const btn = $(`[data-a="hs-hw-chk"][data-v="${window.CSS && CSS.escape ? CSS.escape(ds.hwi) : ds.hwi}"]`); if (btn) { btn.click(); e.preventDefault(); } return; }
        if (ds.lpi !== undefined) { if (!(HS.livePane || HS.q) && !HS.waitPractice) return; const btn = $(`[data-a="hs-lp-chk"][data-v="${window.CSS && CSS.escape ? CSS.escape(ds.lpi) : ds.lpi}"]`); if (btn) { btn.click(); e.preventDefault(); } return; }
        if (ds.qmi !== undefined) { const btn = $(`[data-a="hs-qm-chk"][data-v="${window.CSS && CSS.escape ? CSS.escape(ds.qmi) : ds.qmi}"]`); if (btn) { btn.click(); e.preventDefault(); } return; }
        if (ds.qi !== undefined) {
          if (HS.pad && !HS.q && HS.localPadQ) { if (!HS.waitPractice) return; const btn = $('.sb-qpane [data-a="hs-send"]'); if (btn) { btn.click(); e.preventDefault(); } return; }
          if (!HS.sessionPaused && cur && HS.q && HS.sessionId) { clearTimeout(hsTimer); bcast({ t: 'submit', qid: HS.q.id, vals: cur.vals }); e.preventDefault(); }
        }
      }
      return;
    }
    if (EDIT_STU && e.target.id === 'stuInp') {
      if (e.key === 'Enter') { const nm = e.target.value.trim(); if (nm) S.studentName = nm; EDIT_STU = false; save(); render(); e.preventDefault(); }
      else if (e.key === 'Escape') { EDIT_STU = false; render(); e.preventDefault(); }
      return;
    }
    if (PAL.open) {
      const items = palItems();
      if (e.key === 'Escape') { PAL.open = false; render(); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { PAL.i = Math.min(items.length - 1, PAL.i + 1); const l = $('#pall'); if (l) l.innerHTML = palHtml(); e.preventDefault(); const on = $('.pi.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'ArrowUp') { PAL.i = Math.max(0, PAL.i - 1); const l = $('#pall'); if (l) l.innerHTML = palHtml(); e.preventDefault(); const on = $('.pi.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { const it = items[PAL.i]; if (it) { PAL.open = false; PAL.q = ''; if (S.stage === 'plan') { addPlan(it.code, it.sec); save(); render(); } else goDetour(it.sec, it.code, S.pane === 'learn' ? 'learn' : S.pane); } e.preventDefault(); }
      return;
    }
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.sri !== undefined && SUM.retry) {
      const qid = e.target.dataset.sri, idx = e.target.dataset.idx || '0';
      sumRetryCheck(qid); render();
      const selQid = window.CSS && CSS.escape ? CSS.escape(qid) : qid;
      const inp = $(`[data-sri="${selQid}"][data-idx="${idx}"]`);
      if (inp) { inp.focus(); const n = inp.value.length; inp.setSelectionRange(n, n); }
      e.preventDefault(); return;
    }
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.qi !== undefined) { if (EX) { return; } check(); save(); render(); syncOut(); const i = $('[data-qi="' + e.target.dataset.qi + '"]'); if (i) { i.focus(); const n = i.value.length; i.setSelectionRange(n, n); } return; }
    if (e.target.id === 'split') {
      if (e.key === 'ArrowLeft') S.sw = Math.min(900, (S.sw || 56) + 40); else if (e.key === 'ArrowRight') S.sw = Math.max(56, (S.sw || 56) - 40);
      else if (e.key === 'Enter') S.sw = S.sw < 120 ? 440 : 56; else return;
      e.preventDefault(); save(); render(); const sp = $('#split'); if (sp) sp.focus(); return;
    }
    if (e.key === 'Escape') {
      if (SUM.retry) { SUM.retry = null; lastRetryInp = null; render(); e.preventDefault(); return; }
      let ch = false;
      if (S.pad) { S.pad = false; ch = true; if (S.sync && S.sessionLive) bcast({ t: 'pad-open', open: false, sessionId: currentSessionId() }); }
      else if (QB.open) { QB.open = false; ch = true; }
      else if (PLAN_OPEN) { PLAN_OPEN = false; ch = true; }
      else if (SIDE.open) { SIDE.open = false; ch = true; }
      else if (TOOLS_OPEN || SRC_OPEN || CAL_OPEN) { TOOLS_OPEN = false; SRC_OPEN = false; CAL_OPEN = false; ch = true; }
      else if (HELP) { HELP = false; ch = true; }
      else if (showSum) { showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; lastRetryInp = null; ch = true; }
      else if (GV.stuMenuOpen) { GV.stuMenuOpen = false; ch = true; }
      else if (S.panel) { S.panel = null; ch = true; }
      else if (S.present) { S.present = false; ch = true; }
      if (ch) { save(); render(); syncOut(); e.preventDefault(); }
      if (typing(e.target)) e.target.blur();
      return;
    }
    if (typing(e.target) || (e.ctrlKey && e.key.toLowerCase() !== 'k') || e.altKey || e.metaKey) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { PAL.open = true; PAL.q = ''; PAL.i = 0; QB.open = false; SIDE.open = false; TOOLS_OPEN = false; render(); e.preventDefault(); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { PAL.open = true; PAL.q = ''; PAL.i = 0; QB.open = false; SIDE.open = false; TOOLS_OPEN = false; render(); e.preventDefault(); return; }
    if (!showSum && (e.key === 'b' || e.key === 'B')) {
      if (S.stage === 'run' && S.layoutMode === 4) { S.pa4Mini = false; save(); render(); const pq = $('#pa4q'); if (pq) pq.focus(); e.preventDefault(); return; }
      QB.open = !QB.open; if (QB.open) { if (S.stage !== 'run') SIDE.open = true; if (S.layoutMode === 3) S.pa3Mini = false; qbJustOpened = true; QB.q = ''; } TOOLS_OPEN = false; PAL.open = false; render(); e.preventDefault(); return;
    }
    if (!showSum && S.stage === 'run' && (e.key === 'l' || e.key === 'L')) {
      if (S.layoutMode === 1) { PLAN_OPEN = !PLAN_OPEN; if (!PLAN_OPEN) QB.open = false; }
      else if (S.layoutMode === 3) { S.pa3Mini = !S.pa3Mini; save(); }
      else if (S.layoutMode === 4) { S.pa4Mini = !S.pa4Mini; save(); }
      else { SIDE.open = !SIDE.open; if (!SIDE.open) QB.open = false; }
      TOOLS_OPEN = false; PAL.open = false; render(); e.preventDefault(); return;
    }
    if (showSum || S.stage !== 'run') return;
    const T = curT(), k = e.key; let did = true;
    if (k === '/') { PAL.open = true; PAL.q = ''; PAL.i = 0; TOOLS_OPEN = false; }
    else if (k === '?') { HELP = !HELP; TOOLS_OPEN = false; }
    else if (k === 'f' || k === 'F') { S.present = !S.present; TOOLS_OPEN = false; }
    else if (EX) did = false;
    else if ((k === 'w' || k === 'W')) { if (!S.pad) { S.pane = 'practise'; if (!cur) startQ(); } S.pad = !S.pad; if (S.sync && S.sessionLive) bcast({ t: 'pad-open', open: S.pad, sessionId: currentSessionId(), qid: cur ? cur.q.id : '', q: S.pad && cur ? lightQ(cur.q) : null, layer: S.padLayer || 'q', padAns: S.pad && S.padLayer === 'ans' ? padAnsPayload(cur && cur.q) : null, strokes: cur ? (padStrokes[cur.q.id] || []) : [] }); }
    else if (k === 'n' || k === 'N') { if (cur && cur.done && S.pane === 'practise') { finish(); startQ(); } else did = false; }
    else if (k === 'h' || k === 'H') { if (cur && S.pane === 'practise') { if (cur.hintsOpen === false && cur.hints > 0) cur.hintsOpen = true; else if (cur.hints < (cur.q.hint || []).length) { cur.hints++; cur.hintsOpen = true; } else did = false; } else did = false; }
    else if (k === 's' || k === 'S') { if (cur && S.pane === 'practise') { if ((cur.ok || cur.badWork) && !cur.sol) cur.solPeek = !cur.solPeek; else if (!cur.sol) { cur.sol = true; cur.done = true; cur.solOpen = true; } else cur.solOpen = cur.solOpen === false; } else did = false; }
    else if (k === 'm' || k === 'M') { if (T) toggleFlag(T.code, S.sec, curLevel(T)); else did = false; }
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && T && S.pane === 'practise') { const lvs = levelsOf(T), i = lvs.indexOf(curLevel(T)), j = i + (k === 'ArrowRight' ? 1 : -1); if (j >= 0 && j < lvs.length) { finish(); S.level[T.code] = lvs[j]; startQ(); } else did = false; }
    else if (k === 'p' || k === 'P') { const o = ['learn', 'we', 'practise'], i = o.indexOf(S.pane); finish(); S.pane = o[(i + 1) % 3]; if (S.pane === 'practise') startQ(); }
    else if (k === '[') stepType(-1);
    else if (k === ']') stepType(1);
    else did = false;
    if (did) { e.preventDefault(); save(); render(); syncOut(); }
  });

  let drag = null, sbDrag = null, sumDrag = null, suppressSumClick = false;
  const sumHitDrop = (x, y) => {
    const els = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [];
    for (const n of els) {
      const dz = n && n.closest && n.closest('[data-drop="sum-hw"]');
      if (dz) return dz;
    }
    return null;
  };
  document.addEventListener('pointerdown', (e) => {
    lastAct = Date.now();
    if (ROLE === 'gv' && showSum && e.button === 0) {
      const rmBtn = e.target.closest && e.target.closest('.sum-hw-rm,.sum-hw-x,[data-a="sum-bp-toggle"]');
      const pd = !rmBtn && e.target.closest && e.target.closest('[data-pdrag]');
      if (pd) {
        sumDrag = {
          el: pd,
          kind: pd.dataset.pdrag,
          sec: pd.dataset.sec || S.sec,
          code: pd.dataset.code || S.code,
          lv: pd.dataset.lv || 'Medium',
          qid: pd.dataset.qid || '',
          is: pd.dataset.is || '',
          i: pd.dataset.i !== undefined ? +pd.dataset.i : -1,
          n: +(pd.dataset.n || 2),
          label: pd.dataset.dlabel || pd.dataset.code || 'Câu BTVN',
          x0: e.clientX,
          y0: e.clientY,
          active: false,
          ghost: null,
        };
        return;
      }
    }
    const sb = e.target.closest && e.target.closest('#sbsplit');
    if (sb) {
      const body = sb.closest('.sb-body');
      const br = body.getBoundingClientRect();
      sbDrag = { body, br, stk: body.classList.contains('stack') };
      body.classList.add('dragging');
      try { sb.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
      e.preventDefault();
      return;
    }
    const sp = e.target.closest && e.target.closest('#split'); if (!sp) return;
    const g = sp.closest('.pgrid'), Tsp = curT(), ch15Sp = Tsp && isCh15BeadFlow(Tsp);
    const w0 = ch15Sp ? (CH15_SIDE_OPEN ? Math.max(280, S.sw || 300) : 56) : (S.sw == null ? 56 : S.sw);
    drag = { x: e.clientX, w: w0, g, W: g.getBoundingClientRect().width };
    g.classList.add('dragging'); try { sp.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    e.preventDefault();
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (sumDrag) {
      const dist = Math.hypot(e.clientX - sumDrag.x0, e.clientY - sumDrag.y0);
      if (!sumDrag.active && dist >= 6) {
        sumDrag.active = true;
        document.body.classList.add('is-sum-dragging');
        if (sumDrag.el) sumDrag.el.classList.add('dragging');
        const g = document.createElement('div');
        g.className = 'sum-drag-ghost';
        g.textContent = sumDrag.label;
        document.body.appendChild(g);
        sumDrag.ghost = g;
      }
      if (sumDrag.active && sumDrag.ghost) {
        sumDrag.ghost.style.left = e.clientX + 'px';
        sumDrag.ghost.style.top = e.clientY + 'px';
        document.querySelectorAll('.sum-hw-over').forEach((x) => x.classList.remove('sum-hw-over'));
        const dz = sumHitDrop(e.clientX, e.clientY);
        if (dz) dz.classList.add('sum-hw-over');
      }
      return;
    }
    if (sbDrag) {
      const pct = sbDrag.stk
        ? ((e.clientY - sbDrag.br.top) / Math.max(1, sbDrag.br.height)) * 100
        : ((e.clientX - sbDrag.br.left) / Math.max(1, sbDrag.br.width)) * 100;
      const cl = Math.max(24, Math.min(68, Math.round(pct)));
      sbDrag.body.style.setProperty('--sbs', cl + '%');
      if (ROLE === 'hs') HS.sbSplit = cl; else S.sbSplit = cl;
      return;
    }
    if (!drag) return;
    const w = Math.max(56, Math.min(Math.round(drag.W * 0.7), drag.w + (drag.x - e.clientX)));
    S.sw = w; if (curT() && isCh15BeadFlow(curT())) CH15_SIDE_OPEN = w >= 120;
    drag.g.style.setProperty('--sw', w + 'px'); drag.g.classList.toggle('is-mini', w < 120);
  });
  const endDrag = (e) => {
    if (sumDrag) {
      const d = sumDrag; sumDrag = null;
      if (d.ghost && d.ghost.parentNode) d.ghost.remove();
      if (d.el) d.el.classList.remove('dragging');
      document.body.classList.remove('is-sum-dragging');
      document.querySelectorAll('.sum-hw-over').forEach((x) => x.classList.remove('sum-hw-over'));
      if (d.active && e && e.type === 'pointerup') {
        suppressSumClick = true;
        setTimeout(() => { suppressSumClick = false; }, 120);
        const dz = sumHitDrop(e.clientX, e.clientY);
        if (dz) {
          const rTr = sumRowOf(dz);
          sumAnchorCode = (rTr && rTr.dataset && rTr.dataset.rowCode) || dz.dataset.code || '';
          if (d.kind === 'sum-q') {
            const e0 = S.log[d.i];
            if (e0 && !S.hw.some((h) => h.id === e0.id)) S.hw.push(mkHwEntry(e0.id, e0.sec, e0.code, e0.level));
            save(); render();
          } else if (d.kind === 'sum-bank-q') {
            if (d.qid && !S.hw.some((h) => h.id === d.qid)) S.hw.push(mkHwEntry(d.qid, d.sec, d.code, d.lv));
            save(); render();
          } else if (d.kind === 'sum-cell') {
            const idxs = String(d.is || '').split(',').filter(Boolean).map((x) => +x).filter((n) => Number.isInteger(n) && n >= 0);
            idxs.forEach((i) => {
              const e0 = S.log[i];
              if (e0 && !S.hw.some((h) => h.id === e0.id)) S.hw.push(mkHwEntry(e0.id, e0.sec, e0.code, e0.level));
            });
            save(); render();
          } else if (d.kind === 'sum-skill') {
            addHwForSkill(d.sec, d.code, d.lv, d.n).then(() => { save(); render(); });
          }
        }
      }
      return;
    }
    if (sbDrag) { sbDrag.body.classList.remove('dragging'); sbDrag = null; if (ROLE === 'gv') save(); }
    if (!drag) return; drag.g.classList.remove('dragging'); if (S.sw < 120) { S.sw = 56; drag.g.style.setProperty('--sw', '56px'); } if (curT() && isCh15BeadFlow(curT())) CH15_SIDE_OPEN = S.sw >= 120; drag = null; save();
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('dblclick', (e) => { if (e.target.closest && e.target.closest('#split')) { const Tsp = curT(); if (Tsp && isCh15BeadFlow(Tsp)) { CH15_SIDE_OPEN = !CH15_SIDE_OPEN; if (CH15_SIDE_OPEN && (!S.sw || S.sw < 120)) S.sw = 320; } else { S.sw = (S.sw == null || S.sw < 120) ? 440 : 56; } save(); render(); } });

  document.addEventListener('click', (e) => {
    if (suppressSumClick) { suppressSumClick = false; e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest('[data-a]');
    if (ROLE === 'ph') {
      if (!b) return;
      const a = b.dataset.a, v = b.dataset.v;
      if (a === 'ph-sch-filter') { PH.schFilter = v || 'all'; renderParent(); }
      else if (a === 'ph-sess-toggle') {
        const ctx0 = phContext();
        const defId = ctx0.doneSessions.length ? (ctx0.doneSessions[0].id || `${ctx0.doneSessions[0].dateISO}_${ctx0.doneSessions[0].time || ''}`) : (ctx0.upcomingSessions[0] ? (ctx0.upcomingSessions[0].id || `${ctx0.upcomingSessions[0].dateISO}_${ctx0.upcomingSessions[0].time || ''}`) : '');
        const curOpen = Object.prototype.hasOwnProperty.call(PH.openSess, v) ? !!PH.openSess[v] : (v === defId);
        PH.openSess[v] = !curOpen;
        renderParent();
      }
      else if (a === 'ph-sess-future') { PH.showFutureBySess[v] = !PH.showFutureBySess[v]; renderParent(); }
      else if (a === 'ph-sess-more') { PH.showAllSess = !PH.showAllSess; renderParent(); }
      else if (a === 'ph-ch') { PH.chSel = (PH.chSel && String(PH.chSel) === String(v)) ? null : (v || null); renderParent(); }
      else if (a === 'ph-ch-filter') { PH.chFilter = v || 'all'; renderParent(); }
      else if (a === 'ph-et-toggle') { PH.etOpen = !PH.etOpen; renderParent(); }
      else if (a === 'ph-print') { window.print(); }
      else if (a === 'ph-copy') {
        const txt = phBuildShareText(phContext());
        const okSet = () => { PH.copied = true; renderParent(); setTimeout(() => { PH.copied = false; if (ROLE === 'ph') renderParent(); }, 2400); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(okSet, okSet);
        } else { okSet(); }
      } else if (a === 'ph-back-gv') {
        const base = location.href.split('#')[0].split('?')[0];
        location.href = `${base}?v=${ASSET_VER}&stage=plan&stu=${encodeURIComponent(hsStudentId())}`;
      }
      return;
    }
    if (ROLE === 'hs') {
      if (!b) return; const a = b.dataset.a, v = b.dataset.v;
      if (a === 'hs-ui-scale') { const ord = [100, 115, 130]; HS.uiScale = ord[(ord.indexOf(HS.uiScale || 100) + 1) % ord.length]; renderStudent(); return; }
      else if (a === 'math-kb-toggle') { MATH_KB_OPEN = !MATH_KB_OPEN; renderStudent(); return; }
      else if (a === 'opt') {
        if (HS.pad && !HS.q && HS.localPadQ) {
          if (!HS.waitPractice) return;
          const q0 = HS.localPadQ, o = (q0.mcq || []).find((x) => x.id === v), st = (HS.livePracSt[q0.id] = HS.livePracSt[q0.id] || {});
          st.pick = v; st.ok = !!(o && o.correct);
          st.fb = st.ok ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — xem lại hoặc chọn phương án khác.' };
          renderStudent();
        } else if (!HS.sessionPaused && HS.q && HS.sessionId) bcast({ t: 'pick', qid: HS.q.id, optId: v });
      }
      else if (a === 'hs-send') {
        if (HS.pad && !HS.q && HS.localPadQ) {
          if (!HS.waitPractice) return;
          const q0 = HS.localPadQ, st = (HS.livePracSt[q0.id] = HS.livePracSt[q0.id] || { vals: [] });
          const vals = Array.isArray(st.vals) ? st.vals : [];
          if (!vals.some((x) => (x || '').trim())) { st.ok = false; st.fb = { k: 'warn', t: 'Nhập đáp án trước khi kiểm tra.' }; }
          else { const r = G.gradeInputs(q0, vals); st.ok = !!r.ok; st.fields = r.fields || []; st.fb = r.ok ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — thử lại nhé.' }; }
          renderStudent();
        } else if (!HS.sessionPaused && HS.q && HS.sessionId) { clearTimeout(hsTimer); bcast({ t: 'submit', qid: HS.q.id, vals: (cur && cur.vals) || [] }); }
      }
      else if (a === 'self-ok' || a === 'self-bad') {
        if (HS.pad && !HS.q && HS.localPadQ) {
          if (!HS.waitPractice) return;
          const q0 = HS.localPadQ, st = (HS.livePracSt[q0.id] = HS.livePracSt[q0.id] || {});
          st.pick = a === 'self-ok' ? 'ok' : 'bad'; st.ok = a === 'self-ok';
          st.fb = st.ok ? { k: 'ok', t: '✓ Đã tự chấm: đúng.' } : { k: 'bad', t: 'Chưa đúng — xem lời giải mẫu để đối chiếu.' };
          renderStudent();
        } else if (!HS.sessionPaused && HS.q && HS.sessionId) bcast({ t: 'self', qid: HS.q.id, ok: a === 'self-ok' });
      }
      else if (a === 'ins') {
        const lpi = b.dataset.lpi;
        if (lpi) {
          const st = (HS.livePracSt[lpi] = HS.livePracSt[lpi] || { vals: [] });
          st.vals = Array.isArray(st.vals) ? st.vals : [];
          const i = (lastInp && lastInp.dataset && lastInp.dataset.lpi === lpi) ? +(lastInp.dataset.idx || 0) : 0;
          st.vals[i] = (st.vals[i] || '') + v;
          renderStudent();
        } else if (cur && (HS.sessionPaused ? false : true)) {
          const i = (lastInp && lastInp.dataset && lastInp.dataset.qi !== undefined) ? +lastInp.dataset.qi : 0;
          if (!HS.q && HS.localPadQ) {
            const st = (HS.livePracSt[HS.localPadQ.id] = HS.livePracSt[HS.localPadQ.id] || { vals: [] });
            st.vals = Array.isArray(st.vals) ? st.vals : [];
            st.vals[i] = (st.vals[i] || '') + v;
            renderStudent();
          } else if (HS.q && HS.sessionId) {
            cur.vals[i] = (cur.vals[i] || '') + v; HS.vals = cur.vals; renderStudent(); bcast({ t: 'vals', qid: HS.q.id, vals: cur.vals });
          }
        }
      }
      else if (a === 'hs-pad') { HS.pad = !HS.pad; HS.localPadQ = null; renderStudent(); if (HS.q && HS.sessionId) bcast({ t: 'pad-open', open: HS.pad, sessionId: HS.sessionId, qid: HS.q.id, strokes: padStrokes[HS.q.id] || [] }); }
      else if (a === 'hs-live-mode') {
        if (v === 'follow') { HS.liveView = null; HS.liveDetour = false; }
        else {
          HS.liveView = v;
          if ((HS.livePane || HS.q) && HS.liveCode) {
            HS.livePracSec = HS.liveSec || HS.sec || HS.livePracSec;
            HS.livePracCode = HS.liveCode;
          }
        }
        renderStudent();
      }
      else if (a === 'hs-road-toggle') { HS.roadOpen = !HS.roadOpen; renderStudent(); }
      else if (a === 'hs-road-pick') {
        const pSec = b.dataset.s || HS.liveSec || '14.3', pCode = v || '';
        const isPairedNow = !!(HS.livePane || HS.q);
        if (!isPairedNow) HS.waitPractice = false;
        if (isPairedNow && pCode === HS.liveCode) { HS.liveView = null; HS.liveDetour = false; }
        else { HS.livePracSec = pSec; HS.livePracCode = pCode; HS.livePracIdx = 0; if (isPairedNow) { HS.liveDetour = true; if (!HS.liveView) HS.liveView = 'learn'; } }
        renderStudent();
      }
      else if (a === 'hs-live-code') { HS.livePracSec = b.dataset.s || HS.livePracSec; HS.livePracCode = v || ''; HS.livePracIdx = 0; renderStudent(); }
      else if (a === 'hs-lp-lv') { HS.livePracLv = v || 'Easy'; HS.livePracIdx = 0; renderStudent(); }
      else if (a === 'hs-lp-next') { HS.livePracIdx++; renderStudent(); }
      else if (a === 'hs-lp-jump') { HS.livePracIdx = +v || 0; renderStudent(); }
      else if (a === 'hs-lp-hint') {
        if (!(HS.livePane || HS.q) && !HS.waitPractice) return;
        if (HS.exam && HS.q && HS.q.id === v) return;
        const st = (HS.livePracSt[v] = HS.livePracSt[v] || {});
        if (st.hintsOpen === false && (st.hints || 0) > 0) st.hintsOpen = true;
        else { st.hints = (st.hints || 0) + 1; st.hintsOpen = true; }
        if (HS.q && HS.q.id === v && !HS.exam && !HS.sessionPaused && HS.sessionId) bcast({ t: 'hs-hint', qid: v, hints: st.hints });
        renderStudent();
      }
      else if (a === 'hs-lp-hhide') { const st = (HS.livePracSt[v] = HS.livePracSt[v] || {}); st.hintsOpen = false; renderStudent(); }
      else if (a === 'hs-lp-hshow') { const st = (HS.livePracSt[v] = HS.livePracSt[v] || {}); st.hshown = st.hshown || {}; st.hshown[+b.dataset.h] = true; renderStudent(); }
      else if (a === 'hs-lp-sol') { if (!(HS.livePane || HS.q) && !HS.waitPractice) return; const st = (HS.livePracSt[v] = HS.livePracSt[v] || {}); st.showSol = !st.showSol; renderStudent(); }
      else if (a === 'hs-lp-self') { if (!(HS.livePane || HS.q) && !HS.waitPractice) return; const qid = b.dataset.qid, st = (HS.livePracSt[qid] = HS.livePracSt[qid] || {}); st.ok = true; st.fb = { k: 'ok', t: '✓ Đã tự chấm: đúng.' }; renderStudent(); }
      else if (a === 'hs-lp-chk') {
        if (!(HS.livePane || HS.q) && !HS.waitPractice) return;
        const sch = hsScheduleOf(readTeacherSnap()), todayISO = isoLocal(new Date());
        const tc = sch.find((it) => !it.done && it.dateISO === todayISO) || sch.find((it) => !it.done);
        const uSec = HS.livePracSec || HS.liveSec || HS.sec || (tc && tc.secs && tc.secs[0]) || '14.3';
        const P0 = window.M3P && window.M3P[uSec], T0 = P0 && (P0.types.find((t) => t.code === (HS.livePracCode || HS.liveCode)) || P0.types[0]);
        const q = T0 && allQs(T0).find((x) => x.id === v);
        if (q) {
          const st = (HS.livePracSt[v] = HS.livePracSt[v] || { vals: [] }), vals = Array.isArray(st.vals) ? st.vals : [];
          if (!vals.some((x) => (x || '').trim())) { st.ok = false; st.fb = { k: 'warn', t: 'Nhập đáp án trước khi kiểm tra.' }; }
          else { const r = G.gradeInputs(q, vals); st.ok = !!r.ok; st.fb = r.ok ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — xem lại Learn hoặc thử lại nhé.' }; }
          renderStudent();
        }
      } else if (a === 'hs-lp-opt') {
        if (!(HS.livePane || HS.q) && !HS.waitPractice) return;
        const qid = b.dataset.qid, sch = hsScheduleOf(readTeacherSnap()), todayISO = isoLocal(new Date());
        const tc = sch.find((it) => !it.done && it.dateISO === todayISO) || sch.find((it) => !it.done);
        const uSec = HS.livePracSec || HS.liveSec || HS.sec || (tc && tc.secs && tc.secs[0]) || '14.3';
        const P0 = window.M3P && window.M3P[uSec], T0 = P0 && (P0.types.find((t) => t.code === (HS.livePracCode || HS.liveCode)) || P0.types[0]);
        const q = T0 && allQs(T0).find((x) => x.id === qid);
        if (q) { const o = (q.mcq || []).find((x) => x.id === v); HS.livePracSt[qid] = Object.assign(HS.livePracSt[qid] || {}, { pick: v, ok: !!(o && o.correct) }); renderStudent(); }
      } else if (a === 'hs-lp-pad') {
        const T0 = findT(b.dataset.s, b.dataset.c), q = T0 && allQs(T0).find((x) => x.id === v);
        if (q) { HS.localPadQ = q; HS.pad = true; renderStudent(); }
      }
      else if (a === 'pad-undo') { if (window.__padUndo) window.__padUndo(); }
      else if (a === 'pad-clear') { if (window.__padClear) window.__padClear(); }
      else if (a === 'pad-bg') { HS.padBg = v || 'grid'; renderStudent(); }
      else if (a === 'pad-layer') { HS.padLayer = v || 'q'; renderStudent(); }
      else if (a === 'pad-layout') { HS.sbLayout = HS.sbLayout === 'stack' ? 'side' : 'stack'; renderStudent(); }
      else if (a === 'hs-tab') { if (['home', 'schedule', 'live'].includes(v)) HS.backTab = v; HS.tab = v || 'home'; if (HS.tab !== 'live') { HS.liveView = null; HS.waitPractice = false; } HS.pad = false; HS.qModal = null; HS.planPick = null; renderStudent(); }
      else if (a === 'hs-open-study') { if (HS.tab === 'home' || HS.tab === 'schedule') HS.backTab = HS.tab; HS.tab = 'study'; HS.studySec = b.dataset.s || HS.studySec; HS.studyCode = v || ''; HS.studyMode = b.dataset.m === 'we' ? 'we' : 'learn'; HS.qModal = null; renderStudent(); }
      else if (a === 'hs-home-ch') { HS.homeChSel = (HS.homeChSel != null && String(HS.homeChSel) === String(v)) ? null : (v || null); renderStudent(); }
      else if (a === 'hs-home-ch-filter') { HS.homeChFilter = v || 'all'; renderStudent(); }
      else if (a === 'hs-rev-more') { HS.revExpanded = !HS.revExpanded; renderStudent(); }
      else if (a === 'hs-plan-more') { HS.planExpanded = !HS.planExpanded; renderStudent(); }
      else if (a === 'hs-plan-pick') { HS.planPick = (!v || HS.planPick === v) ? null : v; renderStudent(); }
      else if (a === 'hs-prep-open-q') { HS.tab = 'live'; HS.liveView = 'practise'; HS.liveDetour = !!(HS.livePane || HS.q); HS.waitPractice = false; HS.livePracSec = b.dataset.s || HS.livePracSec; HS.livePracCode = v || ''; HS.livePracIdx = 0; HS.pad = false; HS.qModal = null; renderStudent(); }
      else if (a === 'hs-study-ch') { const s0 = SECS.find((s) => s.types && s.types.length && String(s.chNum) === String(v)); if (s0) { HS.studySec = s0.sec; HS.studyCode = s0.types[0].code; renderStudent(); } }
      else if (a === 'hs-study-sec') { HS.studySec = v; const sm = secMeta(v); HS.studyCode = sm && sm.types[0] ? sm.types[0].code : ''; renderStudent(); }
      else if (a === 'hs-study-code') { HS.studyCode = v; renderStudent(); }
      else if (a === 'hs-study-mode') { const nm = v === 'we' ? 'we' : 'learn'; HS.studyMode = nm; if (HS.tab === 'live') HS.liveView = nm; renderStudent(); }
      else if (a === 'hs-lp') { if (HS.studyCode) HS.studyLp[HS.studyCode] = +v; renderStudent(); }
      else if (a === 'hs-wi') { if (HS.studyCode) HS.studyWi[HS.studyCode] = +v; renderStudent(); }
      else if (a === 'hs-fm-pick') {
        if (HS.studyCode) {
          const idxMap = HS.studyMode === 'we' ? HS.studyWi : HS.studyLp;
          HS.studyFmSel[HS.studyCode + '|' + (idxMap[HS.studyCode] || 0)] = +v;
        }
        renderStudent();
      }
      else if (a === 'hs-fm-var') {
        if (HS.studyCode) {
          const idxMap = HS.studyMode === 'we' ? HS.studyWi : HS.studyLp;
          const k0 = HS.studyCode + '|' + (idxMap[HS.studyCode] || 0);
          HS.studyFmVar[k0] = +v;
          HS.studyFmSel[k0] = 0;
        }
        renderStudent();
      }
      else if (a === 'hs-l-prev' || a === 'hs-l-next' || a === 'hs-l-all') {
        const T0 = findT(HS.studySec, HS.studyCode);
        if (T0 && T0.tabs && T0.tabs.length) {
          const p = Math.min(HS.studyLp[T0.code] || 0, T0.tabs.length - 1), key = T0.code + '|' + p, n = T0.tabs[p].ki.st.length, k = Math.min(HS.studyLs[key] || 1, Math.max(1, n));
          HS.studyLs[key] = a === 'hs-l-next' ? Math.min(n, k + 1) : a === 'hs-l-prev' ? Math.max(1, k - 1) : n;
          renderStudent();
        }
      } else if (a === 'hs-we-prev' || a === 'hs-we-next' || a === 'hs-we-all') {
        const T0 = findT(HS.studySec, HS.studyCode);
        if (T0 && T0.tabs && T0.tabs.length) {
          const wi = Math.min(HS.studyWi[T0.code] || 0, T0.tabs.length - 1), key = T0.code + '|' + wi, n = T0.tabs[wi].we.st.length, k = Math.min(HS.studyWe[key] || 1, Math.max(1, n));
          HS.studyWe[key] = a === 'hs-we-next' ? Math.min(n, k + 1) : a === 'hs-we-prev' ? Math.max(1, k - 1) : n;
          renderStudent();
        }
      } else if (a === 'hs-hw-select') { HS.hwSel = v; HS.hwOpen = v; renderStudent(); }
      else if (a === 'hs-hw-open') { HS.hwSel = v; HS.hwOpen = HS.hwOpen === v ? null : v; renderStudent(); }
      else if (a === 'hs-hw-chk') {
        const snap = readTeacherSnap(), hw = snap.hw.find((x) => x.id === v), T0 = hw && findT(hw.sec, hw.code), q = T0 && allQs(T0).find((x) => x.id === v);
        if (q) {
          const st = (HS.hwAns[v] = HS.hwAns[v] || { vals: [] });
          const vals = Array.isArray(st.vals) ? st.vals : [];
          if (!vals.some((x) => (x || '').trim())) { st.ok = false; st.fb = { k: 'warn', t: 'Nhập đáp án trước khi kiểm tra.' }; }
          else {
            const r = G.gradeInputs(q, vals);
            st.ok = !!r.ok;
            st.fb = r.ok ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — em xem lại Learn / Ví dụ mẫu rồi thử lại nhé.' };
            syncHsHwToSchedule(v, st.ok, hw);
          }
          saveHsHw(); renderStudent();
        }
      } else if (a === 'hs-hw-opt') {
        const hid = b.dataset.hwid, snap = readTeacherSnap(), hw = snap.hw.find((x) => x.id === hid), T0 = hw && findT(hw.sec, hw.code), q = T0 && allQs(T0).find((x) => x.id === hid);
        if (q) {
          const o = (q.mcq || []).find((x) => x.id === v);
          const isOk = !!(o && o.correct);
          HS.hwAns[hid] = Object.assign(HS.hwAns[hid] || {}, { pick: v, ok: isOk, fb: isOk ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — xem lại lý do bên dưới hoặc thử lại nhé.' } });
          syncHsHwToSchedule(hid, isOk, hw);
          saveHsHw(); renderStudent();
        }
      } else if (a === 'hs-hw-self') {
        const hid = b.dataset.hwid, st = (HS.hwAns[hid] = HS.hwAns[hid] || {});
        if (v === 'ok') {
          st.ok = true;
          st.selfGraded = true;
          const snap = readTeacherSnap(), hw = snap.hw.find((x) => x.id === hid);
          syncHsHwToSchedule(hid, true, hw, { selfGraded: true });
        }
        else if (v === 'sol') st.showSol = !st.showSol;
        saveHsHw(); renderStudent();
      } else if (a === 'hs-sch-mode') { HS.schMode = v === 'list' ? 'list' : 'month'; renderStudent(); }
      else if (a === 'hs-cal-nav') { HS.calOffset = v === '0' ? 0 : (HS.calOffset || 0) + (+v || 0); renderStudent(); }
      else if (a === 'hs-cal-close') { HS.schOpen = null; HS.schPrepOpen = null; HS.schPin = null; renderStudent(); }
      else if (a === 'hs-cal-open-sess' || a === 'hs-cal-cell') {
        const it = hsScheduleOf(readTeacherSnap()).find((x) => x && x.id === v);
        if (!it) { HS.schOpen = null; HS.schPrepOpen = null; }
        else if (it.done) { HS.schOpen = HS.schOpen === it.id ? null : it.id; HS.schPrepOpen = null; HS.schPin = null; }
        else { HS.schPrepOpen = HS.schPrepOpen === it.id ? null : it.id; HS.schOpen = null; HS.schPin = null; }
        renderStudent();
      }
      else if (a === 'hs-sch-filter') { HS.schFilter = v || 'all'; HS.schShowAll = false; renderStudent(); }
      else if (a === 'hs-sch-day') { HS.schDay = HS.schDay === v ? null : v; renderStudent(); }
      else if (a === 'hs-sch-more') { HS.schShowAll = !HS.schShowAll; renderStudent(); }
      else if (a === 'hs-sch-form-toggle' || a === 'hs-sch-add' || a === 'hs-sch-done' || a === 'hs-sch-del') {
        return;
      } else if (a === 'hs-wait-try') {
        HS.waitPractice = true; renderStudent();
      } else if (a === 'hs-et-toggle') {
        HS.etOpen = !HS.etOpen; renderStudent();
      } else if (a === 'hs-go-skills') {
        if (HS.tab === 'home' || HS.tab === 'schedule') HS.backTab = HS.tab;
        HS.tab = 'skills'; HS.skFilter = v || 'all'; HS.skSearch = ''; HS.pad = false; renderStudent();
      } else if (a === 'hs-sk-ch') {
        HS.skCh = v || 'all'; HS.skSel = null; renderStudent();
      } else if (a === 'hs-sk-filter') {
        HS.skFilter = v || 'all'; renderStudent();
      } else if (a === 'hs-sk-open') {
        HS.skSel = HS.skSel === v ? null : (v || null); HS.skPin = null; renderStudent();
      } else if (a === 'hs-sk-pin') {
        if (!v || HS.skPin === v) {
          HS.skPin = null;
          if (!v) HS.qModal = null;
        } else {
          HS.skPin = v;
          if (b.dataset.st === 'bad') {
            HS.qModal = {
              sec: b.dataset.sec || '14.2', code: b.dataset.code || '', label: b.dataset.lbl || '',
              n: +(b.dataset.qn || 1), lv: b.dataset.lv || 'Medium', st: 'bad',
              s: +(b.dataset.s || 0), note: b.dataset.note || '', qid: b.dataset.qid || '',
              simIdx: 0, showOrigSol: false,
            };
          }
        }
        renderStudent();
      } else if (a === 'hs-qm-open') {
        HS.qModal = {
          sec: b.dataset.sec || '14.2', code: b.dataset.code || '', label: b.dataset.lbl || '',
          n: +(b.dataset.qn || 1), lv: b.dataset.lv || 'Medium', st: b.dataset.st || 'bad',
          s: +(b.dataset.s || 0), note: b.dataset.note || '', qid: b.dataset.qid || '',
          simIdx: 0, showOrigSol: false,
        };
        renderStudent();
      } else if (a === 'hs-qm-bg') {
        if (e.target === b) { HS.qModal = null; HS.skPin = null; renderStudent(); }
      } else if (a === 'hs-qm-close') {
        HS.qModal = null; HS.skPin = null; renderStudent();
      } else if (a === 'hs-qm-orig-sol') {
        if (HS.qModal) { HS.qModal.showOrigSol = !HS.qModal.showOrigSol; renderStudent(); }
      } else if (a === 'hs-qm-sim-next') {
        if (HS.qModal) { HS.qModal.simIdx = (HS.qModal.simIdx || 0) + 1; renderStudent(); }
      } else if (a === 'hs-qm-sim-sol') {
        const st = (HS.qmSimSt[v] = HS.qmSimSt[v] || {}); st.showSol = !st.showSol; renderStudent();
      } else if (a === 'hs-qm-self') {
        const qid = b.dataset.qid, st = (HS.qmSimSt[qid] = HS.qmSimSt[qid] || {});
        st.ok = true; st.fb = { k: 'ok', t: '✓ Tốt lắm! Em đã tự đối chiếu đúng.' }; renderStudent();
      } else if (a === 'hs-qm-opt') {
        const qid = b.dataset.qid, { simQ } = hsResolveModalQs(HS.qModal);
        if (simQ && simQ.id === qid) {
          const o = (simQ.mcq || []).find((x) => x.id === v);
          HS.qmSimSt[qid] = Object.assign(HS.qmSimSt[qid] || {}, { pick: v, ok: !!(o && o.correct) });
          renderStudent();
        }
      } else if (a === 'hs-qm-chk') {
        const { simQ } = hsResolveModalQs(HS.qModal);
        if (simQ && simQ.id === v) {
          const st = (HS.qmSimSt[v] = HS.qmSimSt[v] || { vals: [] }), vals = Array.isArray(st.vals) ? st.vals : [];
          if (!vals.some((x) => (x || '').trim())) { st.ok = false; st.fb = { k: 'warn', t: 'Nhập đáp án trước khi kiểm tra.' }; }
          else { const r = G.gradeInputs(simQ, vals); st.ok = !!r.ok; st.fb = r.ok ? { k: 'ok', t: '✓ Chính xác!' } : { k: 'bad', t: 'Chưa đúng — xem lại lời giải câu gốc hoặc thử lại nhé.' }; }
          renderStudent();
        }
      } else if (a === 'hs-sk-prac') {
        HS.tab = 'live'; HS.liveView = 'practise'; HS.waitPractice = true; HS.livePracSec = b.dataset.s || HS.liveSec || HS.sec || '14.2'; HS.livePracCode = v || ''; HS.livePracIdx = 0; HS.pad = false; HS.qModal = null; renderStudent();
      } else if (a === 'hs-prep-toggle') {
        const todayISO = isoLocal(new Date());
        const nxt = hsScheduleOf(readTeacherSnap()).filter((x) => x && !x.done && String(x.dateISO || '') >= todayISO)
          .sort((a0, b0) => String(a0.dateISO).localeCompare(String(b0.dateISO)) || String(a0.time).localeCompare(String(b0.time)))[0] || null;
        if (nxt) {
          HS.schPrepOpen = HS.schPrepOpen === nxt.id ? null : nxt.id;
          HS.schOpen = null;
          if (HS.schPrepOpen) HS.calOffset = 0;
        }
        renderStudent();
      } else if (a === 'hs-sch-prep') {
        HS.schPrepOpen = HS.schPrepOpen === v ? null : (v || null); HS.schOpen = null; renderStudent();
      } else if (a === 'hs-open-prep') {
        const todayISO = isoLocal(new Date());
        const nxt = hsScheduleOf(readTeacherSnap()).filter((x) => x && !x.done && String(x.dateISO || '') >= todayISO)
          .sort((a0, b0) => String(a0.dateISO).localeCompare(String(b0.dateISO)) || String(a0.time).localeCompare(String(b0.time)))[0] || null;
        HS.tab = 'schedule'; HS.schMode = 'month'; HS.calOffset = 0; HS.schPrepOpen = nxt ? nxt.id : null; HS.schOpen = null; HS.pad = false; renderStudent();
      } else if (a === 'hs-sch-open') {
        HS.schOpen = HS.schOpen === v ? null : v; HS.schPrepOpen = null; HS.schPin = null; renderStudent();
      } else if (a === 'hs-sch-pin') {
        HS.schPin = (!v || HS.schPin === v) ? null : v; renderStudent();
      } else if (a === 'hs-sch-qst') {
        const sid = b.dataset.sid, hid = b.dataset.hid, qn = +(b.dataset.qn || 0);
        const list = hsScheduleOf(readTeacherSnap());
        const item = list.find((x) => x.id === sid);
        const hw = item && (item.hwItems || []).find((x) => x.id === hid);
        const q = hw && (hw.qs || []).find((x) => x.n === qn);
        if (q) {
          q.st = v || 'todo';
          q.s = q.st === 'todo' ? 0 : (q.s || 0);
          q.selfGraded = q.st !== 'todo';
          if (q.st === 'ok') q.note = '';
          else if (q.st === 'bad') { if (!q.note || q.note === 'Chưa làm') q.note = 'HS tự đánh dấu chưa đúng'; }
          else q.note = 'Chưa làm';
          const qs = hw.qs || [];
          const totSec = qs.reduce((acc, x) => acc + (x.s || 0), 0);
          hw.mins = totSec ? Math.max(1, Math.round(totSec / 60)) : 0;
          hw.status = qs.every((x) => x.st === 'ok') ? 'ok' : qs.some((x) => x.st === 'bad') ? 'bad' : 'todo';
          saveHsScheduleOf(list);
          renderStudent();
        }
      }
      return;
    }
    if ((TOOLS_OPEN && !e.target.closest('.tools-wrap')) || (SRC_OPEN && !e.target.closest('.src-wrap')) || (CAL_OPEN && !e.target.closest('.cal-wrap')) || (GV.stuMenuOpen && !e.target.closest('.gv-sw-wrap'))) {
      if (!e.target.closest('.tools-wrap')) TOOLS_OPEN = false;
      if (!e.target.closest('.src-wrap')) SRC_OPEN = false;
      if (!e.target.closest('.cal-wrap')) CAL_OPEN = false;
      if (!e.target.closest('.gv-sw-wrap')) GV.stuMenuOpen = false;
      if (!b) { render(); return; }
    }
    if (!b) return;
    if (showSum) {
      const rTr = sumRowOf(b);
      sumAnchorCode = (rTr && rTr.dataset && rTr.dataset.rowCode) || '';
    }
    const a = b.dataset.a, v = b.dataset.v, T = curT();
    if (a === 'auto' || a === 'adapt' || a === 'sharesol' || a === 'followsync') return;
    if (a === 'tools-toggle') { TOOLS_OPEN = !TOOLS_OPEN; SRC_OPEN = false; CAL_OPEN = false; render(); return; }
    if (a === 'src-pop-toggle') { SRC_OPEN = !SRC_OPEN; TOOLS_OPEN = false; CAL_OPEN = false; render(); return; }
    if (a === 'cal-pop-toggle') { CAL_OPEN = !CAL_OPEN; TOOLS_OPEN = false; SRC_OPEN = false; render(); return; }
    if (a === 'bank-lv') { const md = b.dataset.m === 'we' ? 'we' : 'prac'; if (T) BANK_LV[T.code + '|' + md] = v || 'Easy'; render(); return; }
    if (a === 'pal-bg') { if (e.target.classList.contains('ovl')) { PAL.open = false; render(); } return; }
    if (a === 'help-bg') { if (e.target.classList.contains('ovl')) { HELP = false; render(); } return; }
    if (a === 'flow-bg') { if (QB.open) QB.open = false; else SIDE.open = false; render(); return; }
    if (a === 'layout-mode') { S.layoutMode = [1, 2, 3, 4].includes(+v) ? +v : 4; TOOLS_OPEN = false; PLAN_OPEN = false; if (S.layoutMode === 3 || S.layoutMode === 4) SIDE.open = false; if (S.layoutMode === 4) QB.open = false; save(); render(); return; }
    if (a === 'plan-drop-toggle') { PLAN_OPEN = !PLAN_OPEN; if (!PLAN_OPEN) QB.open = false; TOOLS_OPEN = false; PAL.open = false; render(); return; }
    if (a === 'pa3-mini-toggle') { S.pa3Mini = !S.pa3Mini; save(); render(); return; }
    if (a === 'pa4-mini-toggle') { S.pa4Mini = !S.pa4Mini; save(); render(); return; }
    if (a === 'pa4-tab') { PA4.tab = v === 'plan' ? 'plan' : 'chapters'; render(); return; }
    if (a === 'pa4-open-plan') { S.pa4Mini = false; PA4.tab = 'plan'; save(); render(); return; }
    if (a === 'pa4-plan-filter') { PA4.filter = v || 'all'; render(); return; }
    if (a === 'pa4-note-toggle') { PA4.noteOpen = !PA4.noteOpen; render(); return; }
    if (a === 'pa4-plan-detail') {
      if (PA4.detailCode === v) { PA4.detailCode = null; PA4.pinQ = null; }
      else {
        PA4.detailCode = v || null;
        if (PA4.pinQ && PA4.pinQ.code !== v) PA4.pinQ = null;
        if (v && isCh15Code(v) && TYPE[v] && !(window.M3P && window.M3P[TYPE[v].sec])) ensurePack(TYPE[v].sec, () => render());
      }
      render(); return;
    }
    if (a === 'pa4-plan-done') { S.manualDone = S.manualDone || {}; S.manualDone[v] = !S.manualDone[v]; save(); render(); return; }
    if (a === 'pa4-qball') {
      const pk = b.dataset.pk || '';
      if (PA4.pinQ && PA4.pinQ.pk === pk) { PA4.pinQ = null; render(); return; }
      PA4.detailCode = b.dataset.c || PA4.detailCode;
      PA4.pinQ = {
        pk, code: b.dataset.c || '', sec: b.dataset.s || '',
        qn: +(b.dataset.qn || 1), lv: b.dataset.lv || 'Medium',
        st: b.dataset.st || 'todo', secTime: +(b.dataset.sec || 0),
        lbl: b.dataset.lbl || '', note: b.dataset.note || '',
        qid: b.dataset.qid || '',
        ssId: b.dataset.ssid || '',
        attemptId: b.dataset.aid || '',
        stepLbl: b.dataset.stepLbl || '',
        stepId: b.dataset.stepId || '',
        stepIdx: b.dataset.stepIdx != null ? +b.dataset.stepIdx : -1,
      };
      render(); return;
    }
    if (a === 'pa4-qball-x') { PA4.pinQ = null; render(); return; }
    if (a === 'pa4-q-open') { if (PA4.pinQ) pa4OpenQuestion(PA4.pinQ, 'open'); return; }
    if (a === 'pa4-q-sim') { if (PA4.pinQ) pa4OpenQuestion(PA4.pinQ, 'sim'); return; }
    if (a === 'pa4-q-regrade') { if (PA4.pinQ) pa4RegradePinnedQ(PA4.pinQ, v === 'ok' ? 'ok' : 'bad'); return; }
    if (a === 'pa4-go-step') {
      const code = b.dataset.c || '', sec = b.dataset.s || (TYPE[code] && TYPE[code].sec) || S.sec;
      const targetIdx = Math.max(0, +(b.dataset.idx || 0));
      if (!code) return;
      finish();
      S.sec = sec;
      S.code = code;
      S.pane = 'practise';
      S.c15Step = S.c15Step || {};
      S.c15Step[code] = targetIdx;
      if (S.detourFrom && (S.code === S.detourFrom.code || S.plan.some((x) => x.code === S.code))) S.detourFrom = null;
      touchRecent(S.code);
      ensurePack(sec, () => {
        const T0 = findT(sec, code);
        if (T0 && isCh15BeadFlow(T0)) {
          const steps = ch15StepsOf(T0);
          const si = Math.max(0, Math.min(steps.length - 1, targetIdx));
          const picked = steps[si] && pickCh15StepQ(T0, steps[si], { advance: false });
          if (picked) loadCh15Q(T0, si, picked);
          else startQ();
        } else {
          startQ();
        }
        save(); render();
      });
      save(); render(); return;
    }
    if (a === 'pa4-ch') { PA4.ch = v; render(); return; }
    if (a === 'pa4-sec-toggle') { S.pa4OpenSec = S.pa4OpenSec || {}; S.pa4OpenSec[v] = S.pa4OpenSec[v] === false; save(); render(); return; }
    if (a === 'pa4-go') { goTo(b.dataset.s, v, 'practise'); return; }
    if (a === 'un-add') {
      const idx = S.plan.findIndex((p) => p.code === v);
      if (idx >= 0) S.plan.splice(idx, 1);
      else { addPlan(v, b.dataset.s, 10); pa4StripScrollEnd = true; }
      syncPlanToTargetSlot(); save(); render(); syncOut(); return;
    }
    if (a === 'un-add-sec') {
      const sm = secMeta(v);
      if (sm) {
        const allIn = sm.types.length > 0 && sm.types.every((t) => S.plan.some((p) => p.code === t.code));
        if (allIn) S.plan = S.plan.filter((p) => !sm.types.some((t) => t.code === p.code));
        else { sm.types.forEach((t) => addPlan(t.code, sm.sec, 8)); pa4StripScrollEnd = true; }
      }
      syncPlanToTargetSlot(); save(); render(); syncOut(); return;
    }
    if (a === 'un-del') { if (S.upNext) { S.upNext.splice(+v, 1); save(); render(); } return; }
    if (a === 'un-clear') { S.upNext = []; save(); render(); return; }
    if (a === 'un-go') { goUpNext(+v); return; }
    if (a === 'un-go-next') { goUpNext(0); return; }
    if (a === 'side-toggle') { SIDE.open = !SIDE.open; if (!SIDE.open) QB.open = false; TOOLS_OPEN = false; PAL.open = false; render(); return; }
    if (a === 'side-close') { SIDE.open = false; QB.open = false; render(); return; }
    if (a === 'side-filter') { SIDE.filter = v; render(); return; }
    if (a === 'side-done') { S.manualDone = S.manualDone || {}; S.manualDone[v] = !S.manualDone[v]; save(); render(); return; }
    if (a === 'side-go') {
      const itS = S.plan[+v];
      if (itS) {
        QB.open = false;
        if (S.stage !== 'run') { S.stage = 'run'; S.panel = null; TOOLS_OPEN = false; }
        goTo(itS.sec, itS.code, 'practise');
      }
      return;
    }
    if (a === 'topic-toggle') { QB.open = !QB.open; if (QB.open) { SIDE.open = true; qbJustOpened = true; QB.q = ''; } render(); return; }
    if (a === 'board-open') {
      if (S.stage === 'run') {
        QB.open = !QB.open;
        if (QB.open) { if (S.layoutMode === 3) S.pa3Mini = false; qbJustOpened = true; QB.q = ''; }
      } else { SIDE.open = true; QB.open = true; qbJustOpened = true; QB.q = ''; }
      TOOLS_OPEN = false; PAL.open = false; render(); return;
    }
    if (a === 'board-close') { QB.open = false; render(); return; }
    if (a === 'qb-ch') { QB.ch = v; render(); return; }
    if (a === 'qb-mode') { QB.mode = v; render(); return; }
    if (a === 'qb-dock') { QB.dock = v === 'left' ? 'left' : 'bottom'; render(); return; }
    if (a === 'qb-pick') {
      if (QB.mode === 'detour') { QB.open = false; goDetour(b.dataset.s, v, 'practise'); return; }
      addPlan(v, b.dataset.s, 10, insertAfterCurIdx()); syncPlanToTargetSlot(); save(); render(); return;
    }
    if (a === 'qb-addsec') {
      const s = secMeta(v);
      if (s) {
        const add = s.types.filter((t) => !S.plan.some((p) => p.code === t.code)).map((t) => ({ code: t.code, sec: s.sec, min: 8 }));
        if (add.length) { S.plan.splice(insertAfterCurIdx(), 0, ...add); syncPlanToTargetSlot(); save(); render(); }
      }
      return;
    }
    if (a === 'open-side') { const To = curT(); if (To && isCh15BeadFlow(To)) { CH15_SIDE_OPEN = true; if (!S.sw || S.sw < 120) S.sw = 300; } else if (S.sw == null || S.sw < 120) S.sw = 320; }
    if (a === 'close-side') { CH15_SIDE_OPEN = false; if (!(curT() && isCh15BeadFlow(curT()))) S.sw = 56; save(); render(); return; }
    if (a === 'edit-stu') {
      const stu = activeStudent();
      GV.editStuId = stu ? (GV.editStuId === stu.id ? null : stu.id) : null;
      GV.delStuConfirm = null; GV.addStuForm = false;
      render();
      if (GV.editStuId) { const inp = $('#stuInp'); if (inp) inp.focus(); }
      return;
    }
    if (a === 'gv-stu-edit') {
      GV.editStuId = GV.editStuId === v ? null : (v || null);
      GV.delStuConfirm = null; GV.addStuForm = false;
      render();
      if (GV.editStuId) { const inp = $('#stuInp'); if (inp) inp.focus(); }
      return;
    }
    if (a === 'gv-stu-edit-cancel') { GV.editStuId = null; GV.delStuConfirm = null; render(); return; }
    if (a === 'gv-stu-edit-save') {
      const r = loadRoster();
      const target = r.list.find((x) => x.id === v);
      if (target) {
        const nm = (($('#stuInp') && $('#stuInp').value) || '').trim();
        const gr = (($('#gvEditStuGrade') && $('#gvEditStuGrade').value) || '').trim();
        const tg = (($('#gvEditStuTarget') && $('#gvEditStuTarget').value) || '').trim();
        const nt = (($('#gvEditStuNote') && $('#gvEditStuNote').value) || '').trim();
        if (nm) target.name = nm;
        if (gr) target.grade = gr;
        if (tg) target.target = tg;
        target.teacherNote = nt;
        if (target.id === r.activeId) { S.studentName = target.name; save(); }
        saveRoster(r);
      }
      GV.editStuId = null; GV.delStuConfirm = null; render(); return;
    }
    if (a === 'gv-stu-del-ask') { GV.delStuConfirm = GV.delStuConfirm === v ? null : (v || null); render(); return; }
    if (a === 'gv-stu-del-confirm') {
      const r = loadRoster();
      if (r.list.length <= 1) return;
      const wasActive = r.activeId === v;
      r.list = r.list.filter((x) => x.id !== v);
      delete STU_LIVE_MEM[v];
      if (wasActive && r.list[0]) {
        r.activeId = r.list[0].id;
        applyStudentToS(r.list[0], true);
      }
      saveRoster(r);
      GV.editStuId = null; GV.delStuConfirm = null; GV.view = 'students';
      render(); return;
    }
    if (a === 'pvh-step') {
      const P0 = S.prevHw[0], it = P0 && P0.items[+b.dataset.i], fld = b.dataset.f, d = +b.dataset.d;
      if (it && (fld === 'done' || fld === 'right')) {
        P0.demo = false;
        if (fld === 'done') {
          it.done = Math.max(0, Math.min(it.n, it.done + d));
          if (it.right > it.done) it.right = it.done;
        } else {
          it.right = Math.max(0, Math.min(it.n, it.right + d));
          if (it.right > it.done) it.done = it.right;
        }
        save(); render();
      }
      return;
    }
    if (a === 'open-hs') {
      S.sync = true; save();
      const base = location.href.split('#')[0].split('?')[0];
      const stuId = (activeStudent() && activeStudent().id) || 'stu_phuc';
      const hsHref = `${base}?role=hs&stu=${encodeURIComponent(stuId)}&v=${ASSET_VER}`;
      const w = window.open(hsHref, 'm3hs_v5p_' + stuId, 'width=1280,height=800');
      if (!w) toast = 'Trình duyệt chặn cửa sổ mới: mở thủ công ' + hsHref;
      setTimeout(() => { syncOut(); }, 500);
      render(); return;
    }
    if (a === 'open-ph') {
      const base = location.href.split('#')[0].split('?')[0];
      const stuId = (activeStudent() && activeStudent().id) || 'stu_phuc';
      const phHref = `${base}?role=ph&stu=${encodeURIComponent(stuId)}&v=${ASSET_VER}&preview=gv`;
      const w = window.open(phHref, 'm3ph_v5p', 'width=1240,height=840');
      if (!w) toast = 'Trình duyệt chặn cửa sổ mới: mở thủ công ' + phHref;
      render(); return;
    }
    if (a === 'gv-view') { GV.view = v || 'overview'; GV.stuMenuOpen = false; GV.editStuId = null; GV.delStuConfirm = null; render(); return; }
    if (a === 'gv-hw-stu-jump') { GV.view = 'all_hw'; GV.hwStuFilter = v || 'all'; GV.stuMenuOpen = false; render(); return; }
    if (a === 'gv-sw-toggle') {
      GV.stuMenuOpen = !GV.stuMenuOpen;
      render();
      if (GV.stuMenuOpen) { const swi = $('#gvSwSearch'); if (swi) swi.focus(); }
      return;
    }
    if (a === 'gv-sw-add') {
      GV.stuMenuOpen = false; GV.view = 'students'; GV.addStuForm = true; render();
      const inp = $('#gvNewStuName'); if (inp) inp.focus();
      return;
    }
    if (a === 'gv-roster-filter') { GV.rosterFilter = v || 'all'; render(); return; }
    if (a === 'gv-stu-select') { switchStudent(v, true); render(); return; }
    if (a === 'gv-stu-go') {
      switchStudent(v, true);
      const wasLive = !!S.sessionLive;
      if (!wasLive) S.detourFrom = null;
      if (!wasLive && b.dataset.sch) {
        const sch0 = studentScheduleOf(activeStudent());
        const sl0 = sch0.find((x) => x.id === b.dataset.sch);
        if (sl0 && Array.isArray(sl0.plan) && sl0.plan.length) {
          S.plan = sl0.plan.map(normPlanItem);
        }
      }
      QB.open = false; SIDE.open = false; PLAN_OPEN = false; S.panel = null; TOOLS_OPEN = false;
      if (S.plan.length) { PA4.tab = 'plan'; S.pa4Mini = false; }
      startOfficialSession(true, b.dataset.sch || '');
      if (wasLive && S.sec && S.code) {
        if (S.pane === 'practise' && !cur) goTo(S.sec, S.code, 'practise');
        else { save(); render(); syncOut(true); }
        return;
      }
      S.pane = 'practise';
      const it0 = S.plan.find((p) => !planDone(p)) || S.plan[0];
      goTo(it0 ? it0.sec : S.sec, it0 ? it0.code : S.code, 'practise');
      return;
    }
    if (a === 'gv-addstu-toggle') {
      GV.addStuForm = !GV.addStuForm; GV.stuMenuOpen = false; render();
      if (GV.addStuForm) { const inp = $('#gvNewStuName'); if (inp) inp.focus(); }
      return;
    }
    if (a === 'gv-addstu-save') {
      const nm = (($('#gvNewStuName') && $('#gvNewStuName').value) || '').trim();
      if (!nm) return;
      const gr = (($('#gvNewStuGrade') && $('#gvNewStuGrade').value) || '').trim() || 'Lớp 9 · IGCSE 0580';
      const tg = (($('#gvNewStuTarget') && $('#gvNewStuTarget').value) || '').trim() || 'Mục tiêu A/A*';
      const colors = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#0891b2', '#be185d'];
      const r = loadRoster();
      const id = 'stu_' + Date.now();
      r.list.push({
        id, name: nm, grade: gr, target: tg, color: colors[r.list.length % colors.length],
        sec: '14.2', code: '14.2:NL', total: 90, teacherNote: '', migr: { ch14_16: 1, ch21_24: 1, ch17_20: 1, ch01_04: 1, ch05_09: 1, ch10_13: 1 }, chProgress: { doneSecs: [], reviewSecs: [] },
        entranceTest: null,
        plan: [{ code: '14.2:NL', sec: '14.2', min: 15 }],
        prevHw: [],
        flags: {}, hw: [], log: [], level: {}, manualDone: {},
        sessionLive: false, sessionPaused: false, sessionStartedAt: 0, sessionEndedAt: 0, sess: 0, activeScheduleId: '', learn: {}, sessions: [],
        schedule: [],
      });
      GV.addStuForm = false;
      saveRoster(r);
      switchStudent(id, true);
      render(); return;
    }
    if (a === 'gv-cal-wk') { GV.calWeekOff = +v === 0 ? 0 : (GV.calWeekOff || 0) + (+v); GV.calSel = null; render(); return; }
    if (a === 'gv-cal-stu') { GV.calStu = v || 'all'; GV.calSel = null; render(); return; }
    if (a === 'gv-cal-pick') { GV.calSel = v || null; render(); return; }
    if (a === 'gv-cal-form-toggle') { GV.calForm = !GV.calForm; render(); return; }
    if (a === 'gv-cal-add') {
      const r = loadRoster();
      const sid = ($('#gvCalStu') && $('#gvCalStu').value) || r.list[0].id;
      const stu = r.list.find((x) => x.id === sid) || r.list[0];
      const dt = ($('#gvCalDate') && $('#gvCalDate').value) || isoLocal(new Date());
      const tm = (($('#gvCalTime') && $('#gvCalTime').value) || '').trim() || '19:00–20:30';
      const sec = ($('#gvCalSec') && $('#gvCalSec').value) || '14.3';
      const note = (($('#gvCalNote') && $('#gvCalNote').value) || '').trim() || ((secMeta(sec) || {}).title || '');
      const list = studentScheduleOf(stu);
      const id = 'sch_' + Date.now();
      list.push({ id, dateISO: dt, time: tm, dur: '90 phút', secs: [sec], note, done: false, kind: 'class' });
      saveStudentScheduleOf(stu, list);
      GV.calForm = false; GV.calSel = `${stu.id}|${id}`;
      render(); return;
    }
    if (a === 'gv-cal-done') {
      const [sid, eid] = String(v || '').split('|');
      const stu = loadRoster().list.find((x) => x.id === sid);
      if (stu) {
        const list = studentScheduleOf(stu), item = list.find((x) => x.id === eid);
        if (item) { item.done = !item.done; saveStudentScheduleOf(stu, list); }
      }
      render(); return;
    }
    if (a === 'gv-cal-edit') { GV.calEditKey = GV.calEditKey === v ? null : (v || null); render(); return; }
    if (a === 'gv-cal-edit-cancel') { GV.calEditKey = null; render(); return; }
    if (a === 'gv-cal-edit-save') {
      const [sid, eid] = String(v || '').split('|');
      const stu = loadRoster().list.find((x) => x.id === sid);
      if (stu) {
        const list = studentScheduleOf(stu), item = list.find((x) => x.id === eid);
        if (item) {
          item.dateISO = ($('#gvCalEditDate') && $('#gvCalEditDate').value) || item.dateISO;
          item.time = (($('#gvCalEditTime') && $('#gvCalEditTime').value) || '').trim() || item.time;
          const sc = ($('#gvCalEditSec') && $('#gvCalEditSec').value) || '';
          if (sc) item.secs = [sc];
          item.note = (($('#gvCalEditNote') && $('#gvCalEditNote').value) || '').trim();
          saveStudentScheduleOf(stu, list);
        }
      }
      GV.calEditKey = null; render(); return;
    }
    if (a === 'gv-cal-prep' || a === 'gv-cal-prep-auto') {
      const [sid, eid] = String(v || '').split('|');
      if (sid) {
        switchStudent(sid, true);
        GV.tab = 'today';
        GV.prepSlotId = eid || null;
        const stu = activeStudent(), sch = studentScheduleOf(stu);
        const slot = sch.find((x) => x.id === eid);
        if (slot && Array.isArray(slot.plan) && slot.plan.length) {
          S.plan = slot.plan.map(normPlanItem);
        }
        if (a === 'gv-cal-prep-auto') {
          autoFillPlan(true);
          syncPlanToTargetSlot();
        }
        save();
      }
      render(); return;
    }
    if (a === 'gv-cal-del') {
      const [sid, eid] = String(v || '').split('|');
      const stu = loadRoster().list.find((x) => x.id === sid);
      if (stu) {
        saveStudentScheduleOf(stu, studentScheduleOf(stu).filter((x) => x.id !== eid));
        GV.calSel = null;
      }
      render(); return;
    }
    if (a === 'gv-hw-stu-filter') { GV.hwStuFilter = v || 'all'; render(); return; }
    if (a === 'gv-hw-add-stu') {
      const sid = b.dataset.stu, sec = b.dataset.s;
      switchStudent(sid, false);
      addPlan(v, sec); syncPlanToTargetSlot();
      save(); render(); return;
    }
    if (a === 'gv-copy-parent') {
      const box = $('#gvParentRep');
      if (box) { try { navigator.clipboard.writeText(box.textContent || ''); b.textContent = 'Đã sao chép ✓'; } catch (e) { b.textContent = 'Không sao chép được'; } }
      return;
    }
    if (a === 'gv-copy-ph-link') {
      const base = location.href.split('#')[0].split('?')[0];
      const stuId = (activeStudent() && activeStudent().id) || 'stu_phuc';
      const phHref = `${base}?role=ph&stu=${encodeURIComponent(stuId)}&v=${ASSET_VER}`;
      try { navigator.clipboard.writeText(phHref); b.textContent = 'Đã chép link ✓'; } catch (e) { b.textContent = 'Không chép được'; }
      return;
    }
    if (a === 'gv-go-prevhw') { GV.tab = 'today'; GV.srcTab = 'hw'; GV.srcDetailCode = null; render(); return; }
    if (a === 'gv-plan-hw-quick') {
      let srcList = S.plan.slice(0, 4);
      if (!srcList.length) {
        const stu = activeStudent(), sch = studentScheduleOf(stu), snap = gvSnap(), sum = buildSkillSummary(snap, sch);
        srcList = buildPriorityList(snap, sum, stu, sch).slice(0, 4).map((x) => ({ sec: x.sec || (TYPE[x.code] || {}).sec || S.sec, code: x.code }));
      }
      if (!srcList.length) return;
      Promise.all(srcList.map((it0) => addHwForSkill(it0.sec, it0.code, 'Medium', 1))).then(() => {
        toast = '✓ Đã chọn nhanh BTVN dự kiến theo kế hoạch buổi.';
        save(); render();
      });
      return;
    }
    if (a === 'gv-tab') { GV.tab = v || 'today'; render(); return; }
    if (a === 'gv-go-weak') { GV.tab = 'today'; GV.srcTab = 'weak'; GV.srcDetailCode = null; render(); return; }
    if (a === 'gv-ch-select') { GV.chSel = v || '14'; GV.skSel = null; render(); return; }
    if (a === 'gv-ch-filter') { GV.chFilter = v || 'all'; render(); return; }
    if (a === 'gv-chmap-toggle') { GV.chMapOpen = !GV.chMapOpen; render(); return; }
    if (a === 'gv-sk-mode') { GV.skMode = v === 'cards' ? 'cards' : 'compact'; render(); return; }
    if (a === 'gv-sec-more') { GV.secMore = GV.secMore || {}; GV.secMore[v] = !GV.secMore[v]; render(); return; }
    if (a === 'gv-syl-sec-toggle') {
      const stu = activeStudent(), cp = getStuChProgress(stu);
      const inDone = cp.doneSecs.includes(v), inRev = cp.reviewSecs.includes(v);
      cp.doneSecs = cp.doneSecs.filter((x) => x !== v);
      cp.reviewSecs = cp.reviewSecs.filter((x) => x !== v);
      if (!inDone && !inRev) cp.doneSecs.push(v);
      else if (inDone) cp.reviewSecs.push(v);
      saveRoster(); render(); return;
    }
    if (a === 'gv-syl-book') {
      GV.schPrefillNote = `Mục ${v} · ${b.dataset.t || ''}`.trim();
      GV.tab = 'schedule'; GV.schForm = true; render(); return;
    }
    if (a === 'gv-pvh-edit-toggle') { GV.editPrevHw = !GV.editPrevHw; render(); return; }
    if (a === 'gv-pvh-tab') { GV.prevHwTab = v || 'latest'; GV.editPrevHw = false; render(); return; }
    if (a === 'gv-src-tab') { GV.srcTab = v || 'suggest'; GV.srcDetailCode = null; GV.srcExpandAll = false; render(); return; }
    if (a === 'gv-src-detail') { GV.srcDetailCode = GV.srcDetailCode === v ? null : (v || null); render(); return; }
    if (a === 'gv-src-expall') { GV.srcExpandAll = !GV.srcExpandAll; render(); return; }
    if (a === 'gv-apply-suggest') { autoFillPlan(true); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'gv-brief-toggle') { GV.briefOpen = GV.briefOpen === false; render(); return; }
    if (a === 'gv-brief-pick') { GV.briefIdx = +v || 0; GV.briefOpen = true; GV.srcDetailCode = null; render(); return; }
    if (a === 'gv-plan-detail') { GV.planDetailCode = GV.planDetailCode === v ? null : (v || null); if (GV.planDetailCode) GV.planPickCode = null; render(); return; }
    if (a === 'gv-qpick-open') { GV.planPickCode = GV.planPickCode === v ? null : (v || null); if (GV.planPickCode) { GV.planDetailCode = null; GV.planPickLv = 'all'; GV.planPickSrc = 'all'; } render(); return; }
    if (a === 'gv-qpick-lv') { GV.planPickLv = v || 'all'; render(); return; }
    if (a === 'gv-qpick-src') { GV.planPickSrc = v || 'all'; render(); return; }
    if (a === 'gv-qpick-toggle') {
      const it = S.plan.find((p) => p.code === b.dataset.c);
      if (it && v) {
        it.qids = Array.isArray(it.qids) ? it.qids.slice() : [];
        const k = it.qids.indexOf(v);
        if (k >= 0) it.qids.splice(k, 1);
        else it.qids.push(v);
        syncPlanToTargetSlot(); save(); syncOut(); render();
      }
      return;
    }
    if (a === 'gv-qpick-quick3') {
      const it = S.plan.find((p) => p.code === v);
      if (it) {
        const sec = it.sec || (TYPE[it.code] || {}).sec || S.sec;
        const P0 = window.M3P && window.M3P[sec];
        const T0 = P0 && (P0.types || []).find((t) => t.code === it.code);
        if (T0) {
          const allT = allQs(T0), picked = [];
          ['Easy', 'Medium', 'Hard'].forEach((lv) => { const q0 = allT.find((x) => lvOf(x) === lv && !picked.includes(x.id)); if (q0) picked.push(q0.id); });
          allT.forEach((x) => { if (picked.length < 3 && !picked.includes(x.id)) picked.push(x.id); });
          it.qids = picked;
          syncPlanToTargetSlot(); save(); syncOut(); render();
        }
      }
      return;
    }
    if (a === 'gv-qpick-clear') {
      const it = S.plan.find((p) => p.code === v);
      if (it) { it.qids = []; syncPlanToTargetSlot(); save(); syncOut(); render(); }
      return;
    }
    if (a === 'gv-pick-filter') { GV.pickFilter = v || 'all'; render(); return; }
    if (a === 'gv-picker-toggle') { GV.pickerOpen = !GV.pickerOpen; render(); return; }
    if (a === 'gv-pick-ch') { const s0 = SECS.find((s) => s.types && s.types.length && String(s.chNum) === String(v)); if (s0) GV.pickSec = s0.sec; SKQ = ''; render(); return; }
    if (a === 'gv-pick-sec') { GV.pickSec = v || '14.2'; SKQ = ''; render(); return; }
    if (a === 'gv-plan-rm-code') { S.plan = S.plan.filter((p) => p.code !== v); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'gv-plan-clear') { S.plan = []; syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'gv-add-priority') {
      const stu = activeStudent(), sch = studentScheduleOf(stu), snap = gvSnap(), sum = buildSkillSummary(snap, sch);
      const addList = buildPriorityList(snap, sum, stu, sch)
        .filter((x) => !S.plan.some((p) => p.code === x.code))
        .map((x) => ({ code: x.code, sec: x.sec || (TYPE[x.code] || {}).sec || S.sec, min: 10 }));
      if (addList.length) S.plan.unshift(...addList);
      syncPlanToTargetSlot(); save(); render(); return;
    }
    if (a === 'gv-et-toggle') { GV.etOpen = !GV.etOpen; render(); return; }
    if (a === 'gv-et-edit-toggle') { GV.etEditOpen = !GV.etEditOpen; render(); return; }
    if (a === 'gv-et-save') {
      const stu = activeStudent();
      const sc = Number(($('#gvEtScore') && $('#gvEtScore').value) || '');
      const tot = Number(($('#gvEtTotal') && $('#gvEtTotal').value) || 30);
      if (!Number.isFinite(sc) || !Number.isFinite(tot) || tot <= 0 || sc < 0 || sc > tot) {
        toast = 'Điểm Entrance Test không hợp lệ.'; render(); return;
      }
      const pct = Math.round((sc * 100) / tot);
      const band = pct >= 85 ? 'Nền tảng rất vững (Mục tiêu A*)' : pct >= 70 ? 'Khá tốt (Mục tiêu A/A*)' : pct >= 50 ? 'Trung bình khá (Cần củng cố nền)' : 'Cần lấy lại gốc';
      const old = entranceTestFor(stu);
      const dateStr = (($('#gvEtDate') && $('#gvEtDate').value) || '').trim() || fmtISO(isoLocal(new Date()));
      const sumStr = (($('#gvEtSummary') && $('#gvEtSummary').value) || '').trim() || `Đạt ${sc}/${tot} (${pct}%) — ${band}.`;
      stu.entranceTest = {
        title: (old && old.title && old.score != null) ? old.title : `Đánh giá đầu vào · ${stu.grade || 'IGCSE 0580'}`,
        date: dateStr, dur: (old && old.dur) || '45 phút',
        score: sc, total: tot, pct, band, summary: sumStr,
        topics: (old && Array.isArray(old.topics)) ? old.topics : [],
      };
      GV.etEditOpen = false;
      saveRoster(); render(); return;
    }
    if (a === 'gv-sk-filter') { GV.skFilter = v || 'all'; render(); return; }
    if (a === 'gv-sk-open') { GV.skSel = GV.skSel === v ? null : (v || null); render(); return; }
    if (a === 'gv-flag-toggle') { toggleFlag(v, b.dataset.s || (TYPE[v] || {}).sec || S.sec, S.level[v] || 'Medium'); save(); render(); return; }
    if (a === 'gv-teach-now') {
      S.detourFrom = null; QB.open = false; SIDE.open = false; PLAN_OPEN = false; S.panel = null; TOOLS_OPEN = false;
      if (S.plan.length) { PA4.tab = 'plan'; S.pa4Mini = false; }
      S.stage = 'run';
      toast = S.sessionLive ? '' : '👁 Đang xem thử bài (buổi chính thức chưa bắt đầu)';
      goTo(b.dataset.s || (TYPE[v] || {}).sec || S.sec, v, 'practise');
      return;
    }
    if (a === 'gv-sch-filter') { GV.schFilter = v || 'all'; render(); return; }
    if (a === 'gv-sch-open') { GV.schOpen = GV.schOpen === v ? null : v; render(); return; }
    if (a === 'gv-sch-form-toggle') { GV.schForm = !GV.schForm; if (!GV.schForm) GV.schPrefillNote = ''; render(); return; }
    if (a === 'gv-sch-add') {
      const stu = activeStudent();
      const dt = ($('#gvSchDate') && $('#gvSchDate').value) || isoLocal(dayOff(2));
      const tm = (($('#gvSchTime') && $('#gvSchTime').value) || '').trim() || '19:00–20:30';
      const sec = ($('#gvSchSec') && $('#gvSchSec').value) || '14.3';
      const note = (($('#gvSchNote') && $('#gvSchNote').value) || '').trim() || ((secMeta(sec) || {}).title || '');
      const list = studentScheduleOf(stu);
      list.push({ id: 'sch_' + Date.now(), dateISO: dt, time: tm, dur: '90 phút', secs: [sec], note, done: false, kind: 'class' });
      saveStudentScheduleOf(stu, list); GV.schForm = false; GV.schPrefillNote = ''; render(); return;
    }
    if (a === 'gv-sch-done') {
      const stu = activeStudent(), list = studentScheduleOf(stu), item = list.find((x) => x.id === v);
      if (item) { item.done = !item.done; saveStudentScheduleOf(stu, list); render(); }
      return;
    }
    if (a === 'gv-sch-edit') { GV.schEditId = GV.schEditId === v ? null : (v || null); render(); return; }
    if (a === 'gv-sch-edit-cancel') { GV.schEditId = null; render(); return; }
    if (a === 'gv-sch-edit-save') {
      const stu = activeStudent(), list = studentScheduleOf(stu), item = list.find((x) => x.id === v);
      if (item) {
        item.dateISO = ($('#gvSchEditDate') && $('#gvSchEditDate').value) || item.dateISO;
        item.time = (($('#gvSchEditTime') && $('#gvSchEditTime').value) || '').trim() || item.time;
        const sc = ($('#gvSchEditSec') && $('#gvSchEditSec').value) || '';
        if (sc) item.secs = [sc];
        item.note = (($('#gvSchEditNote') && $('#gvSchEditNote').value) || '').trim();
        saveStudentScheduleOf(stu, list);
      }
      GV.schEditId = null; render(); return;
    }
    if (a === 'gv-sch-del') {
      const stu = activeStudent();
      saveStudentScheduleOf(stu, studentScheduleOf(stu).filter((x) => x.id !== v)); render(); return;
    }
    if (a === 'pp-autofill') { autoFillPlan(); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'pp-go') {
      const wasLive = !!S.sessionLive;
      if (!wasLive) S.detourFrom = null;
      const targetSchId = b.dataset.sch || GV.prepSlotId || '';
      if (!wasLive && targetSchId) {
        const sch0 = studentScheduleOf(activeStudent());
        const sl0 = sch0.find((x) => x.id === targetSchId);
        if (sl0 && Array.isArray(sl0.plan) && sl0.plan.length) {
          S.plan = sl0.plan.map(normPlanItem);
        }
      }
      QB.open = false; SIDE.open = false; PLAN_OPEN = false; S.panel = null; TOOLS_OPEN = false;
      if (S.plan.length) { PA4.tab = 'plan'; S.pa4Mini = false; }
      startOfficialSession(true, targetSchId);
      if (wasLive && S.sec && S.code) {
        if (S.pane === 'practise' && !cur) goTo(S.sec, S.code, 'practise');
        else { save(); render(); syncOut(true); }
        return;
      }
      S.pane = 'practise';
      const it0 = S.plan.find((p) => !planDone(p)) || S.plan[0];
      goTo(it0 ? it0.sec : S.sec, it0 ? it0.code : S.code, 'practise');
      return;
    }
    if (a === 'pp-add') { addPlan(v, b.dataset.s); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'to-plan') {
      if (!S.sessionLive) finish();
      S.stage = 'plan'; GV.view = 'student'; S.panel = null; showSum = false; SUM.retry = null; lastRetryInp = null; TOOLS_OPEN = false; QB.open = false; SIDE.open = false; PLAN_OPEN = false;
      save(); render(); syncOut(); return;
    }
    if (a === 'run-go' || a === 'rgrp-go') { const it1 = S.plan[+v]; if (it1) { if (S.layoutMode === 1 && !QB.open) PLAN_OPEN = false; syncPa4RailTo(it1.sec, it1.code, true); goTo(it1.sec, it1.code, 'practise'); } return; }
    if (a === 'detour-back') { const d = S.detourFrom; S.detourFrom = null; if (d) goTo(d.sec, d.code, 'practise'); return; }
    if (a === 'plan-ext') { const itE = S.plan.find((p) => p.code === S.code); if (itE) { itE.min = Math.min(90, itE.min + 5); syncPlanToTargetSlot(); save(); render(); } return; }
    if (a === 'plan-mark-done') { S.manualDone = S.manualDone || {}; S.manualDone[S.code] = !S.manualDone[S.code]; save(); render(); return; }
    if (a === 'plan-prev') {
      const i1 = S.plan.findIndex((p) => p.code === S.code), it0 = i1 > 0 ? S.plan[i1 - 1] : null;
      if (it0) {
        const sumM = buildSkillSummary(gvSnap(), studentScheduleOf(activeStudent())).map;
        const isL = S.log.some((e) => e.code === it0.code) || !!(sumM[it0.code] && sumM[it0.code].learned);
        goTo(it0.sec, it0.code, isL ? 'practise' : 'learn');
      }
      return;
    }
    if (a === 'plan-next') {
      const i1 = S.plan.findIndex((p) => p.code === S.code), it2 = i1 >= 0 ? S.plan[i1 + 1] : S.plan[0];
      if (it2) {
        const sumM = buildSkillSummary(gvSnap(), studentScheduleOf(activeStudent())).map;
        const isL = S.log.some((e) => e.code === it2.code) || !!(sumM[it2.code] && sumM[it2.code].learned);
        goTo(it2.sec, it2.code, isL ? 'practise' : 'learn');
      }
      return;
    }
    if (a === 'plan-rows-toggle') { S.planRows = !S.planRows; save(); render(); return; }
    if (a === 'run-add') { addPlan(S.code, S.sec); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'sk-toggle') { const o0 = S.skOpen[v] !== undefined ? S.skOpen[v] : v === S.sec; S.skOpen[v] = !o0; save(); render(); return; }
    if (a === 'pp-addweak') { const P0 = S.prevHw[0]; if (P0) { const w = P0.items.filter(weakItem).filter((x) => !S.plan.some((it) => it.code === x.code)).map((x) => ({ code: x.code, sec: x.sec, min: 8 })); S.plan.unshift(...w); } syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'pp-addflagged') {
      const addF = pendingFlags().filter((f) => !S.plan.some((it) => it.code === f.code)).map((f) => ({ code: f.code, sec: f.sec || (TYPE[f.code] || {}).sec || S.sec, min: 10 }));
      S.plan.unshift(...addF); syncPlanToTargetSlot(); save(); render(); return;
    }
    if (a === 'flag-toggle') { if (T) { toggleFlag(T.code, S.sec, curLevel(T)); save(); render(); } return; }
    if (a === 'flag-check') { const f = S.flags && S.flags[v]; if (f) { f.checked = true; f.checkedAt = Date.now(); save(); render(); } return; }
    if (a === 'flag-reopen') { const f = S.flags && S.flags[v]; if (f) { f.checked = false; f.at = Date.now(); save(); render(); } return; }
    if (a === 'flag-del') { if (S.flags && S.flags[v]) { delete S.flags[v]; save(); render(); } return; }
    if (a === 'pal') { PAL.open = true; PAL.q = ''; PAL.i = 0; TOOLS_OPEN = false; render(); return; }
    if (a === 'pal-go') { PAL.open = false; PAL.q = ''; if (S.stage === 'plan') { addPlan(v, b.dataset.s); syncPlanToTargetSlot(); save(); render(); return; } goDetour(b.dataset.s, v, S.pane); return; }
    if (a === 'help') { HELP = true; TOOLS_OPEN = false; render(); return; }
    if (a === 'help-x') { HELP = false; render(); return; }
    if (a === 'present') { S.present = !S.present; TOOLS_OPEN = false; save(); render(); return; }
    if (a === 'ui-scale') { S.uiScale = [100, 115, 130].includes(+v) ? +v : 100; save(); render(); return; }
    if (a === 'type-prev') { stepType(-1); save(); render(); return; }
    if (a === 'type-next') { stepType(1); save(); render(); return; }
    if (a === 'fav') { S.fav = S.fav.includes(S.code) ? S.fav.filter((c) => c !== S.code) : S.fav.concat(S.code); save(); render(); return; }
    if (a === 'panel') {
      S.panel = S.panel === v ? null : v; toast = ''; TOOLS_OPEN = false;
      if (S.panel === 'hw') ensureHwPacks();
      render(); return;
    }
    if (a === 'panel-x') { S.panel = null; render(); return; }
    if (a === 'pl-x') { S.plan.splice(+v, 1); syncPlanToTargetSlot(); save(); render(); return; }
    if (a === 'hw-toggle') { const q = cur && cur.q; if (q) { if (S.hw.some((h) => h.id === q.id)) S.hw = S.hw.filter((h) => h.id !== q.id); else S.hw.push(mkHwEntry(q.id, S.sec, S.code, lvOf(q))); } save(); render(); return; }
    if (a === 'hw-x') { S.hw = S.hw.filter((h) => h.id !== v); save(); render(); return; }
    if (a === 'hw-clear') { S.hw = []; save(); render(); return; }
    if (a === 'hw-weak') { weakHw(); return; }
    if (a === 'hw-copy') { try { navigator.clipboard.writeText(hwText()); b.textContent = 'Đã sao chép ✓'; } catch (x) { const ta = $('.hwta'); if (ta) ta.select(); b.textContent = 'Chọn rồi Ctrl+C'; } return; }
    if (a === 'hw-print') { printHW(); return; }
    if (a === 'rep-copy') { try { navigator.clipboard.writeText(reportText()); b.textContent = 'Đã sao chép ✓'; } catch (x) { const ta = $('#reptxt'); if (ta) ta.select(); b.textContent = 'Chọn rồi Ctrl+C'; } return; }
    if (a === 'cal') {
      CAL_OPEN = false;
      const q = cur && cur.q;
      if (q) {
        const d = +v;
        S.cal[q.id] = S.cal[q.id] === d ? 0 : d;
        S.calMeta = S.calMeta || {};
        S.fmSel = S.fmSel || {};
        S.fmVar = S.fmVar || {};
        S.patFilter = S.patFilter || {};
        if (!S.cal[q.id]) { delete S.cal[q.id]; delete S.calMeta[q.id]; }
        else S.calMeta[q.id] = { code: S.code, sec: S.sec, lv: q.lv };
        const T0 = curT(); if (T0) T0._all = null;
        S.level[S.code] = lvOf(q);
      }
      save(); render(); return;
    }
    if (a === 'cal-apply') {
      S.cal[v] = +b.dataset.d;
      S.calMeta = S.calMeta || {};
      if (!S.calMeta[v] && b.dataset.c) S.calMeta[v] = { code: b.dataset.c, sec: (TYPE[b.dataset.c] || {}).sec || S.sec, lv: b.dataset.l || 'Medium' };
      const T0 = curT(); if (T0) T0._all = null;
      save(); render(); return;
    }
    if (a === 'cal-undo') {
      delete S.cal[v];
      if (S.calMeta) delete S.calMeta[v];
      const T0 = curT(); if (T0) T0._all = null;
      save(); render(); return;
    }
    if (a === 'fast') { S.fast = !S.fast; save(); render(); return; }
    if (a === 'rv-go') { S.panel = null; S.level[v] = b.dataset.l; S.pane = 'practise'; goDetour(b.dataset.s, v, 'practise'); return; }
    if (a === 'sync') {
      S.sync = !S.sync; TOOLS_OPEN = false;
      if (S.sync) {
        const base = location.href.split('#')[0].split('?')[0];
        const stuId = (activeStudent() && activeStudent().id) || 'stu_phuc';
        const hsHref = `${base}?role=hs&stu=${encodeURIComponent(stuId)}&v=${ASSET_VER}`;
        const w = window.open(hsHref, 'm3hs_v5p_' + stuId, 'width=980,height=720');
        if (!w) toast = 'Trình duyệt chặn cửa sổ mới: mở thủ công ' + hsHref;
        setTimeout(syncOut, 600);
      } else bcast({ t: 'idle', sessionId: '' });
      save(); render(); return;
    }
    if (a === 'follow-sync-toggle') { S.followSync = S.followSync === false; save(); syncOut(); render(); return; }
    if (a === 'sync-pull') { S.sync = true; save(); syncOut(true); toast = 'Đã kéo màn hình học sinh về bài đang dạy.'; render(); return; }
    if (a === 'pad') {
      if (!S.pad) { S.pane = 'practise'; if (!cur) startQ(); S.pad = true; }
      else S.pad = false;
      save(); render(); syncOut();
      if (S.sync && S.sessionLive) bcast({ t: 'pad-open', open: S.pad, sessionId: currentSessionId(), qid: cur ? cur.q.id : '', q: S.pad && cur ? lightQ(cur.q) : null, layer: S.padLayer || 'q', padAns: S.pad && S.padLayer === 'ans' ? padAnsPayload(cur && cur.q) : null, strokes: cur ? (padStrokes[cur.q.id] || []) : [] });
      return;
    }
    if (a === 'pad-bg') { S.padBg = v || 'grid'; save(); render(); return; }
    if (a === 'pad-layer') { S.padLayer = v || 'q'; save(); render(); if (S.sync && S.sessionLive) bcast({ t: 'pad-layer', sessionId: currentSessionId(), layer: S.padLayer, padAns: S.padLayer === 'ans' ? padAnsPayload(cur && cur.q) : null }); return; }
    if (a === 'pad-layout') { S.sbLayout = S.sbLayout === 'stack' ? 'side' : 'stack'; save(); render(); return; }
    if (a === 'sb-open-hs') {
      S.sync = true; save();
      const base = location.href.split('#')[0].split('?')[0];
      const stuId = (activeStudent() && activeStudent().id) || 'stu_phuc';
      const hsHref = `${base}?role=hs&stu=${encodeURIComponent(stuId)}&v=${ASSET_VER}`;
      const w = window.open(hsHref, 'm3hs_v5p_' + stuId, 'width=1280,height=800');
      if (!w) toast = 'Trình duyệt chặn cửa sổ mới: mở thủ công ' + hsHref;
      setTimeout(() => { syncOut(); }, 500);
      render(); return;
    }
    if (a === 'pad-undo') { if (window.__padUndo) window.__padUndo(); return; }
    if (a === 'pad-clear') { if (window.__padClear) window.__padClear(); return; }
    if (a === 'ex-start') { examStart(); save(); render(); syncOut(true); return; }
    if (a === 'ex-next') { examSubmit(); render(); syncOut(); return; }
    if (a === 'ex-exit') { EX = null; cur = null; S.panel = null; if (S.pane === 'practise') startQ(); save(); render(); syncOut(); return; }
    if (EX && !['opt', 'ins', 'math-kb-toggle', 'self-ok', 'self-bad', 'sum', 'sum-x', 'copy'].includes(a)) return;
    if (a === 'tab') { finish(); S.code = v; touchRecent(v); SRC_OPEN = false; CAL_OPEN = false; MATH_KB_OPEN = false; if (S.pane === 'practise') startQ(); }
    else if (a === 'pane') { finish(); S.pane = v; SRC_OPEN = false; CAL_OPEN = false; MATH_KB_OPEN = false; if (v === 'practise') startQ(); }
    else if (a === 'go-practise') { S.pane = 'practise'; startQ(); }
    else if (a === 'we-next' || a === 'we-prev' || a === 'we-all') {
      const wb = WE_BANK[T.code], bq = wb ? allQs(T).find((x) => x.id === wb.qid) : null;
      const wi = Math.min(S.wi[T.code] || 0, T.tabs.length - 1), tb0 = T.tabs[wi];
      const fms0 = activeFmsOf(tb0, T.code, wi).fms;
      if (bq) {
        const bn = Math.max(1, (bq.steps || []).length);
        wb.k = a === 'we-next' ? Math.min(bn, (wb.k || 1) + 1) : a === 'we-prev' ? Math.max(1, (wb.k || 1) - 1) : bn;
      } else if (fms0.length) {
        const fi = Math.min((S.fmSel && S.fmSel[T.code + '|' + wi]) || 0, fms0.length - 1), skKey = T.code + '|' + wi + '|' + fi, fn = 3;
        const curK = WE_STEP[skKey] != null ? WE_STEP[skKey] : fn;
        WE_STEP[skKey] = a === 'we-next' ? Math.min(fn, curK + 1) : a === 'we-prev' ? Math.max(1, curK - 1) : fn;
      } else {
        const key = T.code + '|' + wi, n = tb0.we.st.length;
        S.we[key] = a === 'we-next' ? Math.min(n, (S.we[key] || 1) + 1) : a === 'we-prev' ? Math.max(1, (S.we[key] || 1) - 1) : n;
      }
    }
    else if (a === 'wchip') { delete WE_BANK[T.code]; S.wi[T.code] = +v; }
    else if (a === 'lpage') { S.lp[T.code] = +v; }
    else if (a === 'l-pnext') S.lp[T.code] = (S.lp[T.code] || 0) + 1;
    else if (a === 'fm-var') {
      const p = Math.min(S.lp[T.code] || 0, T.tabs.length - 1), k0 = T.code + '|' + p;
      S.fmVar = S.fmVar || {}; S.fmVar[k0] = +v;
      S.fmSel = S.fmSel || {}; S.fmSel[k0] = 0;
    }
    else if (a === 'fm-pick') {
      const p = Math.min(S.lp[T.code] || 0, T.tabs.length - 1);
      S.fmSel = S.fmSel || {}; S.fmSel[T.code + '|' + p] = +v;
    }
    else if (a === 'we-fm-var') {
      const wi = Math.min(S.wi[T.code] || 0, T.tabs.length - 1), k0 = T.code + '|' + wi;
      S.fmVar = S.fmVar || {}; S.fmVar[k0] = +v;
      S.fmSel = S.fmSel || {}; S.fmSel[k0] = 0;
      if (WE_BANK[T.code]) {
        const tb0 = T.tabs[wi], f0 = activeFmsOf(tb0, T.code, wi).fms[0];
        if (f0) pullWeBankQ(T, f0.pat || f0.key, f0.key);
      }
    }
    else if (a === 'we-fm-pick') {
      const wi = Math.min(S.wi[T.code] || 0, T.tabs.length - 1);
      S.fmSel = S.fmSel || {}; S.fmSel[T.code + '|' + wi] = +v;
      if (WE_BANK[T.code]) {
        const tb0 = T.tabs[wi], fms0 = activeFmsOf(tb0, T.code, wi).fms, f0 = fms0[+v];
        if (f0) pullWeBankQ(T, f0.pat || f0.key, f0.key);
      }
    }
    else if (a === 'fm-practice') {
      finish(); S.patFilter = S.patFilter || {}; S.patFilter[T.code] = v || 'all'; S.pane = 'practise';
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T), mIdx = v && v !== 'all' ? steps.findIndex((st) => st.id === v) : 0;
        S.c15Step = S.c15Step || {}; S.c15Step[T.code] = mIdx >= 0 ? mIdx : 0;
        const si = ch15IdxOf(T, steps), picked = steps[si] ? pickCh15StepQ(T, steps[si], { advance: false }) : null;
        if (picked) { loadCh15Q(T, si, picked); save(); render(); return; }
      }
      if (!pullSamePatternQ(T, v)) startQ();
    }
    else if (a === 'fm-we') { S.pane = 'we'; WE_SOL[T.code] = true; pullWeBankQ(T, v || 'all', b.dataset.fmKey || ''); }
    else if (a === 'we-bank-next') {
      const wi = Math.min(S.wi[T.code] || 0, T.tabs.length - 1), tb0 = T.tabs[wi];
      const fms0 = activeFmsOf(tb0, T.code, wi).fms;
      const f0 = fms0.length ? fms0[Math.min((S.fmSel && S.fmSel[T.code + '|' + wi]) || 0, fms0.length - 1)] : null;
      const pk = (WE_BANK[T.code] && WE_BANK[T.code].pat) || (f0 && (f0.pat || f0.key)) || (tb0 && !fms0.length && tb0.id) || 'all';
      WE_SOL[T.code] = true;
      pullWeBankQ(T, pk, (WE_BANK[T.code] && WE_BANK[T.code].fmKey) || (f0 && f0.key) || '');
    }
    else if (a === 'we-pick-q') {
      const pat = b.dataset.pat || (WE_BANK[T.code] && WE_BANK[T.code].pat) || 'all';
      const data = weRelatedQs(T, pat, WE_SRC), idx = data.all.findIndex((q) => q.id === v);
      WE_SEEN[v] = true;
      WE_BANK[T.code] = { qid: v, pat, fmKey: (WE_BANK[T.code] && WE_BANK[T.code].fmKey) || '', idx: idx >= 0 ? idx : 0, total: Math.max(1, data.all.length), k: 1 };
      WE_SOL[T.code] = true;
    }
    else if (a === 'we-bank-view') { WE_VIEW = v === 'list' ? 'list' : 'balls'; render(); return; }
    else if (a === 'open-side-bank') { if (T && isCh15BeadFlow(T)) { CH15_SIDE_OPEN = !CH15_SIDE_OPEN; if (CH15_SIDE_OPEN && (!S.sw || S.sw < 120)) S.sw = 300; } else { S.sw = (S.sw == null || S.sw < 120) ? 320 : 56; } save(); render(); return; }
    else if (a === 'we-bank-src') { WE_SRC = v || 'all'; render(); return; }
    else if (a === 'we-bank-more' || a === 'prac-bank-more') {
      const mk = T.code + '|' + v + '|' + (a === 'we-bank-more' ? 'we-pick-q' : 'prac-pick-q');
      WE_MORE[mk] = !WE_MORE[mk];
      render(); return;
    }
    else if (a === 'we-sol-toggle') { WE_SOL[T.code] = WE_SOL[T.code] === false; }
    else if (a === 'we-hw-toggle') {
      const i = S.hw.findIndex((x) => x.id === v);
      if (i >= 0) S.hw.splice(i, 1);
      else { const bq = allQs(T).find((q) => q.id === v); if (bq) S.hw.push(mkHwEntry(bq.id, S.sec, T.code, lvOf(bq))); }
    }
    else if (a === 'we-bank-reset') { delete WE_BANK[T.code]; }
    else if (a === 'prac-pick-q') {
      const picked = allQs(T).find((q) => q.id === v);
      if (picked) {
        finish();
        const lvP = lvOf(picked);
        S.level[T.code] = lvP;
        BANK_LV[T.code + '|prac'] = lvP;
        if (S.padLayer === 'ans') S.padLayer = 'q';
        cur = mkCur(picked, 1, '');
        if (isCh15BeadFlow(T)) {
          const steps = ch15StepsOf(T), mIdx = steps.findIndex((st) => (st.kind === 'pat' && qMatchesPat(T, picked, st.id)) || (st.kind === 'tab' && picked.tab === st.id) || (st.kind === 'lv' && lvOf(picked) === st.id));
          if (mIdx >= 0) { S.c15Step = S.c15Step || {}; S.c15Step[T.code] = mIdx; cur.c15Idx = mIdx; cur.c15Id = steps[mIdx].id; }
        }
        pushNewToHist();
      }
    }
    else if (a === 'l-next' || a === 'l-prev' || a === 'l-all') { const p = Math.min(S.lp[T.code] || 0, T.tabs.length - 1), key = T.code + '|' + p, n = T.tabs[p].ki.st.length; S.ls[key] = a === 'l-next' ? Math.min(n, (S.ls[key] || 1) + 1) : a === 'l-prev' ? Math.max(1, (S.ls[key] || 1) - 1) : n; }
    else if (a === 'learn-done') S.pane = 'we';
    else if (a === 'skip-learn') { const l = (S.learn[T.code] = S.learn[T.code] || { sec: 0, pt: {}, skipped: false }); l.skipped = true; finish(); S.pane = 'practise'; startQ(); }
    else if (a === 'level') { finish(); S.level[T.code] = v; BANK_LV[T.code + '|prac'] = v; startQ(); }
    else if (a === 'src-filter') { SRC_OPEN = false; finish(); S.srcFilter = v || 'all'; if (T) { const nl = curLevel(T); if (nl) S.level[T.code] = nl; } startQ(); }
    else if (a === 'pat-filter') {
      const nextP = v || 'all', curEp = effPatOf(T);
      S.patFilter = S.patFilter || {};
      finish();
      if (nextP !== 'all' && curEp === nextP && S.pane === 'practise') {
        if (!pullSamePatternQ(T, nextP)) startQ();
      } else {
        S.patFilter[T.code] = nextP;
        if (nextP !== 'all') { if (!pullSamePatternQ(T, nextP)) startQ(); }
        else startQ();
      }
    }
    else if (a === 'c15-step') {
      if (!T || !isCh15BeadFlow(T)) return;
      const steps = ch15StepsOf(T);
      if (!steps.length) return;
      const nextIdx = Math.max(0, Math.min(steps.length - 1, Number(v || 0)));
      const curIdx = ch15IdxOf(T, steps);
      const prevId = cur && cur.q ? cur.q.id : '';
      S.c15Step = S.c15Step || {};
      finish();
      if (curIdx === nextIdx && S.pane === 'practise') {
        const picked = pickCh15StepQ(T, steps[nextIdx], { advance: true, skipCur: true, skipId: prevId });
        if (picked) { loadCh15Q(T, nextIdx, picked); save(); render(); return; }
      }
      S.c15Step[T.code] = nextIdx;
      startQ();
    }
    else if (a === 'c15-cycle-lv') {
      if (T && isCh15BeadFlow(T) && cur && cur.q) {
        const steps = ch15StepsOf(T);
        const si = cur.c15Idx != null && cur.c15Idx < steps.length ? cur.c15Idx : ch15IdxOf(T, steps);
        const prevId = cur.q.id;
        const nxtLv = nextCh15Lv(T, steps[si], lvOf(cur.q));
        finish();
        if (steps[si]) {
          const picked = pickCh15StepQ(T, steps[si], { advance: true, skipCur: true, skipId: prevId, targetLv: nxtLv });
          if (picked) { loadCh15Q(T, si, picked); save(); render(); return; }
        }
        startQ(); save(); render(); return;
      }
    }
    else if (a === 'same-pat-next') {
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T);
        const si = cur && cur.c15Idx != null && cur.c15Idx < steps.length ? cur.c15Idx : ch15IdxOf(T, steps);
        const wasWrong = !!(cur && !cur.ok && (cur.attempts > 0 || cur.sol));
        const prevLv = cur && cur.q ? lvOf(cur.q) : 'Easy';
        const prevId = cur && cur.q ? cur.q.id : '';
        const prevSk = cur && cur.q ? ch15NormSkel(cur.q) : '';
        const solvedMap = {};
        if (!wasWrong) {
          (S.log || []).concat(PREP_LOG || []).forEach((e) => {
            if (e && e.code === T.code && e.ok && !e.sol && e.id) solvedMap[e.id] = true;
          });
        }
        finish();
        if (steps[si]) {
          const targetLv = wasWrong ? prevLv : nextCh15Lv(T, steps[si], prevLv);
          const picked = pickCh15StepQ(T, steps[si], {
            advance: true,
            skipCur: true,
            skipId: prevId,
            targetLv,
            avoidSkel: !wasWrong ? prevSk : '',
            resMap: !wasWrong ? solvedMap : null
          });
          if (picked) { loadCh15Q(T, si, picked); save(); render(); return; }
        }
        startQ(); save(); render(); return;
      }
      const pid = effPatOf(T) !== 'all' ? effPatOf(T) : patOfQ(T, cur && cur.q);
      finish();
      if (!pullSamePatternQ(T, pid)) startQ();
    }
    else if (a === 'sugg-go') { if (b.dataset.d === 'next') { goTo(b.dataset.s, v, 'learn'); return; } finish(); S.level[T.code] = v; startQ(); }
    else if (a === 'sugg-x') S.dis[T.code + curLevel(T)] = S.log.length;
    else if (a === 'check') check();
    else if (a === 'opt') { if (EX) { cur.pick = v; } else pickOpt(v); }
    else if (a === 'self-ok') {
      if (EX) { cur.pick = 'ok'; cur.ok = true; }
      else { cur.attempts++; cur.selfGraded = true; cur.ok = cur.done = true; cur.fb = { k: 'ok', t: '✓ Đã tự chấm: đúng.' }; markCh15CurBeadDone(); }
    }
    else if (a === 'self-bad') {
      if (EX) { cur.pick = 'bad'; cur.ok = false; }
      else { cur.attempts++; cur.selfGraded = true; cur.fb = { k: 'bad', t: 'Xem lời giải mẫu rồi thử lại hoặc bấm Next.' }; }
    }
    else if (a === 'math-kb-toggle') { MATH_KB_OPEN = !MATH_KB_OPEN; render(); return; }
    else if (a === 'ins') { const i = (lastInp && lastInp.dataset && lastInp.dataset.qi !== undefined) ? +lastInp.dataset.qi : 0, s0 = cur.vals[i] || ''; cur.vals[i] = s0 + v; lastInp = null; save(); render(); const inp = $('[data-qi="' + i + '"]'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } return; }
    else if (a === 'hint') {
      if (cur.hintsOpen === false && cur.hints > 0) cur.hintsOpen = true;
      else if (cur.hints < (cur.q.hint || []).length) { cur.hints++; cur.hintsOpen = true; }
    }
    else if (a === 'hint-hide') { cur.hintsOpen = false; }
    else if (a === 'pick') { const i = +b.dataset.h, j = +b.dataset.b, st = cur.q.hint[i], hs = (cur.hs[i] = cur.hs[i] || { vals: [], ok: false, shown: false }); hs.vals[j] = b.dataset.o; hs.ok = hs.shown || stepOk(st, hs.vals); }
    else if (a === 'hshow') { const i = +v, st = cur.q.hint[i]; cur.hs[i] = { vals: st.rows.map((r) => (r.v === undefined ? '' : r.v)), ok: true, shown: true }; }
    else if (a === 'sol' || a === 'sol-toggle') {
      if ((cur.ok || cur.badWork) && !cur.sol) cur.solPeek = !cur.solPeek;
      else if (!cur.sol) { cur.sol = true; cur.done = true; cur.solOpen = true; }
      else cur.solOpen = cur.solOpen === false;
    }
    else if (a === 'prev-q') { if (Q_HIST_POS > 0 && !EX) { syncCurToHist(); restoreFromHist(Q_HIST_POS - 1); } return; }
    else if (a === 'c15-harder') {
      if (T && isCh15BeadFlow(T) && v) {
        const picked = allQs(T).find((q) => q.id === v);
        if (picked) {
          const steps = ch15StepsOf(T);
          const si = cur && cur.c15Idx != null && cur.c15Idx < steps.length ? cur.c15Idx : ch15IdxOf(T, steps);
          const pi = steps.findIndex((st) => ch15StepQs(T, st, true).some((x) => x.id === picked.id));
          finish(false);
          loadCh15Q(T, pi >= 0 ? pi : si, picked);
          save(); render(); return;
        }
      }
    }
    else if (a === 'c15-next-skill' || a === 'c15-next-skill-learn') {
      if (T) delete C15_READY_BANNER[T.code];
      const secN = b.dataset.s || (TYPE[v] && TYPE[v].sec) || S.sec;
      goTo(secN, v, a === 'c15-next-skill-learn' ? 'learn' : 'practise');
      return;
    }
    else if (a === 'c15-dismiss-ready') {
      if (T) delete C15_READY_BANNER[T.code];
      render(); return;
    }
    else if (a === 'oral-ok') {
      if (!cur || EX) return;
      const steps = T && isCh15BeadFlow(T) ? ch15StepsOf(T) : [];
      const curIdx = steps.length ? ((cur.c15Idx != null && cur.c15Idx < steps.length) ? cur.c15Idx : ch15IdxOf(T, steps)) : 0;
      cur.attempts = Math.max(1, cur.attempts || 1);
      cur.selfGraded = true; cur.oral = true; cur.ok = true; cur.done = true; cur.sol = false;
      finish(false);
      if (steps.length) {
        S.c15Step = S.c15Step || {};
        const undone = steps.findIndex((st, idx) => idx > curIdx && C15_STAT[T.code + '|' + st.id] !== 'done');
        const anyUndone = undone >= 0 ? undone : steps.findIndex((st, idx) => idx !== curIdx && C15_STAT[T.code + '|' + st.id] !== 'done');
        S.c15Step[T.code] = anyUndone >= 0 ? anyUndone : (curIdx + 1) % steps.length;
        const mst = ch15MasteryState(T, steps);
        if (mst.readyNextSkill && (curIdx === steps.length - 1 || mst.doneBeads === steps.length)) {
          C15_READY_BANNER[T.code] = true;
          toast = '✓ Đã vững ' + mst.doneBeads + '/' + steps.length + ' dạng — sẵn sàng sang bài kế!';
        }
      }
      startQ(); save(); render(); syncOut(); return;
    }
    else if (a === 'mark-bad-work') {
      if (!cur || EX) return;
      cur.ok = false;
      cur.done = true;
      cur.badWork = true;
      cur.attempts = Math.max(1, cur.attempts || 1);
      cur.diag = 'Đáp số đúng nhưng sai cách làm';
      cur.solPeek = true;
      cur.fb = { k: 'bad', t: '⚠ Đáp số đúng nhưng sai cách làm.' };
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T), si = cur.c15Idx != null ? cur.c15Idx : ch15IdxOf(T, steps), step = steps[si];
        if (step) C15_STAT[T.code + '|' + step.id] = 'bad';
        delete C15_READY_BANNER[T.code];
      }
      if (cur._logged) {
        const upd = (arr) => { for (let i = arr.length - 1; i >= 0; i--) { if (arr[i] && arr[i].code === S.code && arr[i].id === cur.q.id) { arr[i].ok = false; arr[i].sol = false; arr[i].diag = 'Đáp số đúng nhưng sai cách làm'; break; } } };
        upd(S.log || []); upd(PREP_LOG || []);
      }
      syncCurToHist(); save(); render(); syncOut(); return;
    }
    else if (a === 'undo-bad-work') {
      if (!cur || EX) return;
      cur.ok = true;
      cur.done = true;
      cur.badWork = false;
      cur.diag = '';
      cur.fb = { k: 'ok', t: '✓ Chính xác!' };
      if (T && isCh15BeadFlow(T)) markCh15CurBeadDone();
      if (cur._logged) {
        const upd = (arr) => { for (let i = arr.length - 1; i >= 0; i--) { if (arr[i] && arr[i].code === S.code && arr[i].id === cur.q.id) { arr[i].ok = true; arr[i].sol = false; arr[i].diag = ''; break; } } };
        upd(S.log || []); upd(PREP_LOG || []);
      }
      syncCurToHist(); save(); render(); syncOut(); return;
    }
    else if (a === 'mark-ok-typo') {
      if (!cur || EX) return;
      cur.ok = true;
      cur.done = true;
      cur.okTypo = true;
      cur.badWork = false;
      cur.selfGraded = true;
      cur.attempts = Math.max(1, cur.attempts || 1);
      cur.diag = '';
      cur.fb = { k: 'ok', t: '✓ Đã công nhận Đúng (HS bấm nhầm đáp số).' };
      if (T && isCh15BeadFlow(T)) markCh15CurBeadDone();
      if (cur._logged) {
        const upd = (arr) => { for (let i = arr.length - 1; i >= 0; i--) { if (arr[i] && arr[i].code === S.code && arr[i].id === cur.q.id) { arr[i].ok = true; arr[i].sol = false; arr[i].diag = ''; arr[i].typoNote = 'GV công nhận đúng (HS bấm nhầm đáp số)'; break; } } };
        upd(S.log || []); upd(PREP_LOG || []);
      }
      syncCurToHist(); save(); render(); syncOut(); return;
    }
    else if (a === 'undo-ok-typo') {
      if (!cur || EX) return;
      cur.ok = false;
      cur.done = false;
      cur.okTypo = false;
      cur.fb = { k: 'bad', t: 'Chưa đúng. Thử lại nhé.' };
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T), si = cur.c15Idx != null ? cur.c15Idx : ch15IdxOf(T, steps), step = steps[si];
        if (step) delete C15_STAT[T.code + '|' + step.id];
      }
      if (cur._logged) {
        const upd = (arr) => { for (let i = arr.length - 1; i >= 0; i--) { if (arr[i] && arr[i].code === S.code && arr[i].id === cur.q.id) { arr[i].ok = false; arr[i].typoNote = ''; break; } } };
        upd(S.log || []); upd(PREP_LOG || []);
      }
      syncCurToHist(); save(); render(); syncOut(); return;
    }
    else if (a === 'c15-prev-step') {
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T);
        const curIdx = (cur && cur.c15Idx != null && cur.c15Idx < steps.length) ? cur.c15Idx : ch15IdxOf(T, steps);
        finish(false);
        if (steps.length) {
          S.c15Step = S.c15Step || {};
          S.c15Step[T.code] = (curIdx - 1 + steps.length) % steps.length;
        }
        startQ(); save(); render(); return;
      }
    }
    else if (a === 'next' || a === 'skip') {
      if (Q_HIST_POS >= 0 && Q_HIST_POS < Q_HIST.length - 1 && !EX) { syncCurToHist(); restoreFromHist(Q_HIST_POS + 1); return; }
      if (T && isCh15BeadFlow(T)) {
        const steps = ch15StepsOf(T);
        const curIdx = (cur && cur.c15Idx != null && cur.c15Idx < steps.length) ? cur.c15Idx : ch15IdxOf(T, steps);
        finish(a === 'skip');
        if (steps.length) {
          S.c15Step = S.c15Step || {};
          S.c15Step[T.code] = (curIdx + 1) % steps.length;
          if (a === 'next' && curIdx === steps.length - 1) toast = '✓ Đã hoàn thành đủ ' + steps.length + ' dạng kỹ năng này!';
        }
        startQ();
      } else {
        finish(a === 'skip'); startQ();
      }
    }
    else if (a === 'session-pause') {
      if (!S.sessionLive) return;
      if (!S.sessionPaused) { S.sessionPaused = true; S.pausedAt = Date.now(); }
      else {
        if (S.pausedAt) S.pausedMs = (S.pausedMs || 0) + Math.max(0, Date.now() - S.pausedAt);
        S.pausedAt = 0; S.sessionPaused = false;
      }
      lastAct = Date.now();
      toast = S.sessionPaused ? '⏸ Đã tạm dừng đồng hồ buổi học' : '▶ Đã tiếp tục buổi học';
      save(); render(); syncOut(); return;
    }
    else if (a === 'session-start') {
      startOfficialSession(false); showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; lastRetryInp = null; TOOLS_OPEN = false;
      if (S.pane === 'practise' && !EX) startQ();
      save(); render(); syncOut(true); return;
    }
    else if (a === 'session-start-adopt') {
      const keepCur = (cur && !cur.done) ? cur : null;
      if (cur && cur.done && !cur._logged) finish(false);
      const adopted = PREP_LOG.slice();
      const durSum = adopted.reduce((acc, x) => acc + (x.dur || 0), 0);
      const firstAt = adopted.length ? Math.min(Date.now(), (adopted[0].at || Date.now()) - (adopted[0].dur || 0) * 1000) : Date.now();
      startOfficialSession(false);
      S.sessionStartedAt = firstAt;
      S.sess = durSum;
      S.log = adopted;
      toast = '● Đã vào buổi chính thức & ghi nhận luôn ' + adopted.length + ' câu vừa làm!';
      showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; lastRetryInp = null; TOOLS_OPEN = false;
      if (keepCur) cur = keepCur;
      else if (S.pane === 'practise' && !EX) startQ();
      save(); render(); syncOut(true); return;
    }
    else if (a === 'session-resume') {
      if (S.sessionEndedAt) S.pausedMs = (S.pausedMs || 0) + Math.max(0, Date.now() - S.sessionEndedAt);
      S.sessionLive = true; S.sessionPaused = false; S.pausedAt = 0; S.sessionEndedAt = 0; showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; lastRetryInp = null; lastAct = Date.now();
      if (S.stage === 'run' && S.pane === 'practise' && !cur && !EX) startQ();
      save(); render(); syncOut(); return;
    }
    else if (a === 'sum') { finish(); endOfficialSession(); SUM.sel = null; SUM.selBank = null; SUM.retry = null; SUM.learnOpen = false; SUM.bankPick = null; SUM.bankCell = {}; SUM.bankMore = {}; lastRetryInp = null; SUM.filter = 'all'; showSum = true; }
    else if (a === 'sum-x') { showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; SUM.bankPick = null; lastRetryInp = null; if (S.stage === 'run' && S.pane === 'practise' && !cur && !EX) startQ(); }
    else if (a === 'sum-learn-toggle') { SUM.learnOpen = !SUM.learnOpen; render(); return; }
    else if (a === 'sum-bank-mode') { SUM.bankMode = v || 'pa1'; if (SUM.bankMode !== 'pa3') SUM.bankPick = null; render(); return; }
    else if (a === 'sum-bank-toggle') { SUM.bankOn = !SUM.bankOn; render(); return; }
    else if (a === 'sum-bank-cell') { SUM.bankCell = SUM.bankCell || {}; SUM.bankCell[v] = !SUM.bankCell[v]; render(); return; }
    else if (a === 'sum-bank-more') { SUM.bankMore = SUM.bankMore || {}; SUM.bankMore[v] = !SUM.bankMore[v]; render(); return; }
    else if (a === 'sum-pick-bank') {
      const qid = b.dataset.qid || '';
      if (!qid || (SUM.selBank && SUM.selBank.qid === qid)) { SUM.selBank = null; render(); return; }
      SUM.sel = null;
      SUM.selBank = { sec: b.dataset.s || S.sec, code: b.dataset.c || S.code, lv: b.dataset.lv || 'Medium', qid };
      if (!(window.M3P && window.M3P[SUM.selBank.sec])) ensurePack(SUM.selBank.sec, render);
      render(); return;
    }
    else if (a === 'sum-hw-toggle-id') {
      const qid = b.dataset.qid;
      if (qid) {
        if (S.hw.some((h) => h.id === qid)) S.hw = S.hw.filter((h) => h.id !== qid);
        else S.hw.push(mkHwEntry(qid, b.dataset.s || S.sec, b.dataset.c || S.code, b.dataset.lv || 'Medium'));
        if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
        save(); render();
      }
      return;
    }
    else if (a === 'sum-bank-pick') {
      const code = b.dataset.c || '';
      if (!code || (SUM.bankPick && SUM.bankPick.code === code)) { SUM.bankPick = null; render(); return; }
      const sec = b.dataset.s || (TYPE[code] || {}).sec || S.sec;
      let initLv = b.dataset.lv || 'Medium';
      if (findT(sec, code) && !unseenBankPool(sec, code, initLv).length) {
        const altLv = levelsOf(findT(sec, code)).find((l) => unseenBankPool(sec, code, l).length > 0);
        if (altLv) initLv = altLv;
      }
      SUM.bankPick = { sec, code, lv: initLv, src: 'all' };
      if (!(window.M3P && window.M3P[sec])) ensurePack(sec, render);
      render(); return;
    }
    else if (a === 'sum-bp-lv') { if (SUM.bankPick) { SUM.bankPick.lv = v || 'Medium'; render(); } return; }
    else if (a === 'sum-bp-src') { if (SUM.bankPick) { SUM.bankPick.src = v || 'all'; render(); } return; }
    else if (a === 'sum-bp-toggle') {
      const qid = b.dataset.qid;
      if (qid) {
        if (S.hw.some((h) => h.id === qid)) S.hw = S.hw.filter((h) => h.id !== qid);
        else S.hw.push(mkHwEntry(qid, b.dataset.s || S.sec, b.dataset.c || S.code, b.dataset.lv || 'Medium'));
        if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
        save(); render();
      }
      return;
    }
    else if (a === 'sum-hw-add-sugg') {
      addHwForSkill(b.dataset.s, b.dataset.c, b.dataset.lv, +(b.dataset.n || 2)).then(() => { if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); });
      return;
    }
    else if (a === 'sum-hw-add-all') {
      (async () => {
        for (const sg of sumHwSuggestions()) await addHwForSkill(sg.sec, sg.code, sg.lv, sg.count);
        if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
        save(); render();
      })();
      return;
    }
    else if (a === 'sum-hw-rm') { S.hw = S.hw.filter((h) => h.id !== v); if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); return; }
    else if (a === 'sum-hw-rm-skill') { S.hw = S.hw.filter((h) => h.code !== b.dataset.c); if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); return; }
    else if (a === 'sum-hw-rm-grp') { S.hw = S.hw.filter((h) => !(h.code === b.dataset.c && h.level === b.dataset.lv)); if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); return; }
    else if (a === 'sum-hw-clear') { S.hw = []; if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule(); save(); render(); return; }
    else if (a === 'sum-hw-copy') {
      ensureHwPacks().then(() => {
        try { navigator.clipboard.writeText(hwText()); b.textContent = 'Đã chép ✓'; } catch (e) { b.textContent = 'Lỗi chép'; }
      });
      return;
    }
    else if (a === 'sum-hw-print') { printHW(); return; }
    else if (a === 'sum-view') { SUM.view = v === 'table' ? 'table' : 'pills'; render(); return; }
    else if (a === 'sum-filter') { SUM.filter = v || 'all'; SUM.sel = null; SUM.selBank = null; render(); return; }
    else if (a === 'sum-pick') {
      if (v === '' || SUM.sel === +v) { SUM.sel = null; render(); return; }
      SUM.selBank = null;
      SUM.sel = +v;
      const e0 = S.log[SUM.sel];
      if (e0 && !(window.M3P && window.M3P[e0.sec])) ensurePack(e0.sec, render);
      render(); return;
    }
    else if (a === 'sum-flag') { toggleFlag(v, b.dataset.s || (TYPE[v] || {}).sec || S.sec, S.level[v] || 'Medium'); save(); render(); return; }
    else if (a === 'sum-hw-toggle') {
      const e0 = S.log[+b.dataset.i];
      if (e0) {
        if (S.hw.some((h) => h.id === e0.id)) S.hw = S.hw.filter((h) => h.id !== e0.id);
        else S.hw.push(mkHwEntry(e0.id, e0.sec, e0.code, e0.level));
        if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
        save(); render();
      }
      return;
    }
    else if (a === 'sum-retry') {
      const sec = b.dataset.s || S.sec, code = b.dataset.c || S.code, lv = b.dataset.lv || 'Easy';
      SUM.retry = { sec, code, lv, origId: b.dataset.id || '', qNum: b.dataset.n || 1, mode: b.dataset.orig ? 'orig' : 'sim', idx: 0, st: {}, solvedIds: [] };
      lastRetryInp = null;
      if (!(window.M3P && window.M3P[sec])) ensurePack(sec, render);
      render(); return;
    }
    else if (a === 'sum-rm-bg') { if (e.target !== b) return; SUM.retry = null; lastRetryInp = null; render(); return; }
    else if (a === 'sum-rm-close') { SUM.retry = null; lastRetryInp = null; render(); return; }
    else if (a === 'sum-rm-mode') { if (SUM.retry) { SUM.retry.mode = v === 'orig' ? 'orig' : 'sim'; lastRetryInp = null; render(); } return; }
    else if (a === 'sum-rm-lv') { if (SUM.retry) { SUM.retry.lv = v || 'Easy'; SUM.retry.mode = 'sim'; SUM.retry.idx = 0; lastRetryInp = null; render(); } return; }
    else if (a === 'sum-rm-next') { if (SUM.retry) { SUM.retry.mode = 'sim'; SUM.retry.idx = (SUM.retry.idx || 0) + 1; lastRetryInp = null; render(); } return; }
    else if (a === 'sum-rm-opt') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm) return;
      const { q } = sumRetryResolve(rm);
      if (!q || q.id !== qid) return;
      const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      if (st.ok) return;
      const o = (q.mcq || []).find((x) => x.id === v);
      if (!o) return;
      st.pick = v;
      if (o.correct) {
        st.ok = true;
        st.fb = { k: 'ok', t: '✓ Chính xác!' };
        if (!rm.solvedIds.includes(qid)) rm.solvedIds.push(qid);
      } else {
        st.wrong = Array.isArray(st.wrong) ? st.wrong : [];
        if (!st.wrong.includes(v)) st.wrong.push(v);
        st.fb = { k: 'bad', t: 'Chưa đúng. Xem giải thích bên dưới lựa chọn rồi chọn lại.' };
      }
      render(); return;
    }
    else if (a === 'sum-rm-chk') { sumRetryCheck(b.dataset.qid); render(); return; }
    else if (a === 'sum-rm-self') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm || !qid) return;
      const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      if (v === 'ok') {
        st.ok = true;
        st.fb = { k: 'ok', t: '✓ Đã tự chấm: đúng.' };
        if (!rm.solvedIds.includes(qid)) rm.solvedIds.push(qid);
      } else {
        st.fb = { k: 'bad', t: 'Xem lời giải mẫu rồi thử câu tương tự khác.' };
      }
      render(); return;
    }
    else if (a === 'sum-rm-hint') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm || !qid) return;
      const { q } = sumRetryResolve(rm);
      if (!q || q.id !== qid) return;
      const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      if ((st.hints || 0) < (q.hint || []).length) st.hints = (st.hints || 0) + 1;
      render(); return;
    }
    else if (a === 'sum-rm-sol') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm || !qid) return;
      const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      st.showSol = !st.showSol;
      render(); return;
    }
    else if (a === 'sum-rm-ins') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm || !qid) return;
      const st = (rm.st[qid] = rm.st[qid] || { vals: [], fields: [], pick: '', wrong: [], ok: false, fb: null, diag: '', hints: 0, showSol: false });
      const idx = lastRetryInp && lastRetryInp.qid === qid ? lastRetryInp.idx : 0;
      st.vals = Array.isArray(st.vals) ? st.vals : [];
      st.vals[idx] = (st.vals[idx] || '') + v;
      st.fields = [];
      render();
      const selQid = window.CSS && CSS.escape ? CSS.escape(qid) : qid;
      const inp = $(`[data-sri="${selQid}"][data-idx="${idx}"]`);
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      return;
    }
    else if (a === 'sum-rm-hw') {
      const rm = SUM.retry, qid = b.dataset.qid;
      if (!rm || !qid) return;
      const { q } = sumRetryResolve(rm);
      if (!q) return;
      if (S.hw.some((h) => h.id === q.id)) S.hw = S.hw.filter((h) => h.id !== q.id);
      else S.hw.push(mkHwEntry(q.id, rm.sec, rm.code, lvOf(q)));
      if (!S.sessionLive && S.activeScheduleId) archiveSessionToSchedule();
      save(); render(); return;
    }
    else if (a === 'reset') {
      finish();
      archiveSessionToSchedule();
      const ph = (S.prevHw || []).slice(), hw0 = S.hw.slice();
      if (hw0.length) ph.unshift(hwToPrev(hw0));
      S.prevHw = ph;
      S.log = []; S.hw = []; S.learn = {}; S.manualDone = {};
      S.sess = 0; S.pausedMs = 0; S.pausedAt = 0; S.appActiveSec = 0; S.sessionLive = false; S.sessionPaused = false; S.sessionStartedAt = 0; S.sessionEndedAt = 0; S.activeScheduleId = ''; S.sessionComment = '';
      S.detourFrom = null; S.pad = false; S.stage = 'plan'; GV.view = 'student';
      Object.keys(S.flags || {}).forEach((k) => { if (S.flags[k] && S.flags[k].checked) delete S.flags[k]; });
      showSum = false; SUM.sel = null; SUM.selBank = null; SUM.retry = null; SUM.learnOpen = false; SUM.bankPick = null; SUM.bankCell = {}; SUM.bankMore = {}; lastRetryInp = null;
      cur = null; EX = null; padStrokes = {}; Q_HIST = []; Q_HIST_POS = -1; PREVIEW_POS = {}; C15_POS = {}; C15_STAT = {}; C15_READY_BANNER = {}; CH15_SIDE_OPEN = false; PREP_LOG = []; TOOLS_OPEN = false; QB.open = false; SIDE.open = false; PLAN_OPEN = false;
      if (S.sync) bcast({ t: 'idle', reason: 'reset', plan: planPayload(), follow: S.followSync !== false, sessionLive: false, sessionPaused: false });
      save(); render(); return;
    }
    else if (a === 'copy') {
      const L = S.log, t = `Tổng kết buổi (${S.studentName || 'Học sinh'}): ${L.length} câu, đúng lần 1: ${L.filter((x) => resOf(x) === 'first').length}, xem lời giải: ${L.filter((x) => resOf(x) === 'sol').length}, bỏ qua: ${L.filter((x) => resOf(x) === 'skip').length}, Hint: ${L.reduce((x, y) => x + y.hints, 0)}.`;
      try { navigator.clipboard.writeText(t); b.textContent = 'Đã sao chép ✓'; } catch (x) { b.textContent = 'Không sao chép được'; }
      return;
    }
    save(); render(); syncOut();
  });
  $('#app').addEventListener('mouseover', (e) => {
    const ball = e.target.closest('.we-qball[data-prev]');
    const pv = $('#weBpPrev');
    if (ball && pv) pv.textContent = ball.dataset.prev || '';
  });

  setInterval(() => {
    if (ROLE !== 'gv') return;
    if (S.stage === 'run' && S.sessionLive && !S.sessionPaused && !showSum && S.sessionStartedAt) {
      S.sess = Math.max(S.sess || 0, Math.floor((Date.now() - S.sessionStartedAt - (S.pausedMs || 0)) / 1000));
      const st = $('#st'); if (st) st.textContent = fmtClk(S.sess);
    }
    if (EX && !EX.done) {
      if (S.sessionPaused) return;
      EX.left -= 1; const c = $('#exclk'); if (c) c.textContent = mmss(EX.left);
      if (EX.left <= 0) {
        examSubmit();
        for (let i = EX.idx; EX && !EX.done && i < EX.list.length; i++) {
          if (!EX.ans[i]) {
            const it = EX.list[i];
            EX.ans[i] = { ok: false, unreached: true, vals: [], pick: null, dur: 0 };
            S.log.push({ attemptId: makeAttemptId(), sec: (TYPE[it.code] || {}).sec || S.sec, code: it.code, id: it.q.id, level: lvOf(it.q), src: it.q.src, ref: '', attempts: 0, hints: 0, hshown: 0, sol: false, ok: false, dur: 0, skipped: false, unreached: true, exam: true, at: Date.now() });
          }
        }
        if (EX) { EX.done = true; cur = null; }
        save(); render(); syncOut();
      }
      return;
    }
    if (document.hidden || S.stage !== 'run' || !S.sessionLive || S.sessionPaused || showSum || Date.now() - lastAct > 60000) return;
    S.appActiveSec = (S.appActiveSec || 0) + 1;
    if (S.pane === 'learn') { const l = (S.learn[S.code] = S.learn[S.code] || { sec: 0, pt: {}, skipped: false }); const p = S.lp[S.code] || 0; l.sec++; l.pt = l.pt || {}; l.pt[p] = (l.pt[p] || 0) + 1; }
    if (cur && !cur.done && S.pane === 'practise') { cur.dur++; const qt = $('#qt'); if (qt) qt.textContent = fmtT(cur.dur); }
    if (S.sess % 10 === 0) save();
  }, 1000);
  addEventListener('pagehide', () => { save(); });

  // ---------- khởi động ----------
  if (ROLE === 'ph') {
    renderParent();
  }
  else if (ROLE === 'hs') {
    renderStudent(); bcast({ t: 'hello' });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) bcast({ t: 'hello' }); });
    setInterval(() => { if (!document.hidden) bcast({ t: 'ping' }); }, 3000);
  }
  else {
    if (DEFERRED_ARCHIVE) { try { archiveSessionToSchedule(); S.log = []; S.activeScheduleId = ''; save(); } catch (e) { /* ignore */ } }
    ensurePack(S.sec, () => { if (S.stage === 'run' && S.pane === 'practise' && !restoreQ()) startQ(); render(); });
    render();
    bcast({ t: 'gv-ready' });
  }
  const api = {
    S: () => S, HS: () => HS, PH: () => PH, padStrokes: () => padStrokes, cur: () => cur, EX: () => EX, curT, curP, goTo, SECS, TYPE, levelsOf, poolOf, nIn, render,
    Q_HIST: () => Q_HIST, Q_HIST_POS: () => Q_HIST_POS,
    check, startQ, mastery, dueList, diagnose, hwText, reportText, palItems, PAL: () => PAL,
    use: (code, lv, i) => { S.code = code; S.pane = 'practise'; S.level[code] = lv; const T = curT(); const P = poolOf(T, lv); cur = mkCur(P[i], 1); render(); return cur; },
    resetAll: () => { try { localStorage.removeItem(KEY); localStorage.removeItem(MSG_KEY); } catch (e) { /* bỏ qua */ } },
  };
  window.M3V5P = api;
  window.M3V4 = api;
  if (typeof globalThis !== 'undefined' && globalThis.__M3_TEST_HOOK) {
    globalThis.__M3_TEST_HOOK({ migrateCh14_16, migrateCh21_24, migrateCh17_20, migrateCh01_04, migrateCh05_09, migrateCh10_13, runAllBatchMigrators, CH21_24_OLD_TO_NEW, CH21_24_ID_TO_NEW, CH17_20_OLD_TO_NEW, CH17_20_ID_TO_NEW, CH01_04_OLD_TO_NEW, CH01_04_ID_TO_NEW, CH05_09_OLD_TO_NEW, CH05_09_ID_TO_NEW, CH10_13_OLD_TO_NEW, CH10_13_ID_TO_NEW, CH10_13_SEC_SPLIT, migrateCh15V45, CH14_16_OLD_TO_NEW, CH14_16_ID_TO_NEW, TYPE, SECS, fresh, defaultRosterSeed, loadRoster });
  }
})();
