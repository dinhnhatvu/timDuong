// ============================================================================
// TRẠNG THÁI ỨNG DỤNG & DỮ LIỆU MẪU TỪ 3 ẢNH
// ============================================================================
const INF = Infinity;

const PRESETS = {
  // Ảnh 1: Ma trận kề 7 đỉnh v1..v7
  preset1: {
    vertices: ["v1", "v2", "v3", "v4", "v5", "v6", "v7"],
    undirected: false,
    matrix: [
      [0, 7, 20, 28, INF, INF, INF],
      [INF, 0, 11, INF, 40, INF, INF],
      [INF, 12, 0, 5, 28, 16, 30],
      [INF, INF, INF, 0, INF, 9, INF],
      [INF, 35, INF, INF, 0, INF, 6],
      [INF, INF, INF, INF, 12, 0, 9],
      [INF, INF, INF, INF, 5, INF, 0]
    ]
  },
  // Ảnh 2: Đồ thị Dijkstra u0, r, s, t, x, y, z, w
  preset2: {
    vertices: ["u0", "r", "s", "t", "x", "y", "z", "w"],
    undirected: true,
    matrix: [
      [0, 4, INF, INF, INF, 1, INF, INF],
      [4, 0, 7, 3, INF, 2, INF, INF],
      [INF, 7, 0, 3, 1, INF, INF, INF],
      [INF, 3, 3, 0, 1, INF, 4, INF],
      [INF, INF, 1, 1, 0, INF, INF, 3],
      [1, 2, INF, INF, INF, 0, 3, INF],
      [INF, INF, INF, 4, INF, 3, 0, 2],
      [INF, INF, INF, INF, 3, INF, 2, 0]
    ],
    customPositions: [
      { x: 0.25, y: 0.45 }, // u0
      { x: 0.38, y: 0.22 }, // r
      { x: 0.62, y: 0.20 }, // s
      { x: 0.53, y: 0.52 }, // t
      { x: 0.74, y: 0.38 }, // x
      { x: 0.36, y: 0.76 }, // y
      { x: 0.61, y: 0.76 }, // z
      { x: 0.83, y: 0.76 }  // w
    ]
  },
  // Ảnh 3: Đồ thị Bellman-Ford 1..6 (có trọng số âm)
  preset3: {
    vertices: ["1", "2", "3", "4", "5", "6"],
    undirected: false,
    matrix: [
      [0, 7, INF, 8, INF, INF],
      [INF, 0, 4, INF, 2, 1],
      [INF, INF, 0, INF, INF, INF],
      [INF, 2, INF, 0, 2, INF],
      [INF, INF, INF, INF, 0, 3],
      [INF, INF, 2, -6, INF, 0]
    ],
    customPositions: [
      { x: 0.16, y: 0.48 }, // 1
      { x: 0.38, y: 0.22 }, // 2
      { x: 0.60, y: 0.20 }, // 3
      { x: 0.40, y: 0.78 }, // 4
      { x: 0.60, y: 0.74 }, // 5
      { x: 0.84, y: 0.42 }  // 6
    ]
  }
};

let state = {
  vertices: [],
  matrix: [],
  undirected: false,
  nodePositions: [], // [{x, y}] theo tọa độ logic (CSS pixel) trên canvas
  canvasLogicalW: 0,
  canvasLogicalH: 0,
  draggingNode: -1,
  lastActiveInput: null,
  dijkstraRows: 4,
  bellmanRows: 5,
  latestPaths: null, // Lưu kết quả đường đi ngắn nhất để tô sáng trên hình
  highlightedEdges: [] // [[u, v], ...]
};

// ============================================================================
// HÀM TIỆN ÍCH XỬ LÝ GIÁ TRỊ & ĐỊNH DẠNG
// ============================================================================
function parseWeight(raw) {
  if (raw === null || raw === undefined) return INF;
  const s = String(raw).trim();
  if (s === "" || s === "∞" || s === "-" || s.toLowerCase() === "inf" || s.toLowerCase() === "infinity") {
    return INF;
  }
  const num = Number(s);
  return Number.isFinite(num) ? num : INF;
}

function formatWeight(val) {
  return val === INF ? "∞" : String(val);
}

// Chuẩn hóa chuỗi ô trong bảng Dijkstra / Bellman để so sánh linh hoạt
function normalizeAlgoCell(str) {
  if (!str) return "";
  let s = String(str)
    .trim()
    .replace(/\s+/g, "")
    .replace(/inf/gi, "∞")
    .replace(/−|–/g, "-");
  if (s === "(0,-)*") return "0*";
  if (s === "(0,-)") return "0";
  return s;
}

function isSameCell(userRaw, expectedRaw) {
  const u = normalizeAlgoCell(userRaw);
  const e = normalizeAlgoCell(expectedRaw);
  return u === e;
}

// ============================================================================
// QUẢN LÝ MA TRẬN KỀ
// ============================================================================
function loadPreset(presetKey) {
  const p = PRESETS[presetKey];
  if (!p) return;
  state.vertices = [...p.vertices];
  state.undirected = p.undirected;
  state.matrix = p.matrix.map((row) => [...row]);

  document.getElementById("vertexCount").value = state.vertices.length;
  document.getElementById("chkUndirected").checked = state.undirected;

  renderMatrixTable();
  syncVertexSelectors();
  initNodePositions(p.customPositions || null);
  resetAlgoTables();
  drawGraph();
}

function resizeMatrix(newSize) {
  const n = Math.max(2, Math.min(15, parseInt(newSize, 10) || 4));
  const oldN = state.vertices.length;
  const newVertices = [];
  const newMatrix = Array.from({ length: n }, () => Array(n).fill(INF));

  for (let i = 0; i < n; i++) {
    newVertices.push(i < oldN ? state.vertices[i] : `v${i + 1}`);
    for (let j = 0; j < n; j++) {
      if (i < oldN && j < oldN) {
        newMatrix[i][j] = state.matrix[i][j];
      } else {
        newMatrix[i][j] = i === j ? 0 : INF;
      }
    }
  }

  state.vertices = newVertices;
  state.matrix = newMatrix;
  renderMatrixTable();
  syncVertexSelectors();
  initNodePositions();
  resetAlgoTables();
  drawGraph();
}

function renderMatrixTable() {
  const table = document.getElementById("matrixTable");
  const n = state.vertices.length;
  let html = "<thead><tr><th>Đỉnh</th>";

  for (let j = 0; j < n; j++) {
    html += `<th><input type="text" class="matrix-header-input" data-col="${j}" value="${escapeHtml(state.vertices[j])}" title="Sửa tên đỉnh" /></th>`;
  }
  html += "</tr></thead><tbody>";

  for (let i = 0; i < n; i++) {
    html += `<tr><th class="row-vertex-label" data-row-label="${i}">${escapeHtml(state.vertices[i])}</th>`;
    for (let j = 0; j < n; j++) {
      const val = state.matrix[i][j];
      const disp = formatWeight(val);
      const classes = ["matrix-cell-input"];
      if (i === j) classes.push("diag-cell");
      if (val === INF) classes.push("inf-cell");
      html += `<td><input type="text" class="${classes.join(" ")}" data-r="${i}" data-c="${j}" value="${disp}" /></td>`;
    }
    html += "</tr>";
  }
  html += "</tbody>";
  table.innerHTML = html;

  table.querySelectorAll(".matrix-header-input").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.col);
      const val = e.target.value.trim() || `v${idx + 1}`;
      state.vertices[idx] = val;
      const rowTh = table.querySelector(`[data-row-label="${idx}"]`);
      if (rowTh) rowTh.textContent = val;
      syncVertexSelectors();
      updateAlgoTableHeaders();
      drawGraph();
    });
  });

  table.querySelectorAll(".matrix-cell-input").forEach((inp) => {
    inp.addEventListener("focus", (e) => {
      state.lastActiveInput = e.target;
      e.target.select();
    });

    inp.addEventListener("change", (e) => {
      const r = Number(e.target.dataset.r);
      const c = Number(e.target.dataset.c);
      const parsed = parseWeight(e.target.value);
      state.matrix[r][c] = parsed;
      e.target.value = formatWeight(parsed);
      e.target.classList.toggle("inf-cell", parsed === INF);

      if (state.undirected && r !== c) {
        state.matrix[c][r] = parsed;
        const mirror = table.querySelector(`.matrix-cell-input[data-r="${c}"][data-c="${r}"]`);
        if (mirror) {
          mirror.value = formatWeight(parsed);
          mirror.classList.toggle("inf-cell", parsed === INF);
        }
      }
      drawGraph();
    });
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function syncVertexSelectors() {
  const startSel = document.getElementById("startVertexSelect");
  const targetSel = document.getElementById("highlightTargetSelect");
  const prevStart = startSel.value;
  const prevTarget = targetSel.value;

  startSel.innerHTML = state.vertices
    .map((v, idx) => `<option value="${idx}">${escapeHtml(v)}</option>`)
    .join("");
  if (prevStart !== "" && Number(prevStart) < state.vertices.length) {
    startSel.value = prevStart;
  }

  targetSel.innerHTML =
    `<option value="">-- Không tô sáng --</option>` +
    state.vertices.map((v, idx) => `<option value="${idx}">${escapeHtml(v)}</option>`).join("");
  if (prevTarget !== "" && Number(prevTarget) < state.vertices.length) {
    targetSel.value = prevTarget;
  }
}

// ============================================================================
// VẼ ĐỒ THỊ TRÊN CANVAS (ĐÃ SỬA LỖI TỈ LỆ DPI & CĂN KHUNG)
// ============================================================================
function ensureCanvasSize() {
  const canvas = document.getElementById("graphCanvas");
  const section = document.getElementById("graphSection");
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  // Nếu container đang ẩn, lấy chiều rộng của card cha để tính sẵn kích thước chuẩn
  const fallbackW = section && section.clientWidth > 80 ? section.clientWidth - 44 : 920;
  const displayWidth = Math.max(300, Math.round(rect.width > 0 ? rect.width : fallbackW));
  const displayHeight = Math.max(320, Math.round(rect.height > 0 ? rect.height : 460));

  const targetW = Math.round(displayWidth * dpr);
  const targetH = Math.round(displayHeight * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    const oldW = state.canvasLogicalW;
    const oldH = state.canvasLogicalH;
    canvas.width = targetW;
    canvas.height = targetH;

    // Chỉ co giãn tọa độ khi đã có kích thước logic trước đó (tránh nhân nhầm với dpr lúc khởi tạo)
    if (oldW > 0 && oldH > 0 && state.nodePositions.length === state.vertices.length) {
      const margin = 42;
      state.nodePositions.forEach((p) => {
        const sx = (p.x / oldW) * displayWidth;
        const sy = (p.y / oldH) * displayHeight;
        p.x = Math.max(margin, Math.min(displayWidth - margin, sx));
        p.y = Math.max(margin, Math.min(displayHeight - margin, sy));
      });
    }

    state.canvasLogicalW = displayWidth;
    state.canvasLogicalH = displayHeight;
  }

  return { width: displayWidth, height: displayHeight, dpr };
}

function initNodePositions(customRatios = null) {
  const { width: w, height: h } = ensureCanvasSize();
  const n = state.vertices.length;
  const margin = 44;

  if (customRatios && customRatios.length === n) {
    state.nodePositions = customRatios.map((pt) => ({
      x: Math.max(margin, Math.min(w - margin, pt.x * w)),
      y: Math.max(margin, Math.min(h - margin, pt.y * h))
    }));
    return;
  }

  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.max(80, Math.min(w / 2 - margin - 24, 330));
  const ry = Math.max(80, h / 2 - margin - 14);

  state.nodePositions = state.vertices.map((_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle)
    };
  });
}

function fitGraphToCanvas() {
  const { width: w, height: h } = ensureCanvasSize();
  if (state.nodePositions.length === 0) return;

  const margin = 48;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  state.nodePositions.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const availW = Math.max(100, w - margin * 2);
  const availH = Math.max(100, h - margin * 2);
  const scale = Math.min(availW / spanX, availH / spanY, 1.35);

  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  state.nodePositions = state.nodePositions.map((p) => ({
    x: Math.max(margin, Math.min(w - margin, w / 2 + (p.x - midX) * scale)),
    y: Math.max(margin, Math.min(h - margin, h / 2 + (p.y - midY) * scale))
  }));

  drawGraph();
}

function drawGraph() {
  const isEnabled = document.getElementById("toggleDrawGraph").checked;
  if (!isEnabled) return;

  const { width: displayWidth, height: displayHeight, dpr } = ensureCanvasSize();
  const canvas = document.getElementById("graphCanvas");
  const ctx = canvas.getContext("2d");

  ctx.save();
  ctx.scale(dpr, dpr);

  // Nền xanh bảng học thuật
  ctx.fillStyle = "#065f6b";
  ctx.fillRect(0, 0, displayWidth, displayHeight);

  const n = state.vertices.length;
  const nodeRadius = 21;

  const isHighlighted = (u, v) =>
    state.highlightedEdges.some(([hu, hv]) => (hu === u && hv === v) || (state.undirected && hu === v && hv === u));

  // Vẽ các cạnh
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (state.undirected && j < i) continue;

      const w = state.matrix[i][j];
      if (w === INF) continue;

      const p1 = state.nodePositions[i];
      const p2 = state.nodePositions[j];
      if (!p1 || !p2) continue;

      const hasReverse = !state.undirected && state.matrix[j][i] !== INF;
      const activeEdge = isHighlighted(i, j);

      drawEdge(ctx, p1, p2, w, {
        directed: !state.undirected,
        curved: hasReverse,
        nodeRadius,
        highlighted: activeEdge
      });
    }
  }

  // Vẽ các đỉnh
  const startIdx = Number(document.getElementById("startVertexSelect").value || 0);
  for (let i = 0; i < n; i++) {
    const pos = state.nodePositions[i];
    if (!pos) continue;

    const isStart = i === startIdx;
    const inHighlight = state.highlightedEdges.some(([u, v]) => u === i || v === i);

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
    ctx.fillStyle = isStart ? "#ca8a04" : inHighlight ? "#15803d" : "#084c56";
    ctx.fill();

    ctx.lineWidth = isStart || inHighlight ? 3 : 2.2;
    ctx.strokeStyle = isStart ? "#fef08a" : "#ffffff";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.vertices[i], pos.x, pos.y);
  }

  ctx.restore();
}

function drawEdge(ctx, p1, p2, weight, opts) {
  const { directed, curved, nodeRadius, highlighted } = opts;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);
  if (dist < nodeRadius * 2) return;

  const angle = Math.atan2(dy, dx);
  const strokeColor = highlighted ? "#fde047" : "#ffffff";
  const labelColor = highlighted ? "#fde047" : "#fef08a";

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = highlighted ? 3.5 : 2;

  let labelX, labelY, endAngle, endX, endY;

  if (!curved) {
    const startX = p1.x + nodeRadius * Math.cos(angle);
    const startY = p1.y + nodeRadius * Math.sin(angle);
    endX = p2.x - nodeRadius * Math.cos(angle);
    endY = p2.y - nodeRadius * Math.sin(angle);
    endAngle = angle;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    const perpX = -Math.sin(angle) * 13;
    const perpY = Math.cos(angle) * 13;
    labelX = midX + perpX;
    labelY = midY + perpY;
  } else {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const offset = 32;
    const perpX = -Math.sin(angle) * offset;
    const perpY = Math.cos(angle) * offset;
    const ctrlX = midX + perpX;
    const ctrlY = midY + perpY;

    const startAngle = Math.atan2(ctrlY - p1.y, ctrlX - p1.x);
    const startX = p1.x + nodeRadius * Math.cos(startAngle);
    const startY = p1.y + nodeRadius * Math.sin(startAngle);

    endAngle = Math.atan2(p2.y - ctrlY, p2.x - ctrlX);
    endX = p2.x - nodeRadius * Math.cos(endAngle);
    endY = p2.y - nodeRadius * Math.sin(endAngle);

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    labelX = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX - Math.sin(angle) * 10;
    labelY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY + Math.cos(angle) * 10;
  }

  if (directed) {
    const headLen = 10;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - headLen * Math.cos(endAngle - Math.PI / 6),
      endY - headLen * Math.sin(endAngle - Math.PI / 6)
    );
    ctx.lineTo(
      endX - headLen * Math.cos(endAngle + Math.PI / 6),
      endY - headLen * Math.sin(endAngle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  }

  const text = String(weight);
  ctx.font = "bold 14px Segoe UI, sans-serif";
  const textW = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(6, 95, 107, 0.9)";
  ctx.fillRect(labelX - textW / 2 - 3, labelY - 9, textW + 6, 18);

  ctx.fillStyle = labelColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, labelX, labelY);

  ctx.restore();
}

function setupCanvasDrag() {
  const canvas = document.getElementById("graphCanvas");

  const getPointerPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  canvas.addEventListener("mousedown", (e) => {
    const pt = getPointerPos(e);
    for (let i = state.nodePositions.length - 1; i >= 0; i--) {
      const p = state.nodePositions[i];
      if (Math.hypot(pt.x - p.x, pt.y - p.y) <= 25) {
        state.draggingNode = i;
        break;
      }
    }
  });

  window.addEventListener("mousemove", (e) => {
    if (state.draggingNode === -1) return;
    const pt = getPointerPos(e);
    const w = state.canvasLogicalW || canvas.clientWidth || 920;
    const h = state.canvasLogicalH || canvas.clientHeight || 460;
    state.nodePositions[state.draggingNode] = {
      x: Math.max(28, Math.min(w - 28, pt.x)),
      y: Math.max(28, Math.min(h - 28, pt.y))
    };
    drawGraph();
  });

  window.addEventListener("mouseup", () => {
    state.draggingNode = -1;
  });
}

// ============================================================================
// THUẬT TOÁN DIJKSTRA CHUẨN CẤU TRÚC ẢNH 2
// ============================================================================
function computeDijkstraSolution(startIdx) {
  const n = state.vertices.length;
  const dist = Array(n).fill(INF);
  const prev = Array(n).fill(-1);
  const visited = Array(n).fill(false);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (state.matrix[i][j] < 0) {
        return { error: "Đồ thị có cạnh trọng số âm! Thuật toán Dijkstra không áp dụng được; hãy chuyển sang tab Bellman-Ford." };
      }
    }
  }

  dist[startIdx] = 0;
  visited[startIdx] = true;

  const rows = [];
  const explanations = [];

  const row0 = state.vertices.map((_, i) => (i === startIdx ? "0*" : "(∞,-)"));
  rows.push(row0);
  explanations.push(`Khởi tạo: Đặt nhãn đỉnh xuất phát <strong>${escapeHtml(state.vertices[startIdx])}</strong> là <code>0*</code>, các đỉnh khác là <code>(∞,-)</code>.`);

  let currentU = startIdx;

  for (let step = 1; step < n; step++) {
    const updatedList = [];
    for (let v = 0; v < n; v++) {
      if (visited[v]) continue;
      const w = state.matrix[currentU][v];
      if (w !== INF && dist[currentU] + w < dist[v]) {
        dist[v] = dist[currentU] + w;
        prev[v] = currentU;
        updatedList.push(`${state.vertices[v]} → (${dist[v]},${state.vertices[currentU]})`);
      }
    }

    let bestV = -1;
    let bestD = INF;
    for (let v = 0; v < n; v++) {
      if (!visited[v] && dist[v] < bestD) {
        bestD = dist[v];
        bestV = v;
      }
    }

    const row = Array(n).fill("-");
    for (let v = 0; v < n; v++) {
      if (visited[v]) {
        row[v] = "-";
      } else if (dist[v] === INF) {
        row[v] = "(∞,-)";
      } else {
        const label = `(${dist[v]},${state.vertices[prev[v]]})`;
        row[v] = v === bestV ? `${label}*` : label;
      }
    }
    rows.push(row);

    if (bestV === -1) {
      explanations.push(`Bước ${step}: Không còn đỉnh nào liên thông từ <strong>${escapeHtml(state.vertices[currentU])}</strong>. Thuật toán dừng.`);
      break;
    }

    visited[bestV] = true;
    const updText = updatedList.length > 0 ? `Cập nhật: ${updatedList.join(", ")}. ` : "Không có nhãn nào giảm thêm. ";
    explanations.push(
      `Bước ${step} (xét từ <strong>${escapeHtml(state.vertices[currentU])}</strong>): ${updText}Chọn nhãn nhỏ nhất là <strong>${escapeHtml(state.vertices[bestV])}</strong> với <code>(${bestD},${escapeHtml(state.vertices[prev[bestV]])})*</code>.`
    );
    currentU = bestV;
  }

  return { rows, dist, prev, explanations };
}

// ============================================================================
// THUẬT TOÁN BELLMAN-FORD CHUẨN CẤU TRÚC ẢNH 3
// ============================================================================
function computeBellmanSolution(startIdx) {
  const n = state.vertices.length;
  let dist = Array(n).fill(INF);
  let prev = Array(n).fill(-1);
  dist[startIdx] = 0;

  const makeRow = (k, dArr, pArr) => {
    const cells = dArr.map((d, idx) => {
      if (idx === startIdx && d === 0 && pArr[idx] === -1) return "0";
      if (d === INF) return "(∞,-)";
      const predName = pArr[idx] === -1 ? "-" : state.vertices[pArr[idx]];
      return `(${d},${predName})`;
    });
    return { k, cells };
  };

  const rows = [makeRow(0, dist, prev)];
  const explanations = [
    `Bước k = 0: Khởi tạo đỉnh nguồn <strong>${escapeHtml(state.vertices[startIdx])}</strong> bằng <code>0</code>, các đỉnh khác là <code>(∞,-)</code>.`
  ];

  let hasNegativeCycle = false;

  for (let k = 1; k <= n; k++) {
    const nextDist = [...dist];
    const nextPrev = [...prev];
    const changes = [];

    for (let v = 0; v < n; v++) {
      for (let u = 0; u < n; u++) {
        if (u === v) continue;
        const w = state.matrix[u][v];
        if (dist[u] !== INF && w !== INF && dist[u] + w < nextDist[v]) {
          nextDist[v] = dist[u] + w;
          nextPrev[v] = u;
        }
      }
      if (nextDist[v] !== dist[v]) {
        changes.push(`L<sub>${k}</sub>(${state.vertices[v]}) = ${nextDist[v]} qua ${state.vertices[nextPrev[v]]}`);
      }
    }

    if (k === n) {
      if (changes.length > 0) {
        hasNegativeCycle = true;
        explanations.push(`Cảnh báo: Tại bước k = ${n}, giá trị tiếp tục giảm (${changes.join("; ")}), đồ thị tồn tại <strong>chu trình âm</strong>!`);
      }
      break;
    }

    rows.push(makeRow(k, nextDist, nextPrev));

    if (changes.length === 0) {
      explanations.push(`Bước k = ${k}: Bảng lặp lại y hệt bước k = ${k - 1} (không có đỉnh nào giảm thêm) → <strong>Thuật toán hội tụ và dừng</strong>.`);
      dist = nextDist;
      prev = nextPrev;
      break;
    } else {
      explanations.push(`Bước k = ${k}: Cập nhật ${changes.join("; ")}.`);
      dist = nextDist;
      prev = nextPrev;
    }
  }

  return { rows, dist, prev, explanations, hasNegativeCycle };
}

// ============================================================================
// DỰNG BẢNG TƯƠNG TÁC & CHẤM ĐIỂM
// ============================================================================
function resetAlgoTables() {
  state.dijkstraRows = Math.min(state.vertices.length, 6);
  state.bellmanRows = Math.min(state.vertices.length, 5);
  state.latestPaths = null;
  state.highlightedEdges = [];

  document.getElementById("dijkstraFeedback").classList.add("hidden");
  document.getElementById("dijkstraStepsExplanation").classList.add("hidden");
  document.getElementById("bellmanFeedback").classList.add("hidden");
  document.getElementById("bellmanStepsExplanation").classList.add("hidden");
  document.getElementById("summaryResultSection").classList.add("hidden");
  document.getElementById("highlightPathInfo").textContent = "";

  renderDijkstraTable();
  renderBellmanTable();
  drawGraph();
}

function updateAlgoTableHeaders() {
  renderDijkstraTable(true);
  renderBellmanTable(true);
}

function getCurrentTableValues(tableId) {
  const table = document.getElementById(tableId);
  const rows = [];
  table.querySelectorAll("tbody tr").forEach((tr) => {
    const rowVals = [];
    tr.querySelectorAll("input.algo-cell-input").forEach((inp) => {
      rowVals.push(inp.value);
    });
    rows.push(rowVals);
  });
  return rows;
}

function renderDijkstraTable(preserveValues = false) {
  const prevVals = preserveValues ? getCurrentTableValues("dijkstraTable") : [];
  const table = document.getElementById("dijkstraTable");
  const n = state.vertices.length;
  const numRows = Math.max(1, state.dijkstraRows);

  let html = "<thead><tr>";
  for (let c = 0; c < n; c++) {
    html += `<th>${escapeHtml(state.vertices[c])}</th>`;
  }
  html += "</tr></thead><tbody>";

  for (let r = 0; r < numRows; r++) {
    html += "<tr>";
    for (let c = 0; c < n; c++) {
      const saved = prevVals[r] && prevVals[r][c] !== undefined ? prevVals[r][c] : "";
      const placeholder = r === 0 ? (c === Number(document.getElementById("startVertexSelect").value) ? "0*" : "(∞,-)") : "";
      const starredClass = saved.includes("*") ? " starred-val" : "";
      html += `<td><div class="algo-cell-wrap"><input type="text" class="algo-cell-input${starredClass}" data-r="${r}" data-c="${c}" value="${escapeHtml(saved)}" placeholder="${placeholder}" /></div></td>`;
    }
    html += "</tr>";
  }
  html += "</tbody>";
  table.innerHTML = html;

  bindAlgoInputs(table);
}

function renderBellmanTable(preserveValues = false) {
  const prevVals = preserveValues ? getCurrentTableValues("bellmanTable") : [];
  const table = document.getElementById("bellmanTable");
  const n = state.vertices.length;
  const numRows = Math.max(1, state.bellmanRows);

  let html = "<thead><tr><th>k</th>";
  for (let c = 0; c < n; c++) {
    html += `<th>${escapeHtml(state.vertices[c])}</th>`;
  }
  html += "</tr></thead><tbody>";

  for (let r = 0; r < numRows; r++) {
    html += `<tr><td class="step-k-cell">${r}</td>`;
    for (let c = 0; c < n; c++) {
      const saved = prevVals[r] && prevVals[r][c] !== undefined ? prevVals[r][c] : "";
      const placeholder = r === 0 ? (c === Number(document.getElementById("startVertexSelect").value) ? "0" : "(∞,-)") : "(d,p)";
      html += `<td><div class="algo-cell-wrap"><input type="text" class="algo-cell-input" data-r="${r}" data-c="${c}" value="${escapeHtml(saved)}" placeholder="${placeholder}" /></div></td>`;
    }
    html += "</tr>";
  }
  html += "</tbody>";
  table.innerHTML = html;

  bindAlgoInputs(table);
}

function bindAlgoInputs(table) {
  table.querySelectorAll("input.algo-cell-input").forEach((inp) => {
    inp.addEventListener("focus", (e) => {
      state.lastActiveInput = e.target;
    });
    inp.addEventListener("input", (e) => {
      e.target.classList.toggle("starred-val", e.target.value.includes("*"));
      const td = e.target.closest("td");
      if (td) {
        td.classList.remove("cell-correct", "cell-wrong");
        const hint = td.querySelector(".expected-hint");
        if (hint) hint.remove();
      }
    });
  });
}

function gradeDijkstra() {
  const startIdx = Number(document.getElementById("startVertexSelect").value || 0);
  const sol = computeDijkstraSolution(startIdx);
  const feedbackEl = document.getElementById("dijkstraFeedback");

  if (sol.error) {
    feedbackEl.className = "feedback-box grade-warn";
    feedbackEl.innerHTML = `<strong>Không thể chấm Dijkstra:</strong> ${sol.error}`;
    return;
  }

  const expectedRows = sol.rows;
  const userRows = getCurrentTableValues("dijkstraTable");
  const totalCheckRows = Math.max(expectedRows.length, userRows.length);
  const n = state.vertices.length;

  if (userRows.length < expectedRows.length) {
    state.dijkstraRows = expectedRows.length;
    renderDijkstraTable(true);
  }

  const table = document.getElementById("dijkstraTable");
  const trs = table.querySelectorAll("tbody tr");

  let correctCount = 0;
  let totalCells = expectedRows.length * n;

  for (let r = 0; r < totalCheckRows; r++) {
    const tr = trs[r];
    if (!tr) continue;
    const tds = tr.querySelectorAll("td");

    for (let c = 0; c < n; c++) {
      const td = tds[c];
      const inp = td.querySelector("input");
      const oldHint = td.querySelector(".expected-hint");
      if (oldHint) oldHint.remove();
      td.classList.remove("cell-correct", "cell-wrong");

      if (r >= expectedRows.length) {
        if (inp.value.trim() !== "") {
          td.classList.add("cell-wrong");
          totalCells++;
          const hint = document.createElement("div");
          hint.className = "expected-hint";
          hint.textContent = "Thừa hàng";
          td.querySelector(".algo-cell-wrap").appendChild(hint);
        }
        continue;
      }

      const expectedVal = expectedRows[r][c];
      const userVal = inp.value;

      if (isSameCell(userVal, expectedVal)) {
        td.classList.add("cell-correct");
        correctCount++;
      } else {
        td.classList.add("cell-wrong");
        const hint = document.createElement("div");
        hint.className = "expected-hint";
        hint.textContent = `Đúng: ${expectedVal}`;
        td.querySelector(".algo-cell-wrap").appendChild(hint);
      }
    }
  }

  const score10 = ((correctCount / totalCells) * 10).toFixed(2);
  const isPerfect = correctCount === totalCells;

  feedbackEl.className = `feedback-box ${isPerfect ? "grade-pass" : "grade-warn"}`;
  feedbackEl.innerHTML = `
    <span class="score-badge">${score10} / 10 điểm</span>
    <strong>Kết quả chấm Dijkstra:</strong> Đúng <strong>${correctCount}/${totalCells}</strong> ô.
    ${isPerfect ? "Xuất sắc! Toàn bộ bảng hoàn toàn chính xác." : "Các ô màu đỏ có hiển thị đáp án đúng ngay bên dưới để bạn đối chiếu."}
  `;

  showExplanation("dijkstraStepsExplanation", sol.explanations);
  showSummaryTable(startIdx, sol.dist, sol.prev);
}

function solveDijkstraAuto() {
  const startIdx = Number(document.getElementById("startVertexSelect").value || 0);
  const sol = computeDijkstraSolution(startIdx);
  const feedbackEl = document.getElementById("dijkstraFeedback");

  if (sol.error) {
    feedbackEl.className = "feedback-box grade-warn";
    feedbackEl.innerHTML = `<strong>Lưu ý:</strong> ${sol.error}`;
    return;
  }

  state.dijkstraRows = sol.rows.length;
  renderDijkstraTable(false);

  const table = document.getElementById("dijkstraTable");
  const trs = table.querySelectorAll("tbody tr");

  sol.rows.forEach((row, r) => {
    const tds = trs[r].querySelectorAll("td");
    row.forEach((val, c) => {
      const inp = tds[c].querySelector("input");
      inp.value = val;
      inp.classList.toggle("starred-val", val.includes("*"));
      tds[c].classList.add("cell-correct");
    });
  });

  feedbackEl.className = "feedback-box grade-info";
  feedbackEl.innerHTML = `<strong>Đã điền đáp án chuẩn Dijkstra</strong> từ đỉnh xuất phát <strong>${escapeHtml(state.vertices[startIdx])}</strong> (${sol.rows.length} hàng).`;

  showExplanation("dijkstraStepsExplanation", sol.explanations);
  showSummaryTable(startIdx, sol.dist, sol.prev);
}

function gradeBellman() {
  const startIdx = Number(document.getElementById("startVertexSelect").value || 0);
  const sol = computeBellmanSolution(startIdx);
  const feedbackEl = document.getElementById("bellmanFeedback");

  const expectedRows = sol.rows.map((r) => r.cells);
  const userRows = getCurrentTableValues("bellmanTable");
  const totalCheckRows = Math.max(expectedRows.length, userRows.length);
  const n = state.vertices.length;

  if (userRows.length < expectedRows.length) {
    state.bellmanRows = expectedRows.length;
    renderBellmanTable(true);
  }

  const table = document.getElementById("bellmanTable");
  const trs = table.querySelectorAll("tbody tr");

  let correctCount = 0;
  let totalCells = expectedRows.length * n;

  for (let r = 0; r < totalCheckRows; r++) {
    const tr = trs[r];
    if (!tr) continue;
    const tds = tr.querySelectorAll("td");

    for (let c = 0; c < n; c++) {
      const td = tds[c + 1];
      const inp = td.querySelector("input");
      const oldHint = td.querySelector(".expected-hint");
      if (oldHint) oldHint.remove();
      td.classList.remove("cell-correct", "cell-wrong");

      if (r >= expectedRows.length) {
        if (inp.value.trim() !== "") {
          td.classList.add("cell-wrong");
          totalCells++;
          const hint = document.createElement("div");
          hint.className = "expected-hint";
          hint.textContent = "Thừa bước k";
          td.querySelector(".algo-cell-wrap").appendChild(hint);
        }
        continue;
      }

      const expectedVal = expectedRows[r][c];
      const userVal = inp.value;

      if (isSameCell(userVal, expectedVal)) {
        td.classList.add("cell-correct");
        correctCount++;
      } else {
        td.classList.add("cell-wrong");
        const hint = document.createElement("div");
        hint.className = "expected-hint";
        hint.textContent = `Đúng: ${expectedVal}`;
        td.querySelector(".algo-cell-wrap").appendChild(hint);
      }
    }
  }

  const score10 = ((correctCount / totalCells) * 10).toFixed(2);
  const isPerfect = correctCount === totalCells;

  feedbackEl.className = `feedback-box ${isPerfect ? "grade-pass" : "grade-warn"}`;
  feedbackEl.innerHTML = `
    <span class="score-badge">${score10} / 10 điểm</span>
    <strong>Kết quả chấm Bellman-Ford:</strong> Đúng <strong>${correctCount}/${totalCells}</strong> ô.
    ${sol.hasNegativeCycle ? "<strong>Lưu ý: Đồ thị có chu trình âm!</strong> " : ""}
    ${isPerfect ? "Xuất sắc! Toàn bộ bảng hoàn toàn chính xác." : "Các ô màu đỏ có hiển thị đáp án đúng ngay bên dưới để bạn đối chiếu."}
  `;

  showExplanation("bellmanStepsExplanation", sol.explanations);
  showSummaryTable(startIdx, sol.dist, sol.prev, sol.hasNegativeCycle);
}

function solveBellmanAuto() {
  const startIdx = Number(document.getElementById("startVertexSelect").value || 0);
  const sol = computeBellmanSolution(startIdx);
  const feedbackEl = document.getElementById("bellmanFeedback");

  state.bellmanRows = sol.rows.length;
  renderBellmanTable(false);

  const table = document.getElementById("bellmanTable");
  const trs = table.querySelectorAll("tbody tr");

  sol.rows.forEach((rowObj, r) => {
    const tds = trs[r].querySelectorAll("td");
    rowObj.cells.forEach((val, c) => {
      const td = tds[c + 1];
      const inp = td.querySelector("input");
      inp.value = val;
      td.classList.add("cell-correct");
    });
  });

  feedbackEl.className = `feedback-box ${sol.hasNegativeCycle ? "grade-warn" : "grade-info"}`;
  feedbackEl.innerHTML = `<strong>Đã điền đáp án chuẩn Bellman-Ford</strong> từ đỉnh xuất phát <strong>${escapeHtml(state.vertices[startIdx])}</strong> (k = 0 đến ${sol.rows.length - 1}). ${sol.hasNegativeCycle ? "<strong>Cảnh báo: Phát hiện chu trình âm!</strong>" : ""}`;

  showExplanation("bellmanStepsExplanation", sol.explanations);
  showSummaryTable(startIdx, sol.dist, sol.prev, sol.hasNegativeCycle);
}

function showExplanation(elId, lines) {
  const box = document.getElementById(elId);
  box.classList.remove("hidden");
  box.innerHTML = `<h4>Diễn giải chi tiết từng bước:</h4><ol>${lines.map((l) => `<li>${l}</li>`).join("")}</ol>`;
}

function showSummaryTable(startIdx, dist, prev, hasNegCycle = false) {
  state.latestPaths = { startIdx, dist, prev, hasNegCycle };
  const section = document.getElementById("summaryResultSection");
  const startName = document.getElementById("summaryStartName");
  const table = document.getElementById("summaryTable");

  startName.textContent = state.vertices[startIdx];
  section.classList.remove("hidden");

  let html = "<thead><tr><th>Đỉnh đích</th><th>Chi phí ngắn nhất</th><th>Đường đi truy vết</th></tr></thead><tbody>";

  for (let v = 0; v < state.vertices.length; v++) {
    if (hasNegCycle) {
      html += `<tr><td><strong>${escapeHtml(state.vertices[v])}</strong></td><td>Không xác định</td><td>Tồn tại chu trình âm</td></tr>`;
      continue;
    }

    if (dist[v] === INF) {
      html += `<tr><td><strong>${escapeHtml(state.vertices[v])}</strong></td><td>∞</td><td>Không có đường đi</td></tr>`;
    } else {
      const pathIndices = reconstructPath(startIdx, v, prev);
      const pathText = pathIndices.map((idx) => escapeHtml(state.vertices[idx])).join(" → ");
      html += `<tr><td><strong>${escapeHtml(state.vertices[v])}</strong></td><td><strong>${dist[v]}</strong></td><td>${pathText}</td></tr>`;
    }
  }
  html += "</tbody>";
  table.innerHTML = html;

  updatePathHighlight();
}

function reconstructPath(startIdx, targetIdx, prev) {
  const path = [];
  let curr = targetIdx;
  const guard = new Set();
  while (curr !== -1 && !guard.has(curr)) {
    guard.add(curr);
    path.unshift(curr);
    if (curr === startIdx) break;
    curr = prev[curr];
  }
  return path;
}

function updatePathHighlight() {
  const targetVal = document.getElementById("highlightTargetSelect").value;
  const infoEl = document.getElementById("highlightPathInfo");

  if (targetVal === "" || !state.latestPaths) {
    state.highlightedEdges = [];
    infoEl.textContent = "";
    drawGraph();
    return;
  }

  const targetIdx = Number(targetVal);
  const { startIdx, dist, prev, hasNegCycle } = state.latestPaths;

  if (hasNegCycle) {
    state.highlightedEdges = [];
    infoEl.textContent = "Đồ thị có chu trình âm nên không tô sáng đường đi ngắn nhất.";
    drawGraph();
    return;
  }

  if (dist[targetIdx] === INF) {
    state.highlightedEdges = [];
    infoEl.textContent = `Không tồn tại đường đi từ ${state.vertices[startIdx]} đến ${state.vertices[targetIdx]}.`;
    drawGraph();
    return;
  }

  const path = reconstructPath(startIdx, targetIdx, prev);
  const edges = [];
  for (let i = 0; i < path.length - 1; i++) {
    edges.push([path[i], path[i + 1]]);
  }
  state.highlightedEdges = edges;
  infoEl.textContent = `Đường đi: ${path.map((i) => state.vertices[i]).join(" → ")} (Tổng trọng số: ${dist[targetIdx]})`;
  drawGraph();
}

// ============================================================================
// GẮN SỰ KIỆN GIAO DIỆN
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btnPreset1").addEventListener("click", () => loadPreset("preset1"));
  document.getElementById("btnPreset2").addEventListener("click", () => loadPreset("preset2"));
  document.getElementById("btnPreset3").addEventListener("click", () => loadPreset("preset3"));

  document.getElementById("btnResizeMatrix").addEventListener("click", () => {
    resizeMatrix(document.getElementById("vertexCount").value);
  });

  document.getElementById("chkUndirected").addEventListener("change", (e) => {
    state.undirected = e.target.checked;
    if (state.undirected) {
      const n = state.vertices.length;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const v = state.matrix[i][j] !== INF ? state.matrix[i][j] : state.matrix[j][i];
          state.matrix[i][j] = v;
          state.matrix[j][i] = v;
        }
      }
      renderMatrixTable();
    }
    drawGraph();
  });

  document.getElementById("btnResetMatrix").addEventListener("click", () => {
    const n = state.vertices.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        state.matrix[i][j] = i === j ? 0 : INF;
      }
    }
    renderMatrixTable();
    resetAlgoTables();
    drawGraph();
  });

  document.querySelectorAll(".quick-insert .btn-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.lastActiveInput && state.lastActiveInput.classList.contains("matrix-cell-input")) {
        state.lastActiveInput.value = btn.dataset.insert;
        state.lastActiveInput.dispatchEvent(new Event("change"));
        state.lastActiveInput.focus();
      }
    });
  });

  document.getElementById("btnApplyBulk").addEventListener("click", () => {
    const raw = document.getElementById("bulkMatrixText").value.trim();
    if (!raw) return;
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const n = Math.max(2, Math.min(15, lines.length));
    const parsedMatrix = Array.from({ length: n }, (_, i) => {
      const parts = lines[i] ? lines[i].split(/[\s,;]+/) : [];
      return Array.from({ length: n }, (_, j) => {
        if (j < parts.length) return parseWeight(parts[j]);
        return i === j ? 0 : INF;
      });
    });

    if (state.vertices.length !== n) {
      state.vertices = Array.from({ length: n }, (_, i) => `v${i + 1}`);
      document.getElementById("vertexCount").value = n;
    }
    state.matrix = parsedMatrix;
    renderMatrixTable();
    syncVertexSelectors();
    initNodePositions();
    resetAlgoTables();
    drawGraph();
  });

  document.getElementById("toggleDrawGraph").addEventListener("change", (e) => {
    const on = e.target.checked;
    document.getElementById("graphContainer").classList.toggle("hidden", !on);
    document.getElementById("graphToolbar").style.display = on ? "flex" : "none";
    document.getElementById("toggleDrawLabel").textContent = on ? "Đang bật vẽ hình" : "Đang tắt vẽ hình";
    if (on) drawGraph();
  });

  document.getElementById("btnAutoLayout").addEventListener("click", () => {
    initNodePositions();
    drawGraph();
  });

  document.getElementById("btnFitGraph").addEventListener("click", fitGraphToCanvas);

  document.getElementById("btnExportPng").addEventListener("click", () => {
    const canvas = document.getElementById("graphCanvas");
    const link = document.createElement("a");
    link.download = "do-thi.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  });

  document.getElementById("highlightTargetSelect").addEventListener("change", updatePathHighlight);

  document.getElementById("startVertexSelect").addEventListener("change", () => {
    resetAlgoTables();
    drawGraph();
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  document.getElementById("btnDijkstraAddRow").addEventListener("click", () => {
    state.dijkstraRows++;
    renderDijkstraTable(true);
  });

  document.getElementById("btnDijkstraRemoveRow").addEventListener("click", () => {
    if (state.dijkstraRows > 1) {
      state.dijkstraRows--;
      renderDijkstraTable(true);
    }
  });

  document.getElementById("btnDijkstraReset").addEventListener("click", () => {
    state.dijkstraRows = Math.min(state.vertices.length, 6);
    document.getElementById("dijkstraFeedback").classList.add("hidden");
    document.getElementById("dijkstraStepsExplanation").classList.add("hidden");
    renderDijkstraTable(false);
  });

  document.getElementById("btnInsertInfDijkstra").addEventListener("click", () => {
    if (state.lastActiveInput && state.lastActiveInput.classList.contains("algo-cell-input")) {
      const inp = state.lastActiveInput;
      const start = inp.selectionStart ?? inp.value.length;
      const end = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, start) + "∞" + inp.value.slice(end);
      inp.focus();
    }
  });

  document.getElementById("btnGradeDijkstra").addEventListener("click", gradeDijkstra);
  document.getElementById("btnSolveDijkstra").addEventListener("click", solveDijkstraAuto);

  document.getElementById("btnBellmanAddRow").addEventListener("click", () => {
    state.bellmanRows++;
    renderBellmanTable(true);
  });

  document.getElementById("btnBellmanRemoveRow").addEventListener("click", () => {
    if (state.bellmanRows > 1) {
      state.bellmanRows--;
      renderBellmanTable(true);
    }
  });

  document.getElementById("btnBellmanReset").addEventListener("click", () => {
    state.bellmanRows = Math.min(state.vertices.length, 5);
    document.getElementById("bellmanFeedback").classList.add("hidden");
    document.getElementById("bellmanStepsExplanation").classList.add("hidden");
    renderBellmanTable(false);
  });

  document.getElementById("btnInsertInfBellman").addEventListener("click", () => {
    if (state.lastActiveInput && state.lastActiveInput.classList.contains("algo-cell-input")) {
      const inp = state.lastActiveInput;
      const start = inp.selectionStart ?? inp.value.length;
      const end = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, start) + "∞" + inp.value.slice(end);
      inp.focus();
    }
  });

  document.getElementById("btnGradeBellman").addEventListener("click", gradeBellman);
  document.getElementById("btnSolveBellman").addEventListener("click", solveBellmanAuto);

  setupCanvasDrag();
  window.addEventListener("resize", drawGraph);

  loadPreset("preset1");
});
