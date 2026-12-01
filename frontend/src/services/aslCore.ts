// @ts-nocheck
// Port of scikit-learn SVC(kernel='rbf', probability=True) predict_proba (libsvm).
function b64f32(s) {
  const bin = typeof atob === 'function' ? atob(s) : ''
  const buf = new ArrayBuffer(bin.length)
  const u8 = new Uint8Array(buf)
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
  return new Float32Array(buf)
}

export function createSVC(m) {
  const nf = m.nFeat
  const k = m.classes.length
  const sv = b64f32(m.sv)
  const nSV = sv.length / nf
  const coef = b64f32(m.coef) // (k-1) x nSV
  const start = [0]
  for (let i = 0; i < k; i++) start.push(start[i] + m.nSupport[i])
  const kv = new Float64Array(nSV)
  const x = new Float64Array(nf)

  function sigmoidPredict(dec, A, B) {
    const f = dec * A + B
    return f >= 0 ? Math.exp(-f) / (1 + Math.exp(-f)) : 1 / (1 + Math.exp(f))
  }

  // libsvm multiclass_probability (pairwise coupling).
  function coupling(r) {
    const p = new Float64Array(k).fill(1 / k)
    const Q = Array.from({ length: k }, () => new Float64Array(k))
    const Qp = new Float64Array(k)
    const maxIter = Math.max(100, k)
    const eps = 0.005 / k
    for (let t = 0; t < k; t++) {
      Q[t][t] = 0
      for (let j = 0; j < t; j++) { Q[t][t] += r[j][t] * r[j][t]; Q[t][j] = Q[j][t] }
      for (let j = t + 1; j < k; j++) { Q[t][t] += r[j][t] * r[j][t]; Q[t][j] = -r[j][t] * r[t][j] }
    }
    for (let iter = 0; iter < maxIter; iter++) {
      let pQp = 0
      for (let t = 0; t < k; t++) {
        Qp[t] = 0
        for (let j = 0; j < k; j++) Qp[t] += Q[t][j] * p[j]
        pQp += p[t] * Qp[t]
      }
      let maxErr = 0
      for (let t = 0; t < k; t++) maxErr = Math.max(maxErr, Math.abs(Qp[t] - pQp))
      if (maxErr < eps) break
      for (let t = 0; t < k; t++) {
        const diff = (-Qp[t] + pQp) / Q[t][t]
        p[t] += diff
        pQp = (pQp + diff * (diff * Q[t][t] + 2 * Qp[t])) / (1 + diff) / (1 + diff)
        for (let j = 0; j < k; j++) { Qp[j] = (Qp[j] + diff * Q[t][j]) / (1 + diff); p[j] /= 1 + diff }
      }
    }
    return p
  }

  return {
    classes: m.classes,
    predictProba(feature) {
      for (let i = 0; i < nf; i++) x[i] = (feature[i] - m.mean[i]) / m.scale[i]
      for (let s = 0; s < nSV; s++) {
        let d = 0
        const o = s * nf
        for (let i = 0; i < nf; i++) { const v = x[i] - sv[o + i]; d += v * v }
        kv[s] = Math.exp(-m.gamma * d)
      }
      const r = Array.from({ length: k }, () => new Float64Array(k))
      let p = 0
      for (let i = 0; i < k; i++) {
        for (let j = i + 1; j < k; j++) {
          let dec = 0
          for (let s = start[i]; s < start[i + 1]; s++) dec += coef[(j - 1) * nSV + s] * kv[s]
          for (let s = start[j]; s < start[j + 1]; s++) dec += coef[i * nSV + s] * kv[s]
          dec += m.intercept[p]
          let rij = sigmoidPredict(dec, m.probA[p], m.probB[p])
          rij = Math.min(Math.max(rij, 1e-7), 1 - 1e-7)
          r[i][j] = rij
          r[j][i] = 1 - rij
          p++
        }
      }
      return coupling(r)
    },
  }
}


// Port of backend recognition.py feature contract (77-D) + thumb geometry.
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
function norm(v) { return Math.hypot(v[0], v[1], v[2]) }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
const f32 = (v) => Math.fround(v)

// pts: 21 x [x,y,z] in image coordinates; handed: 'Left' | 'Right' (MediaPipe label)
export function extractFeatures(rawPts, handed) {
  const pts = rawPts.map((p) => [f32(p[0]), f32(p[1]), f32(p[2])])
  if (handed === 'Left') for (const p of pts) p[0] = -p[0]

  // normalize_landmarks: wrist origin, scale by max extent
  const w0 = pts[0]
  const rel = pts.map((p) => sub(p, w0))
  let scale = 0
  for (const v of rel) scale = Math.max(scale, norm(v))
  const out = []
  for (const v of rel) for (const c of v) out.push(scale > 1e-6 ? c / scale : c)

  // compute_palm_features
  const wrist = pts[0]
  let n = cross(sub(pts[5], wrist), sub(pts[17], wrist))
  const nn = norm(n)
  if (nn > 1e-6) n = n.map((c) => c / nn)
  const curl = (tip, mcp) => {
    const md = norm(sub(pts[mcp], wrist))
    return md < 1e-6 ? 0 : norm(sub(pts[tip], pts[mcp])) / md
  }
  const t2i = sub(pts[4], pts[5])
  const spread = (a, b) => {
    const v1 = sub(pts[a], wrist), v2 = sub(pts[b], wrist)
    const c = dot(v1, v2) / (norm(v1) * norm(v2) + 1e-6)
    return Math.min(1, Math.max(-1, c))
  }
  out.push(n[0], n[1], n[2], Math.abs(n[2]),
    curl(4, 2), curl(8, 5), curl(12, 9), curl(16, 13), curl(20, 17),
    t2i[0], t2i[1], spread(5, 9), spread(9, 13), spread(13, 17))
  return out
}

// Thumb tip across the knuckle line: <0 beside index (A), ~0.3-0.7 across fingers (S).
export function thumbSideOffset(pts) {
  const ax = [pts[17][0] - pts[5][0], pts[17][1] - pts[5][1]]
  const w = Math.hypot(ax[0], ax[1])
  if (w < 1e-6) return 0
  return ((pts[4][0] - pts[5][0]) * ax[0] + (pts[4][1] - pts[5][1]) * ax[1]) / (w * w)
}
