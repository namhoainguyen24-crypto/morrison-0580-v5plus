/* grade_core.js: bộ chấm đáp án tách từ engine Morrison v2 (app_v2.js). Không sửa tay; chạy _extract_grade.py để tạo lại. */
(function (root) {
  'use strict';
  // --- tiện ích (từ app_v2.js 8–14, 16–20) ---
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
  const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
  function fmtNumPlain(n) {
    const v = Number(Number(n).toFixed(6));
    return v < 0 ? '−' + Math.abs(v) : String(v);
  }

  // --- bộ chấm (từ app_v2.js 126–761) ---
  // ---------- Grader (Numbers, Fractions >= 3 s.f., Equations) ----------
  function parseNum(raw) {
    let s = String(raw || '')
      .replace(/[−–]/g, '-')
      .replace(/[$¢,\s]/g, '')
      .replace(/(?<=\d)(?:deg|cm²|m²|km²|cm\^2|m\^2|units|mm|cm|km|m|°)+$/i, '')
      .replace(/^[a-z]+=/i, '');
    if (!s) return null;
    let m = s.match(/^([+-]?)(\d+)_(\d+)\/(\d+)$/); // mixed edge
    m = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
    if (m && +m[2]) return +m[1] / +m[2];
    const m2 = String(raw || '').trim().replace(/[−–]/g, '-').match(/^([+-]?)(\d+)\s+(\d+)\/(\d+)$/);
    if (m2 && +m2[4]) return (m2[1] === '-' ? -1 : 1) * (+m2[2] + +m2[3] / +m2[4]);
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : null;
  }

  // ---------- Safe Math Evaluator & Multi-Branch Graders ----------
  function evalMathExpr(raw, env = {}) {
    let s = String(raw || '')
      .replace(/\\sqrt\{([^{}]+)\}/gi, 'sqrt($1)')
      .replace(/°/g, '')
      .replace(/[−–—]/g, '-')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4')
      .replace(/√/g, 'sqrt')
      .replace(/\s+/g, '')
      .replace(/(sqrt|sin|cos|tan)(?!\()([+-]?\d+(?:\.\d+)?|[a-zA-Z])/gi, '$1($2)');
    if (!s) return NaN;
    // Tokenize into numbers, identifiers, functions, ops, parens
    const rawToks = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\d|\./.test(ch)) {
        let j = i;
        while (j < s.length && /[\d.]/.test(s[j])) j++;
        const v = parseFloat(s.slice(i, j));
        if (!Number.isFinite(v)) return NaN;
        rawToks.push({ t: 'num', v });
        i = j;
      } else if (/[a-zA-Z]/.test(ch)) {
        const fnM = s.slice(i).match(/^(sqrt|sin|cos|tan)\(/i);
        if (fnM) {
          rawToks.push({ t: 'fn', v: fnM[1].toLowerCase() });
          i += fnM[1].length;
        } else {
          rawToks.push({ t: 'id', v: ch });
          i += 1;
        }
      } else if ('+-*/^'.includes(ch)) {
        rawToks.push({ t: 'op', v: ch });
        i += 1;
      } else if (ch === '(') {
        rawToks.push({ t: 'lp' });
        i += 1;
      } else if (ch === ')') {
        rawToks.push({ t: 'rp' });
        i += 1;
      } else {
        return NaN;
      }
    }
    // Insert implicit multiplication
    const toks = [];
    for (let k = 0; k < rawToks.length; k++) {
      const cur = rawToks[k];
      if (k > 0) {
        const prev = rawToks[k - 1];
        const prevVal = prev.t === 'num' || prev.t === 'id' || prev.t === 'rp';
        const curStart = cur.t === 'id' || cur.t === 'fn' || cur.t === 'lp' || (prev.t === 'rp' && cur.t === 'num');
        if (prevVal && curStart) toks.push({ t: 'op', v: '*' });
      }
      toks.push(cur);
    }
    let pos = 0;
    const peek = () => toks[pos];
    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = toks[pos++].v;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }
    function parseTerm() {
      let left = parseUnary();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
        const op = toks[pos++].v;
        const right = parseUnary();
        if (op === '/' && Math.abs(right) < 1e-12) return NaN;
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }
    function parseUnary() {
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = toks[pos++].v;
        const v = parseUnary();
        return op === '-' ? -v : v;
      }
      return parsePower();
    }
    function parsePower() {
      let base = parsePrimary();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        pos++;
        const exp = parseUnary();
        base = Math.pow(base, exp);
      }
      return base;
    }
    function parsePrimary() {
      const tk = peek();
      if (!tk) return NaN;
      if (tk.t === 'num') { pos++; return tk.v; }
      if (tk.t === 'id') {
        pos++;
        if (Object.prototype.hasOwnProperty.call(env, tk.v)) return env[tk.v];
        const low = tk.v.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(env, low)) return env[low];
        return NaN;
      }
      if (tk.t === 'fn') {
        const fnName = tk.v;
        pos++;
        if (!peek() || peek().t !== 'lp') return NaN;
        pos++;
        const arg = parseExpr();
        if (!peek() || peek().t !== 'rp') return NaN;
        pos++;
        if (fnName === 'sqrt') return arg < 0 ? NaN : Math.sqrt(arg);
        const rad = (arg * Math.PI) / 180;
        if (fnName === 'sin') return Math.sin(rad);
        if (fnName === 'cos') return Math.cos(rad);
        if (fnName === 'tan') return Math.abs(Math.cos(rad)) < 1e-12 ? NaN : Math.tan(rad);
      }
      if (tk.t === 'lp') {
        pos++;
        const inner = parseExpr();
        if (!peek() || peek().t !== 'rp') return NaN;
        pos++;
        return inner;
      }
      return NaN;
    }
    const res = parseExpr();
    return pos === toks.length && Number.isFinite(res) ? res : NaN;
  }

  function normValScalar(raw) {
    const p = parseNum(raw);
    if (p !== null) return p;
    const stripped = String(raw || '').trim()
      .replace(/(?<=\d)(?:deg|cm²|m²|km²|cm\^2|m\^2|units|mm|cm|km|m|°)+$/i, '')
      .replace(/^[a-z][₁₂0-9]*\s*=\s*/i, '');
    if (/[a-z]/i.test(stripped.replace(/\\?sqrt|sin|cos|tan/gi, ''))) return NaN;
    return evalMathExpr(stripped);
  }

  function sameVal(typed, key, approxTol) {
    const pT = parseNum(typed), pK = parseNum(key);
    const v = pT !== null ? pT : normValScalar(typed);
    const w = pK !== null ? pK : normValScalar(key);
    if (!Number.isFinite(v) || !Number.isFinite(w)) {
      const ts = String(typed || '').trim(), ks = String(key || '').trim();
      if (!ts || !ks) return false;
      const normRel = (s) => _cleanAlgText(s).replace(/\s+/g, '').toLowerCase();
      if (/^(<=|>=|<|>)$/.test(normRel(ks))) return normRel(ts) === normRel(ks);
      if (/(<=|>=|<|>)/.test(_cleanAlgText(ks))) {
        const cu = _parseCanonicalIneq(ts), ck = _parseCanonicalIneq(ks);
        if (cu && ck) return _sameCanonIneq(cu, ck);
      }
      if (normRel(ts) === normRel(ks)) return true;
      if (/[a-z]/i.test(ks)) {
        return _sameExprOnVars(ts, ks, [], _MULTI_ENVS);
      }
      return false;
    }
    if (Math.abs(v - w) < 1e-7 * Math.max(1, Math.abs(w))) return true;
    if (approxTol && Math.abs(v - w) <= approxTol + 1e-6) return true;
    if (/\//.test(String(key)) && pT !== null) {
      const m = String(typed).trim().replace(/[−–]/g, '-').replace(/^0+(?=\d)/, '');
      const dg = m.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (dg.length < 3) return false;
      const dec = (m.split('.')[1] || '').length;
      const step = Math.pow(10, -dec);
      return Math.abs(v - w) <= 0.500001 * step;
    }
    return false;
  }

  function parseLinGen(str) {
    const parts = String(str || '').replace(/[−–]/g, '-').replace(/[$£\s]/g, '').split('=');
    if (parts.length !== 2) return null;
    const parseSide = (s) => {
      if (!s) return null;
      if (!/^[+-]/.test(s)) s = '+' + s;
      const terms = s.match(/[+-][^+-]+/g);
      if (!terms || terms.join('') !== s) return null;
      const mp = { _c: 0 };
      for (const t of terms) {
        const m = t.match(/^([+-])(\d+(?:\.\d+)?)?([a-z])?$/i);
        if (!m || (!m[2] && !m[3])) return null;
        const val = (m[1] === '-' ? -1 : 1) * (m[2] ? parseFloat(m[2]) : 1);
        const k = m[3] ? m[3].toLowerCase() : '_c';
        mp[k] = (mp[k] || 0) + val;
      }
      return mp;
    };
    const L = parseSide(parts[0]), Rr = parseSide(parts[1]);
    if (!L || !Rr) return null;
    const coef = {};
    for (const k of new Set([...Object.keys(L), ...Object.keys(Rr)])) {
      const d = (L[k] || 0) - (Rr[k] || 0);
      if (Math.abs(d) > 1e-9) coef[k] = d;
    }
    return Object.keys(coef).length ? coef : null;
  }

  function sameEq(typed, keys) {
    const tc = parseLinGen(typed);
    if (!tc) return false;
    return keys.some((k) => {
      const kc = parseLinGen(k);
      if (!kc) return false;
      const ks1 = Object.keys(tc).sort().join(','), ks2 = Object.keys(kc).sort().join(',');
      if (ks1 !== ks2) return false;
      const first = Object.keys(kc)[0];
      const ratio = tc[first] / kc[first];
      return Math.abs(ratio) > 1e-9 && Object.keys(kc).every((vk) => Math.abs(tc[vk] - ratio * kc[vk]) < 1e-6 * Math.max(1, Math.abs(ratio * kc[vk])));
    });
  }

  function extractTargetPair(q) {
    // Return [target1, target2] for pair / coord / unordered_pair
    if (q.graphSpec) return [q.graphSpec.x, q.graphSpec.y];
    if (Array.isArray(q.keys) && q.keys.length === 2 && !String(q.keys[0]).includes(',')) {
      return [String(q.keys[0]), String(q.keys[1])];
    }
    for (const k of (q.keys || [])) {
      const nums = String(k).match(/[+-]?\d+(?:\/\d+|\.\d+)?/g);
      if (nums && nums.length >= 2) return [nums[0], nums[1]];
    }
    return null;
  }

  function _cleanAlgText(raw) {
    return String(raw || '')
      .replace(/[−–—]/g, '-')
      .replace(/×/g, '*').replace(/÷/g, '/')
      .replace(/≤|⩽/g, '<=').replace(/≥|⩾/g, '>=')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4')
      .replace(/√/g, 'sqrt')
      .trim();
  }

  function _stripEqPrefix(s) {
    return s.replace(/^(?:[a-z]\s*\(\s*[a-z]\s*\)|[a-z][₁₂0-9]*)\s*=\s*/i, '').trim();
  }

  function _sameExprOnVars(typed, key, varNames, pointsList) {
    const tStr = _stripEqPrefix(_cleanAlgText(typed));
    const kStr = _stripEqPrefix(_cleanAlgText(key));
    if (!tStr || !kStr) return false;
    let matched = 0;
    for (const env of pointsList) {
      const tv = evalMathExpr(tStr, env);
      const kv = evalMathExpr(kStr, env);
      if (!Number.isFinite(tv) || !Number.isFinite(kv)) return false;
      if (Math.abs(tv - kv) > 1e-4 * Math.max(1, Math.abs(kv))) return false;
      matched++;
    }
    return matched >= 2;
  }

  function _parseCanonicalIneq(raw) {
    const s = _cleanAlgText(raw).replace(/\s+/g, '');
    const parts = s.split(/(<=|>=|<|>)/);
    const makeAtom = (L, op, R) => {
      const letters = Array.from(new Set((L + R).replace(/sqrt/gi, '').match(/[a-z]/gi) || [])).map((c) => c.toLowerCase());
      if (letters.length !== 1) return null;
      const v = letters[0];
      const f0 = evalMathExpr(L, { [v]: 0 }) - evalMathExpr(R, { [v]: 0 });
      const f1 = evalMathExpr(L, { [v]: 1 }) - evalMathExpr(R, { [v]: 1 });
      const f2 = evalMathExpr(L, { [v]: 2 }) - evalMathExpr(R, { [v]: 2 });
      if (!Number.isFinite(f0) || !Number.isFinite(f1) || !Number.isFinite(f2)) return null;
      if (Math.abs((f2 - f1) - (f1 - f0)) > 1e-6) return null; // must be linear
      let a = f1 - f0, b = f0;
      if (Math.abs(a) < 1e-9) return null;
      // Canonical: v <bnd|<=bnd|>bnd|>=bnd
      const bound = -b / a;
      let effOp = op;
      if (a < 0) {
        effOp = op === '<' ? '>' : (op === '<=' ? '>=' : (op === '>' ? '<' : '<='));
      }
      if (effOp === '>' || effOp === '>=') {
        return { v, lo: bound, loInc: effOp === '>=', hi: Infinity, hiInc: false };
      }
      return { v, lo: -Infinity, loInc: false, hi: bound, hiInc: effOp === '<=' };
    };
    if (parts.length === 3) return makeAtom(parts[0], parts[1], parts[2]);
    if (parts.length === 5) {
      const op1 = parts[1], op2 = parts[3];
      const asc = (op1 === '<' || op1 === '<=') && (op2 === '<' || op2 === '<=');
      const desc = (op1 === '>' || op1 === '>=') && (op2 === '>' || op2 === '>=');
      if (!asc && !desc) return null;
      const a1 = makeAtom(parts[0], op1, parts[2]);
      const a2 = makeAtom(parts[2], op2, parts[4]);
      if (!a1 || !a2 || a1.v !== a2.v) return null;
      const lo = Math.max(a1.lo, a2.lo), hi = Math.min(a1.hi, a2.hi);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo >= hi) return null;
      return {
        v: a1.v,
        lo, loInc: a1.lo > a2.lo ? a1.loInc : a2.loInc,
        hi, hiInc: a1.hi < a2.hi ? a1.hiInc : a2.hiInc,
      };
    }
    return null;
  }

  function _sameCanonIneq(a, b) {
    if (!a || !b || a.v !== b.v) return false;
    const eqInf = (x, y) => (x === y) || (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 1e-5 * Math.max(1, Math.abs(y)));
    return eqInf(a.lo, b.lo) && a.loInc === b.loInc && eqInf(a.hi, b.hi) && a.hiInc === b.hiInc;
  }

  function _parseHalfPlanes(raw) {
    const chunks = _cleanAlgText(raw).split(/[,;\n]+/).map((c) => c.trim()).filter(Boolean);
    if (!chunks.length) return null;
    const planes = [];
    const addPlane = (L, op, R) => {
      const H = (x, y) => evalMathExpr(L, { x, y }) - evalMathExpr(R, { x, y });
      const sign = (op === '<' || op === '<=') ? -1 : 1;
      const h00 = sign * H(0, 0), h10 = sign * H(1, 0), h01 = sign * H(0, 1), h23 = sign * H(2, 3);
      if (![h00, h10, h01, h23].every(Number.isFinite)) return false;
      const c0 = h00, cx = h10 - c0, cy = h01 - c0;
      if (Math.abs((c0 + 2 * cx + 3 * cy) - h23) > 1e-6) return false;
      const norm = Math.hypot(cx, cy);
      if (norm < 1e-9) return false;
      planes.push({ cx: cx / norm, cy: cy / norm, c0: c0 / norm, strict: op === '<' || op === '>' });
      return true;
    };
    for (const ch of chunks) {
      const pts = ch.replace(/\s+/g, '').split(/(<=|>=|<|>)/);
      if (pts.length === 3) {
        if (!addPlane(pts[0], pts[1], pts[2])) return null;
      } else if (pts.length === 5) {
        const asc = (pts[1] === '<' || pts[1] === '<=') && (pts[3] === '<' || pts[3] === '<=');
        const desc = (pts[1] === '>' || pts[1] === '>=') && (pts[3] === '>' || pts[3] === '>=');
        if (!asc && !desc) return null;
        if (!addPlane(pts[0], pts[1], pts[2]) || !addPlane(pts[2], pts[3], pts[4])) return null;
      } else {
        return null;
      }
    }
    return planes;
  }

  function _parseIntSet(raw) {
    const s = String(raw || '').replace(/[−–—]/g, '-').replace(/[\[\]()]/g, '').trim();
    if (!s) return null;
    const toks = s.split(/[\s,;]+/).filter(Boolean);
    if (!toks.length || !toks.every((t) => /^[+-]?\d+$/.test(t))) return null;
    const nums = toks.map((t) => parseInt(t, 10));
    const uniq = Array.from(new Set(nums)).sort((a, b) => a - b);
    return uniq.length === nums.length ? uniq : null;
  }

  function _hasTopLevelPlusMinus(raw) {
    const s = _cleanAlgText(raw).replace(/\s+/g, '');
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') d++;
      else if (s[i] === ')') d--;
      else if (i > 0 && d === 0 && (s[i] === '+' || s[i] === '-') && s[i - 1] !== '^' && s[i - 1] !== '/' && s[i - 1] !== '*') return true;
    }
    return false;
  }

  function _hasTopLevelMulDivOrMultiFrac(raw) {
    const s = _cleanAlgText(raw).replace(/\s+/g, '');
    if (s.includes('*')) {
      // Top-level explicit × outside parens like (2x^2/5)*(5/2x^2)
      let d = 0;
      for (const ch of s) {
        if (ch === '(') d++;
        else if (ch === ')') d--;
        else if (d === 0 && ch === '*') return true;
      }
    }
    let slashDepth0 = 0, d = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') d++;
      else if (s[i] === ')') d--;
      else if (d === 0 && s[i] === '/') slashDepth0++;
    }
    return slashDepth0 >= 2;
  }

  function _parseRootsPair(raw) {
    const s = _stripEqPrefix(_cleanAlgText(raw));
    if (!s) return null;
    if (/±|\+\/-|\+-/.test(s)) {
      const plusExpr = s.replace(/±|\+\/-|\+-/g, '+');
      const minusExpr = s.replace(/±|\+\/-|\+-/g, '-');
      const v1 = evalMathExpr(plusExpr), v2 = evalMathExpr(minusExpr);
      return Number.isFinite(v1) && Number.isFinite(v2) ? [v1, v2] : null;
    }
    const parts = s.split(/(?:\s+or\s+|[,;])/i).map((p) => _stripEqPrefix(p)).filter(Boolean);
    if (parts.length !== 2) return null;
    const v1 = evalMathExpr(parts[0]), v2 = evalMathExpr(parts[1]);
    return Number.isFinite(v1) && Number.isFinite(v2) ? [v1, v2] : null;
  }

  const _envFor = (k) => (/[a-wyz]/i.test(String(k).replace(/sqrt/gi, '')) ? _MULTI_ENVS : _UNI_X_ENVS);
  const _UNI_X_ENVS = [{ x: -2.7 }, { x: -0.8 }, { x: 0.4 }, { x: 1.9 }, { x: 3.6 }];
  const _MULTI_ENVS = [
    { a: 2.11, b: 3.17, c: 4.19, d: 5.23, e: 2.71, f: 3.89, g: 4.33, h: 5.47, i: 3.37, j: 4.03, m: 2.37, n: 3.13, o: 2.83, p: 3.53, q: 4.43, r: 5.09, s: 3.91, t: 4.61, u: 5.77, v: 2.49, w: 2.63, x: 2.93, y: 3.79, z: 4.87 },
    { a: 3.41, b: 2.29, c: 5.17, d: 2.83, e: 4.11, f: 2.57, g: 3.67, h: 2.19, i: 4.63, j: 3.23, m: 4.79, n: 2.41, o: 5.19, p: 5.31, q: 3.07, r: 2.77, s: 2.69, t: 3.31, u: 2.23, v: 4.39, w: 4.09, x: 4.57, y: 2.51, z: 3.11 },
    { a: 4.87, b: 5.41, c: 2.69, d: 3.73, e: 5.03, f: 4.49, g: 2.81, h: 3.59, i: 2.97, j: 5.11, m: 3.11, n: 4.91, o: 3.43, p: 2.39, q: 5.63, r: 3.47, s: 4.27, t: 5.13, u: 3.97, v: 3.19, w: 5.21, x: 5.83, y: 4.17, z: 2.47 },
  ];

  function _normTrigStr(s) {
    return _cleanAlgText(s)
      .replace(/\\sqrt\{([^{}]+)\}/gi, 'sqrt($1)')
      .replace(/°/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function _splitSeqTokens(str, allowSpaceSplit) {
    const s = String(str || '').trim().replace(/°/g, '');
    if (!s) return [];
    let parts = s
      .split(/(?:[,;\n]+|\s+(?:and|or)\s+)/i)
      .map((p) => p.replace(/^[a-z][₁₂0-9]*\s*=\s*/i, '').trim())
      .filter(Boolean);
    if (allowSpaceSplit && parts.length === 1 && /\s+/.test(parts[0]) && !/\b(?:sin|cos|tan)\b/i.test(parts[0])) {
      parts = parts[0].split(/\s+/).filter(Boolean);
    }
    return parts;
  }

  function _sameSeqToken(tu, tk, tol) {
    const nu = normValScalar(tu), nk = normValScalar(tk);
    if (Number.isFinite(nu) && Number.isFinite(nk)) {
      return sameVal(tu, tk, tol);
    }
    if (_normTrigStr(tu) === _normTrigStr(tk)) return true;
    if (/[a-z]/i.test(tk)) return _sameExprOnVars(tu, tk, [], _MULTI_ENVS);
    return false;
  }

  function gradeInputs(q, vals) {
    const mode = q.mode || 'pair';
    if (mode === 'open' || mode === 'mcq') return { ok: true, fields: [] };
    if (mode === 'draw') return drawGrade(q, vals);
    if (mode === 'equation') {
      const v0 = (vals[0] || '').trim();
      const ok = v0 ? sameEq(v0, q.keys || []) : null;
      return { ok: ok === true, fields: [ok] };
    }
    if (mode === 'labels') {
      const targets = q.targetList || extractTargetPair(q) || [];
      const tol = typeof q.approx === 'number' ? q.approx : 0;
      const fields = targets.map((t, idx) => {
        const v = (vals[idx] || '').trim();
        return v ? sameVal(v, t, tol) : null;
      });
      return { ok: fields.length > 0 && fields.every((f) => f === true), fields };
    }
    if (mode === 'single') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const tol = typeof q.approx === 'number' ? q.approx : 0;
      let ok = (q.keys || []).some((k) => sameVal(v, k, tol));
      // Three-figure bearings (Ch. 15): the value is right but must be written 065°, not 65°.
      if (ok && q.bearing3 && !/^\d{3}(?:\.\d+)?°?$/.test(v.replace(/\s+/g, ''))) {
        return { ok: false, fields: [false], note: 'bearing3' };
      }
      return { ok, fields: [ok] };
    }
    if (mode === 'num_range') {
      const v0 = (vals[0] || '').trim();
      if (!v0) return { ok: false, fields: [null] };
      const v = normValScalar(v0);
      const ok = Number.isFinite(v) && Array.isArray(q.range) && v >= q.range[0] - 1e-6 && v <= q.range[1] + 1e-6;
      return { ok, fields: [ok] };
    }
    if (mode === 'seq_list') {
      const v0 = (vals[0] || '').trim();
      if (!v0) return { ok: false, fields: [null] };
      const tol = typeof q.approx === 'number' && q.approx > 0 ? q.approx : 0.05;
      const tryMatchKey = (k, spaceSplit) => {
        const uToks = _splitSeqTokens(v0, spaceSplit);
        const kToks = _splitSeqTokens(k, spaceSplit);
        if (!uToks.length || uToks.length !== kToks.length) return false;
        if (q.unorderedList) {
          const used = new Set();
          return kToks.every((kt) => {
            const idx = uToks.findIndex((ut, ui) => !used.has(ui) && _sameSeqToken(ut, kt, tol));
            if (idx < 0) return false;
            used.add(idx);
            return true;
          });
        }
        return uToks.every((ut, i) => _sameSeqToken(ut, kToks[i], tol));
      };
      const ok = (q.keys || []).some((k) => tryMatchKey(k, false) || tryMatchKey(k, true));
      return { ok, fields: [ok] };
    }
    if (mode === 'expr_trig') {
      const v0 = (vals[0] || '').trim();
      if (!v0) return { ok: false, fields: [null] };
      const keys = q.keys || [];
      if (keys.some((k) => _normTrigStr(v0) === _normTrigStr(k))) {
        return { ok: true, fields: [true] };
      }
      const hasTrigLiteral = keys.some((k) => /\b(?:sin|cos|tan)\b/i.test(k) && !/[a-z]/i.test(String(k).replace(/sin|cos|tan/gi, '')));
      if (hasTrigLiteral && !/sin|cos|tan/i.test(v0)) {
        return { ok: false, fields: [false] };
      }
      const tol = typeof q.approx === 'number' && q.approx > 0 ? q.approx : 1e-3;
      const vScalar = evalMathExpr(_stripEqPrefix(_cleanAlgText(v0)));
      const ok = keys.some((k) => {
        const kScalar = evalMathExpr(_stripEqPrefix(_cleanAlgText(k)));
        if (Number.isFinite(vScalar) && Number.isFinite(kScalar) && Math.abs(vScalar - kScalar) <= tol) return true;
        return _sameExprOnVars(v0, k, [], _MULTI_ENVS);
      });
      return { ok, fields: [ok] };
    }
    if (mode === 'int_list') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const u = _parseIntSet(v);
      const ok = !!u && (q.keys || []).some((k) => {
        const tk = _parseIntSet(k);
        return tk && tk.length === u.length && tk.every((val, i) => val === u[i]);
      });
      return { ok, fields: [ok] };
    }
    if (mode === 'ineq') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const cu = _parseCanonicalIneq(v);
      const ok = !!cu && (q.keys || []).some((k) => _sameCanonIneq(cu, _parseCanonicalIneq(k)));
      return { ok, fields: [ok] };
    }
    if (mode === 'ineq_set') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const pu = _parseHalfPlanes(v);
      const ok = !!pu && (q.keys || []).some((k) => {
        const pk = _parseHalfPlanes(k);
        if (!pk || pk.length !== pu.length) return false;
        const used = new Set();
        return pk.every((kp) => {
          const idx = pu.findIndex((up, ui) => !used.has(ui) && up.strict === kp.strict && Math.abs(up.cx - kp.cx) < 1e-5 && Math.abs(up.cy - kp.cy) < 1e-5 && Math.abs(up.c0 - kp.c0) < 1e-5);
          if (idx < 0) return false;
          used.add(idx);
          return true;
        });
      });
      return { ok, fields: [ok] };
    }
    if (mode === 'expr_sq') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const hasSq = /\([^()]+\)\s*(?:\^\s*2|²)/.test(_cleanAlgText(v));
      const ok = hasSq && (q.keys || []).some((k) => _sameExprOnVars(v, k, ['x'], _envFor(k)));
      return { ok, fields: [ok] };
    }
    if (mode === 'expr_fac') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const c = _cleanAlgText(v);
      const brackets = (c.match(/\([^()]+\)/g) || []).length;
      const sqBkt = /\([^()]+\)\s*\^\s*2/.test(c);
      const isFac = (brackets >= 2 || sqBkt) && !_hasTopLevelPlusMinus(v);
      const ok = isFac && (q.keys || []).some((k) => _sameExprOnVars(v, k, ['x'], _envFor(k)));
      return { ok, fields: [ok] };
    }
    if (mode === 'roots_expr') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const u = _parseRootsPair(v);
      const tol = typeof q.approx === 'number' && q.approx > 0 ? q.approx : 1e-5;
      const ok = !!u && (q.keys || []).some((k) => {
        const t = _parseRootsPair(k);
        if (!t) return false;
        return (Math.abs(u[0] - t[0]) <= tol && Math.abs(u[1] - t[1]) <= tol)
            || (Math.abs(u[0] - t[1]) <= tol && Math.abs(u[1] - t[0]) <= tol);
      });
      return { ok, fields: [ok] };
    }
    if (mode === 'expr_alg') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const s = _stripEqPrefix(_cleanAlgText(v));
      const val = evalMathExpr(s);
      const tol = typeof q.approx === 'number' && q.approx > 0 ? q.approx : 1e-5;
      const ok = Number.isFinite(val) && (q.keys || []).some((k) => {
        const kv = evalMathExpr(_stripEqPrefix(_cleanAlgText(k)));
        return Number.isFinite(kv) && Math.abs(val - kv) <= tol;
      });
      return { ok, fields: [ok] };
    }
    if (mode === 'expr_rat') {
      const v = (vals[0] || '').trim();
      if (!v) return { ok: false, fields: [null] };
      const k0 = String((q.keys || [])[0] || '');
      const plainQ = (q.eq_html && q.eq_html[0]) ? q.eq_html[0].replace(/<[^>]+>/g, '') : '';
      const normV = _cleanAlgText(v).replace(/\s+/g, '');
      const notPromptCopy = !plainQ || normV !== _cleanAlgText(plainQ).replace(/\s+/g, '');
      const simplifiedOp = !_hasTopLevelMulDivOrMultiFrac(v);
      const ok = notPromptCopy && simplifiedOp && (q.keys || []).some((k) => _sameExprOnVars(v, k, [], _MULTI_ENVS));
      return { ok, fields: [ok] };
    }
    const pair = extractTargetPair(q);
    if (!pair) return { ok: false, fields: [null, null] };
    const tol = typeof q.approx === 'number' ? q.approx : (q.approx ? 0.15 : 0);
    const v0 = (vals[0] || '').trim(), v1 = (vals[1] || '').trim();
    if (mode === 'unordered_pair') {
      const okDirect = v0 && v1 && sameVal(v0, pair[0], tol) && sameVal(v1, pair[1], tol);
      const okSwap = v0 && v1 && sameVal(v0, pair[1], tol) && sameVal(v1, pair[0], tol);
      if (okDirect || okSwap) return { ok: true, fields: [true, true] };
      const f0 = v0 ? (sameVal(v0, pair[0], tol) || sameVal(v0, pair[1], tol)) : null;
      const f1 = v1 ? ((f0 && sameVal(v0, pair[0], tol)) ? sameVal(v1, pair[1], tol) : ((f0 && sameVal(v0, pair[1], tol)) ? sameVal(v1, pair[0], tol) : (sameVal(v1, pair[0], tol) || sameVal(v1, pair[1], tol)))) : null;
      return { ok: false, fields: [f0, f1] };
    }
    const f0 = v0 ? sameVal(v0, pair[0], tol) : null;
    const f1 = v1 ? sameVal(v1, pair[1], tol) : null;
    return { ok: f0 === true && f1 === true, fields: [f0, f1] };
  }
  function _dwParse(v) {
    if (v && typeof v === 'object') return { p: v.p || [], l: v.l || [], c: v.c || [], h: v.h || {} };
    try {
      const o = JSON.parse(v || '');
      if (o && typeof o === 'object') return { p: o.p || [], l: o.l || [], c: o.c || [], h: o.h || {} };
    } catch (e) { /* ignore */ }
    return { p: [], l: [], c: [], h: {} };
  }
  function _dwMatch(users, exps, ok) {
    const used = new Array(users.length).fill(-1);
    const tryExp = (e, seen) => {
      for (let u = 0; u < users.length; u++) {
        if (seen[u] || !ok(users[u], exps[e])) continue;
        seen[u] = true;
        if (used[u] < 0 || tryExp(used[u], seen)) { used[u] = e; return true; }
      }
      return false;
    };
    let n = 0;
    for (let e = 0; e < exps.length; e++) if (tryExp(e, new Array(users.length).fill(false))) n++;
    return n;
  }
  function _dwNear(dr, u, x) {
    const tol = dr.tol != null ? dr.tol : 0.26;
    if (dr.tolx != null || dr.toly != null) {
      return Math.abs(u[0] - x[0]) <= (dr.tolx != null ? dr.tolx : tol) + 1e-9 && Math.abs(u[1] - x[1]) <= (dr.toly != null ? dr.toly : tol) + 1e-9;
    }
    return Math.hypot(u[0] - x[0], u[1] - x[1]) <= tol + 1e-9;
  }
  function _dwDist(p, ln) {
    return Math.abs(ln[0] * p[0] + ln[1] * p[1] - ln[2]) / Math.hypot(ln[0], ln[1]);
  }
  function drawGrade(q, vals) {
    const dr = (q && q.draw) || {};
    const st = _dwParse((vals || [])[0]);
    const ex = dr.expect || {};
    const tool = dr.tool;
    if (tool === 'points' || tool === 'polygon') {
      const e = ex.pts || [];
      if (!st.p.length) return { ok: false, fields: [null] };
      const ok = st.p.length === e.length && _dwMatch(st.p, e, (u, x) => _dwNear(dr, u, x)) === e.length;
      return { ok, fields: [ok ? true : (st.p.length >= e.length ? false : null)] };
    }
    if (tool === 'lines') {
      const e = ex.lines || [];
      const pairs = [];
      for (let i = 0; i + 1 < st.l.length; i += 2) {
        const pr = [st.l[i], st.l[i + 1]];
        if (Math.hypot(pr[0][0] - pr[1][0], pr[0][1] - pr[1][1]) > 1e-6) pairs.push(pr);
      }
      if (!pairs.length) return { ok: false, fields: [null] };
      const lt = dr.ltol != null ? dr.ltol : 0.26;
      const ok = pairs.length === e.length && _dwMatch(pairs, e, (pr, ln) => {
        if (ln.eq) return _dwDist(pr[0], ln.eq) <= lt && _dwDist(pr[1], ln.eq) <= lt;
        if (ln.regLine) {
          const dx = pr[1][0] - pr[0][0];
          if (Math.abs(dx) < 1e-9) return false;
          const m = (pr[1][1] - pr[0][1]) / dx;
          const k = pr[0][1] - m * pr[0][0];
          if (ln.slope && (m < ln.slope[0] - 1e-9 || m > ln.slope[1] + 1e-9)) return false;
          const rl = ln.regLine;
          const tolY = ln.tolY != null ? ln.tolY : lt;
          const dLo = Math.abs((m * rl.xMin + k) - (rl.m * rl.xMin + rl.k));
          const dHi = Math.abs((m * rl.xMax + k) - (rl.m * rl.xMax + rl.k));
          return dLo <= tolY + 1e-9 && dHi <= tolY + 1e-9;
        }
        if (ln.pass) {
          const dx = pr[1][0] - pr[0][0];
          if (Math.abs(dx) < 1e-9) return false;
          const m = (pr[1][1] - pr[0][1]) / dx;
          const yAt = pr[0][1] + m * (ln.pass[0] - pr[0][0]);
          return (!ln.slope || (m >= ln.slope[0] - 1e-9 && m <= ln.slope[1] + 1e-9)) && Math.abs(yAt - ln.pass[1]) <= (ln.tolY != null ? ln.tolY : lt);
        }
        if (ln.p && ln.q) {
          const eq = [ln.q[1] - ln.p[1], ln.p[0] - ln.q[0], 0];
          eq[2] = eq[0] * ln.p[0] + eq[1] * ln.p[1];
          return _dwDist(pr[0], eq) <= lt && _dwDist(pr[1], eq) <= lt;
        }
        return false;
      }) === e.length;
      return { ok, fields: [ok ? true : (pairs.length >= e.length ? false : null)] };
    }
    return { ok: false, fields: [], note: 'draw-not-supported' };
  }
  root.M3GRADE = { gradeInputs, extractTargetPair, sameVal, parseNum, evalMathExpr, normValScalar, sameEq, drawGrade };
})(typeof window !== 'undefined' ? window : globalThis);
