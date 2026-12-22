// =============================================================================
// FICHA DE TREINO — CARLOS DANIEL CABRAL FERNANDES (PERSONAL)
// Registro individual de carga (kg) e repetições por série + progressão
// =============================================================================

const STORAGE_KEY = "df_ficha_treino_v1";

// Catálogo fiel à ficha de treino da academia (da foto enviada pelo Daniel)
const EXERCISE_CATALOG = [
  {
    group: "PEITO",
    exercises: [
      "Supino Reto",
      "Supino Inclinado",
      "Supino Incli. Halteres",
      "Crucifixo Máquina",
      "Crucifixo",
      "Cross Over",
      "Supino Máquina",
      "Flexão de Braço",
    ],
  },
  {
    group: "COSTAS",
    exercises: [
      "Pulley Frente",
      "Pulley Fechado",
      "Puxada Alta",
      "Remada Máquina",
      "Remada Baixa",
      "Remada Unilateral",
      "Remada Curvada",
      "Remada Cavalo",
      "Pull Down",
      "Barra Fixa",
    ],
  },
  {
    group: "COXA / GLÚTEOS",
    exercises: [
      "Agachamento",
      "Agach. Sumô",
      "Leg Press 45°",
      "Leg Press Horizontal",
      "Afundo",
      "Cadeira Extensora",
      "Agach. Búlgaro",
      "Levantamento Terra",
      "Cadeira Abdutora",
      "Cadeira Adutora",
      "Elevação Pélvica",
      "Stiff",
      "Terra Romeno",
      "Mesa Flexora",
      "Cadeira Flexora",
    ],
  },
  {
    group: "TRÍCEPS",
    exercises: [
      "Tríceps Testa",
      "Tríceps Pulley",
      "Tríceps na Corda",
      "Tríceps Cruzado",
      "Tríceps Coice",
      "Tríceps Supinado",
      "Tríceps Francês",
    ],
  },
  {
    group: "BÍCEPS",
    exercises: [
      "Rosca Direta",
      "Rosca Martelo",
      "Rosca Alternada",
      "Rosca Direta Incli.",
      "Rosca Mesa Scott",
      "Rosca Concentrada",
      "Rosca Cruz",
      "Rosca no Cabo",
    ],
  },
  {
    group: "DELTOIDE / TRAPÉZIO",
    exercises: [
      "Elevação Lateral",
      "Elevação Frontal",
      "Desenvol. (Máquina)",
      "Desenvolvimento",
      "Desenvol. Arnold",
      "Encolhimento",
      "Crucifixo Invertido",
      "Remada Aberta",
    ],
  },
  {
    group: "PANTURRILHAS",
    exercises: [
      "Panturrilha no Leg Press",
      "Panturrilha em Pé",
      "Panturrilha na Máquina",
    ],
  },
  {
    group: "ABDOMINAIS",
    exercises: [
      "Abdominal Supra",
      "Abdominal Oblíquo",
      "Abdominal Infra",
      "Prancha",
    ],
  },
];

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (m) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]
  ));
}

function num(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function fmt(v, dec = 1) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "—";
  return Number(v).toLocaleString("pt-BR", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

function fmtDateBR(iso) {
  if (!iso) return "—";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function fmtDateShort(iso) {
  if (!iso) return "";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function calcBrzycki1RM(carga, reps) {
  const c = num(carga);
  const r = num(reps);
  if (!c || c <= 0 || !r || r < 1 || r > 15) return null;
  return c / (1.0278 - 0.0278 * r);
}

function orderRank(ordem) {
  const s = String(ordem ?? "").trim().toUpperCase();
  if (!s) return 9999;
  const n = parseFloat(s.replace(",", "."));
  if (Number.isFinite(n) && /^\d/.test(s)) return n;
  if (/^[A-Z]$/.test(s)) return 100 + s.charCodeAt(0);
  return 500;
}

function sortExercises(items) {
  return [...items].sort((a, b) => {
    const da = orderRank(a.ordem);
    const db = orderRank(b.ordem);
    if (da !== db) return da - db;
    return String(a.ordem || "").localeCompare(String(b.ordem || "")) || a.nome.localeCompare(b.nome);
  });
}

function getAllExercisesForWorkout(student, workout) {
  return sortExercises(workout.exercises || []);
}

function getDefaultRepsForExercise(group, nome) {
  const g = String(group || "").toUpperCase();
  if (g === "PANTURRILHAS" || g === "ABDOMINAIS") return "12-15";
  const heavyCompounds = new Set([
    "Supino Reto",
    "Supino Inclinado",
    "Supino Incli. Halteres",
    "Supino Máquina",
    "Barra Fixa",
    "Remada Curvada",
    "Remada Cavalo",
    "Agachamento",
    "Agach. Sumô",
    "Leg Press 45°",
    "Leg Press Horizontal",
    "Levantamento Terra",
    "Stiff",
    "Terra Romeno",
    "Elevação Pélvica",
    "Agach. Búlgaro",
    "Desenvolvimento",
    "Desenvol. (Máquina)",
    "Desenvol. Arnold",
  ]);
  if (heavyCompounds.has(nome)) return "6-10";
  return "8-12";
}

function makeExKey(group, nome) {
  return `${group}::${nome}`;
}

function createEmptyStudent(nome = "Novo Aluno") {
  const wId = uid("wk");
  return {
    id: uid("stu"),
    nome,
    objetivo: "",
    velocidade: "Lenta",
    frequencia: "3x",
    pausa: "1'",
    metodos: "",
    observacoes: "",
    customExercises: [],
    workouts: [
      {
        id: wId,
        nome: "Treino A",
        exercises: [],
        sessions: [],
      },
    ],
  };
}

// Exemplo inicial baseado na foto da ficha enviada pelo Daniel
function createSampleStudent() {
  const wId = "wk_sample_a";
  const exercises = [
    { key: makeExKey("PEITO", "Supino Máquina"), group: "PEITO", nome: "Supino Máquina", ordem: "1", sets: 3, reps: "12", pesoRef: "40", obs: "V." },
    { key: makeExKey("COXA / GLÚTEOS", "Cadeira Flexora"), group: "COXA / GLÚTEOS", nome: "Cadeira Flexora", ordem: "2", sets: 3, reps: "12", pesoRef: "35", obs: "" },
    { key: makeExKey("TRÍCEPS", "Tríceps Pulley"), group: "TRÍCEPS", nome: "Tríceps Pulley", ordem: "3", sets: 3, reps: "12", pesoRef: "30", obs: "" },
    { key: makeExKey("COXA / GLÚTEOS", "Mesa Flexora"), group: "COXA / GLÚTEOS", nome: "Mesa Flexora", ordem: "4", sets: 3, reps: "12", pesoRef: "03", obs: "" },
    { key: makeExKey("DELTOIDE / TRAPÉZIO", "Desenvol. (Máquina)"), group: "DELTOIDE / TRAPÉZIO", nome: "Desenvol. (Máquina)", ordem: "5", sets: 3, reps: "12", pesoRef: "20", obs: "10+10 neutro" },
    { key: makeExKey("PANTURRILHAS", "Panturrilha em Pé"), group: "PANTURRILHAS", nome: "Panturrilha em Pé", ordem: "6", sets: 3, reps: "15", pesoRef: "", obs: "" },
    { key: makeExKey("ABDOMINAIS", "Ante-rotação com elástico"), group: "ABDOMINAIS", nome: "Ante-rotação com elástico", ordem: "7", sets: 3, reps: "10", pesoRef: "", obs: "segurar 2\" · elástico roxo" },
    { key: makeExKey("COSTAS", "Pulley Fechado"), group: "COSTAS", nome: "Pulley Fechado", ordem: "A", sets: 3, reps: "12", pesoRef: "45", obs: "A.3" },
    { key: makeExKey("COXA / GLÚTEOS", "Leg Press 45°"), group: "COXA / GLÚTEOS", nome: "Leg Press 45°", ordem: "B", sets: 3, reps: "12", pesoRef: "100", obs: "50+50" },
    { key: makeExKey("COSTAS", "Remada Baixa"), group: "COSTAS", nome: "Remada Baixa", ordem: "C", sets: 3, reps: "12", pesoRef: "45", obs: "Mão Δ" },
    { key: makeExKey("COXA / GLÚTEOS", "Cadeira Abdutora"), group: "COXA / GLÚTEOS", nome: "Cadeira Abdutora", ordem: "D", sets: 3, reps: "12", pesoRef: "35", obs: "" },
    { key: makeExKey("BÍCEPS", "Rosca Direta"), group: "BÍCEPS", nome: "Rosca Direta", ordem: "E", sets: 3, reps: "12", pesoRef: "7", obs: "Halter 7 kg cada" },
    { key: makeExKey("DELTOIDE / TRAPÉZIO", "Remada Aberta"), group: "DELTOIDE / TRAPÉZIO", nome: "Remada Aberta", ordem: "F", sets: 3, reps: "12", pesoRef: "20", obs: "M." },
  ];

  const sessions = [
    {
      id: "ses_1",
      date: "2026-12-04",
      completed: true,
      completedAt: "2026-12-04T10:00:00.000Z",
      obs: "Primeira semana — foco em execução lenta e amplitude.",
      logs: {
        [makeExKey("PEITO", "Supino Máquina")]: [
          { kg: "35", reps: "12", done: true },
          { kg: "35", reps: "12", done: true },
          { kg: "35", reps: "11", done: true },
        ],
        [makeExKey("COXA / GLÚTEOS", "Leg Press 45°")]: [
          { kg: "90", reps: "12", done: true },
          { kg: "90", reps: "12", done: true },
          { kg: "90", reps: "12", done: true },
        ],
        [makeExKey("COSTAS", "Pulley Fechado")]: [
          { kg: "40", reps: "12", done: true },
          { kg: "40", reps: "12", done: true },
          { kg: "40", reps: "12", done: true },
        ],
      },
    },
    {
      id: "ses_2",
      date: "2026-12-11",
      completed: true,
      completedAt: "2026-12-11T10:00:00.000Z",
      obs: "Boa evolução no supino e no leg press.",
      logs: {
        [makeExKey("PEITO", "Supino Máquina")]: [
          { kg: "35", reps: "12", done: true },
          { kg: "40", reps: "12", done: true },
          { kg: "40", reps: "10", done: true },
        ],
        [makeExKey("COXA / GLÚTEOS", "Leg Press 45°")]: [
          { kg: "90", reps: "12", done: true },
          { kg: "100", reps: "12", done: true },
          { kg: "100", reps: "11", done: true },
        ],
        [makeExKey("COSTAS", "Pulley Fechado")]: [
          { kg: "40", reps: "12", done: true },
          { kg: "45", reps: "12", done: true },
          { kg: "45", reps: "10", done: true },
        ],
      },
    },
    {
      id: "ses_3",
      date: "2026-12-18",
      completed: true,
      completedAt: "2026-12-18T10:00:00.000Z",
      obs: "Fechou todas as séries previstas com técnica firme.",
      logs: {
        [makeExKey("PEITO", "Supino Máquina")]: [
          { kg: "40", reps: "12", done: true },
          { kg: "40", reps: "12", done: true },
          { kg: "40", reps: "12", done: true },
        ],
        [makeExKey("COXA / GLÚTEOS", "Leg Press 45°")]: [
          { kg: "100", reps: "12", done: true },
          { kg: "100", reps: "12", done: true },
          { kg: "100", reps: "12", done: true },
        ],
        [makeExKey("COSTAS", "Pulley Fechado")]: [
          { kg: "45", reps: "12", done: true },
          { kg: "45", reps: "12", done: true },
          { kg: "45", reps: "12", done: true },
        ],
      },
    },
  ];

  return {
    id: "stu_sample_jorge",
    nome: "Exemplo — Aluno Modelo (Ficha da Foto)",
    objetivo: "Saúde",
    velocidade: "Lenta",
    frequencia: "3x",
    pausa: "1'",
    metodos: "",
    observacoes: "Ficha exemplo montada com base na foto enviada (você pode editar ou excluir).",
    customExercises: [{ group: "ABDOMINAIS", nome: "Ante-rotação com elástico" }],
    workouts: [
      {
        id: wId,
        nome: "Treino A",
        exercises,
        sessions,
      },
    ],
  };
}

// Estado global + persistência da aba/treino atual (evita voltar pro Treino A)
const UI_STATE_KEY = "df_ficha_ui_state_v1";
const THEME_KEY = "df_ficha_theme_v1";
const LAST_BACKUP_KEY = "df_ficha_last_backup_at";
const isOnlineMode = false; // PWA 100% offline (salvamento local + backup JSON pro Drive)
let state = loadState();
const _uiInit = loadUiState();
let activeTab = _uiInit.activeTab || "treino";
let activeWorkoutId = _uiInit.activeWorkoutId || null;
let activeSessionId = _uiInit.activeSessionId || null;
let sessionViewMode = "edit"; // "edit" | "view" (somente leitura)
let workoutScreenPhase = "run"; // "run" | "finish" (tela dedicada de treino)
let focusExIdx = 0;
let selectedProgressExKey = null;
let progressMetric = "maxKg"; // maxKg | volume | rm1
let progressRange = "all"; // 7d | 30d | 90d | 180d | 365d | all
let progressStatusFilter = "all"; // all | completed
let selectedWeekDayISO = null;
let toastTimer = null;

// Timer único de descanso inline (nunca empilha!) + relógio da sessão
const restTimer = {
  remaining: 0,
  total: 0,
  intervalId: null,
  exName: "",
  active: false,
};
let sessionClockInterval = null;

const PSE_OPTIONS = [
  { v: "0", label: "0 — Repouso" },
  { v: "1", label: "1 — Muito leve" },
  { v: "2", label: "2 — Leve" },
  { v: "3", label: "3 — Moderada" },
  { v: "4", label: "4 — Moderada+" },
  { v: "5", label: "5 — Moderada / Forte" },
  { v: "6", label: "6 — Vigorosa (~4 RIR)" },
  { v: "7", label: "7 — Vigorosa+ (~3 RIR)" },
  { v: "8", label: "8 — Muito vigorosa (~2 RIR)" },
  { v: "9", label: "9 — Quase máxima (~1 RIR)" },
  { v: "10", label: "10 — Máxima (falha)" },
];

const RIR_OPTIONS = [
  { v: "4+", label: "4+ RIR" },
  { v: "3", label: "3 RIR" },
  { v: "2", label: "2 RIR" },
  { v: "1", label: "1 RIR" },
  { v: "0", label: "0 (falha)" },
];

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "dark";
  } catch (_) {
    return "dark";
  }
}

function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", t);
  const meta = document.getElementById("metaThemeColor");
  if (meta) meta.setAttribute("content", t === "light" ? "#b91c1c" : "#0f0f11");
  const btn = document.getElementById("btnThemeToggle");
  if (btn) btn.textContent = t === "light" ? "🌙 Escuro" : "☀ Claro";
  try { localStorage.setItem(THEME_KEY, t); } catch (_) {}
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(cur === "dark" ? "light" : "dark");
}

function fmtMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function parseRestSeconds(pausaStr, ex) {
  const raw = String(pausaStr || "").trim().toLowerCase().replace(",", ".");
  if (raw) {
    const mmss = raw.match(/(\d+)\s*:\s*(\d+)/);
    if (mmss) return Math.max(15, Number(mmss[1]) * 60 + Number(mmss[2]));
    const secMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:s|seg)/);
    if (secMatch) return Math.max(15, Math.round(Number(secMatch[1])));
    const minMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:'|min|m\b)/);
    if (minMatch) return Math.max(15, Math.round(Number(minMatch[1]) * 60));
  }
  const defReps = getDefaultRepsForExercise(ex?.group, ex?.nome);
  if (defReps === "6-10") return 120;
  if (defReps === "12-15") return 60;
  return 90;
}

function stopRestTimer() {
  if (restTimer.intervalId) {
    clearInterval(restTimer.intervalId);
    restTimer.intervalId = null;
  }
  restTimer.active = false;
  restTimer.remaining = 0;
  restTimer.total = 0;
  updateRestTimerUI();
}

function adjustRestTimer(deltaSec) {
  if (!restTimer.active) return;
  restTimer.remaining = Math.max(0, restTimer.remaining + deltaSec);
  if (restTimer.remaining > restTimer.total) restTimer.total = restTimer.remaining;
  if (restTimer.remaining === 0) {
    stopRestTimer();
    return;
  }
  updateRestTimerUI();
}

function startRestTimer(seconds, exName = "") {
  if (restTimer.intervalId) {
    clearInterval(restTimer.intervalId);
    restTimer.intervalId = null;
  }
  restTimer.total = Math.max(15, seconds);
  restTimer.remaining = restTimer.total;
  restTimer.exName = exName;
  restTimer.active = true;
  updateRestTimerUI();
  restTimer.intervalId = setInterval(() => {
    restTimer.remaining -= 1;
    if (restTimer.remaining <= 0) {
      stopRestTimer();
      showToast("Descanso finalizado! Hora da próxima série.");
      try { if (navigator.vibrate) navigator.vibrate([120, 80, 120]); } catch (_) {}
      return;
    }
    updateRestTimerUI();
  }, 1000);
}

function updateRestTimerUI() {
  const bar = document.getElementById("restTimerBar");
  if (!bar) return;
  if (!restTimer.active) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  const timeEl = document.getElementById("restTimerTime");
  const progEl = document.getElementById("restTimerProgress");
  if (timeEl) timeEl.textContent = fmtMMSS(restTimer.remaining);
  if (progEl) {
    const pct = restTimer.total > 0 ? Math.max(0, Math.min(100, (restTimer.remaining / restTimer.total) * 100)) : 0;
    progEl.style.width = `${pct}%`;
  }
}

function getSessionDurationMinutes(session) {
  if (!session || !session.startedAt) return null;
  const start = new Date(session.startedAt).getTime();
  const end = session.completed && session.completedAt ? new Date(session.completedAt).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Math.max(1, Math.round((end - start) / 60000));
}

function stopSessionClock() {
  if (sessionClockInterval) {
    clearInterval(sessionClockInterval);
    sessionClockInterval = null;
  }
}

function startSessionClock(session) {
  stopSessionClock();
  if (!session) return;
  if (!session.startedAt) {
    session.startedAt = new Date().toISOString();
    saveLocalOnly();
  }
  const tick = () => {
    const start = new Date(session.startedAt).getTime();
    const end = session.completed && session.completedAt ? new Date(session.completedAt).getTime() : Date.now();
    const sec = Math.max(0, Math.floor((end - start) / 1000));
    const formatted = fmtMMSS(sec);
    const focusEl = document.getElementById("focusClock");
    if (focusEl) focusEl.textContent = formatted;
    const homeEl = document.getElementById("homeInProgressClock");
    if (homeEl) homeEl.textContent = formatted;
  };
  tick();
  if (!session.completed) {
    sessionClockInterval = setInterval(tick, 1000);
  }
}

function parseWeeklyGoal(freqStr) {
  const m = String(freqStr || "").match(/(\d+)/);
  return m ? Math.max(1, Math.min(7, Number(m[1]))) : 3;
}

function pseBadgeHtml(val) {
  const n = num(val);
  if (n === null) return "";
  const cls = n <= 4 ? "pse-low" : n <= 7 ? "pse-mid" : "pse-high";
  return `<span class="pse-badge ${cls}">PSE ${n}</span>`;
}

function pseOptionsHtml(current) {
  const cur = current === null || current === undefined ? "" : String(current);
  return `<option value="">— PSE (0–10) —</option>` + PSE_OPTIONS.map((o) => (
    `<option value="${o.v}" ${cur === o.v ? "selected" : ""}>${o.label}</option>`
  )).join("");
}

function filterSessionsByRange(sessions, range) {
  if (!range || range === "all") return sessions;
  const daysMap = { "7d": 7, "30d": 30, "90d": 90, "180d": 180, "365d": 365 };
  const days = daysMap[range];
  if (!days) return sessions;
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
  const cutoffIso = toLocalISODate(cutoff);
  return sessions.filter((s) => String(s.date || "") >= cutoffIso);
}

function loadUiState() {
  try {
    const raw = localStorage.getItem(UI_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (_) {}
  return {};
}

function saveUiState() {
  try {
    localStorage.setItem(UI_STATE_KEY, JSON.stringify({
      activeTab,
      activeWorkoutId,
      activeSessionId,
    }));
  } catch (_) {}
}

const cloud = {
  enabled: false,
  pendingStudents: new Set(),
  timer: null,
  flushing: false,
  lastPullAt: 0,
};

function setSyncStatus(kind, text) {
  const btn = document.getElementById("syncStatusBtn");
  const lbl = document.getElementById("syncStatusText");
  if (!btn || !lbl) return;
  btn.className = `sync-pill ${kind}`;
  lbl.textContent = text;
}

function nowHHMM() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && parsed.students.length > 0) {
        return parsed;
      }
    }
  } catch (_) {}
  const sample = createSampleStudent();
  return {
    activeStudentId: sample.id,
    students: [sample],
  };
}

function saveLocalOnly() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function saveState(opts = {}) {
  saveLocalOnly();
  if (!cloud.enabled || opts.localOnly) return;

  const sid = opts.studentId || state.activeStudentId;
  if (sid) cloud.pendingStudents.add(sid);

  setSyncStatus("saving", "Salvando...");
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(() => {
    flushPendingCloud();
  }, opts.immediate ? 0 : 600);
}

async function flushPendingCloud() {
  if (!cloud.enabled || cloud.flushing) return;
  if (cloud.pendingStudents.size === 0) return;

  cloud.flushing = true;
  setSyncStatus("saving", "Salvando na nuvem...");

  try {
    const ids = Array.from(cloud.pendingStudents);
    for (const sid of ids) {
      cloud.pendingStudents.delete(sid);
      const stu = state.students.find((x) => x.id === sid);
      if (!stu) continue;
      const res = await fetch(`/api/students/${encodeURIComponent(sid)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stu),
      });
      if (res.status === 401) {
        cloud.enabled = false;
        showAuthGate("Sua sessão expirou. Entre novamente.");
        return;
      }
      if (!res.ok) {
        cloud.pendingStudents.add(sid);
        throw new Error(`HTTP ${res.status}`);
      }
    }

    setSyncStatus("synced", `Nuvem OK · ${nowHHMM()}`);
  } catch (_) {
    setSyncStatus("error", "Sem rede (salvo local)");
  } finally {
    cloud.flushing = false;
    if (cloud.pendingStudents.size > 0) {
      clearTimeout(cloud.timer);
      cloud.timer = setTimeout(() => flushPendingCloud(), 1200);
    }
  }
}

async function pushAllToCloud(replaceAll = false) {
  if (!cloud.enabled) return;
  setSyncStatus("saving", "Sincronizando tudo...");
  try {
    const res = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        students: state.students,
        replaceAll,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cloud.pendingStudents.clear();
    setSyncStatus("synced", `Nuvem OK · ${nowHHMM()}`);
  } catch (_) {
    setSyncStatus("error", "Falha ao sincronizar");
  }
}

async function deleteStudentFromCloud(studentId) {
  if (!cloud.enabled) return;
  cloud.pendingStudents.delete(studentId);
  setSyncStatus("saving", "Excluindo na nuvem...");
  try {
    const res = await fetch(`/api/students/${encodeURIComponent(studentId)}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    setSyncStatus("synced", `Nuvem OK · ${nowHHMM()}`);
  } catch (_) {
    setSyncStatus("error", "Erro ao excluir na nuvem");
  }
}

function showAuthGate(errorMsg = "") {
  document.body.classList.add("auth-locked");
  const gate = document.getElementById("authGate");
  if (gate) gate.hidden = false;
  const errEl = document.getElementById("loginError");
  if (errEl) {
    errEl.textContent = errorMsg;
    errEl.hidden = !errorMsg;
  }
  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) btnLogout.hidden = true;
}

function hideAuthGate() {
  document.body.classList.remove("auth-locked");
  const gate = document.getElementById("authGate");
  if (gate) gate.hidden = true;
  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout && isOnlineMode) btnLogout.hidden = false;
}

async function pullFromCloud(showFeedback = false) {
  if (!isOnlineMode) {
    setSyncStatus("local", "Modo Offline");
    return;
  }
  if (cloud.pendingStudents.size > 0) {
    await flushPendingCloud();
    return;
  }

  if (showFeedback) setSyncStatus("saving", "Atualizando...");
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.status === 401) {
      cloud.enabled = false;
      setSyncStatus("error", "Login necessário");
      showAuthGate();
      return;
    }
    if (!res.ok) {
      cloud.enabled = false;
      setSyncStatus("local", "Modo Local");
      return;
    }

    const data = await res.json();
    cloud.enabled = true;
    cloud.lastPullAt = Date.now();
    hideAuthGate();

    if (Array.isArray(data.students) && data.students.length > 0) {
      const prevActiveId = state.activeStudentId;
      const prevWorkoutId = activeWorkoutId;
      const prevSessionId = activeSessionId;
      state.students = data.students;
      state.activeStudentId = state.students.some((s) => s.id === prevActiveId)
        ? prevActiveId
        : state.students[0].id;

      const curStu = getStudent();
      const workoutStillExists = curStu?.workouts?.some((w) => w.id === prevWorkoutId);
      activeWorkoutId = workoutStillExists
        ? prevWorkoutId
        : (curStu?.workouts?.[0]?.id || null);

      const curWk = curStu?.workouts?.find((w) => w.id === activeWorkoutId);
      const sessionStillExists = curWk?.sessions?.some((s) => s.id === prevSessionId);
      activeSessionId = sessionStillExists ? prevSessionId : null;

      saveUiState();
      saveLocalOnly();

      const activeEl = document.activeElement;
      const isTyping = activeEl && ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName);
      const shouldRerender = showFeedback || (!isTyping && activeTab !== "ficha");
      if (shouldRerender) {
        renderHeader();
        renderActiveTab();
      } else {
        renderHeader();
      }
      setSyncStatus("synced", `Nuvem OK · ${nowHHMM()}`);
      if (showFeedback) showToast("Fichas atualizadas da nuvem!");
    } else {
      await pushAllToCloud(false);
      renderHeader();
      renderActiveTab();
      if (showFeedback) showToast("Ficha inicial salva na nuvem!");
    }
  } catch (_) {
    setSyncStatus(cloud.enabled ? "error" : "local", cloud.enabled ? "Offline (salvo local)" : "Modo Local");
  }
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

function getStudent() {
  return state.students.find((s) => s.id === state.activeStudentId) || state.students[0];
}

function ensureWorkout(student) {
  if (!student.workouts || !student.workouts.length) {
    student.workouts = [{ id: uid("wk"), nome: "Treino A", exercises: [], sessions: [] }];
  }
  let w = student.workouts.find((x) => x.id === activeWorkoutId);
  if (!w) {
    w = student.workouts[0];
    activeWorkoutId = w.id;
  }
  return w;
}

function getSortedSessions(workout) {
  return [...(workout.sessions || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function ensureSession(workout) {
  if (!activeSessionId) return null;
  const sessions = getSortedSessions(workout);
  const s = sessions.find((x) => x.id === activeSessionId);
  if (!s) {
    activeSessionId = null;
    return null;
  }
  return s;
}

function computeExerciseLogStats(sets) {
  if (!Array.isArray(sets) || !sets.length) {
    return { volume: 0, maxKg: null, maxRepsAtMax: null, bestRm1: null, doneSets: 0, hasHighRepsOver15: false };
  }
  let volume = 0;
  let maxKg = null;
  let maxRepsAtMax = null;
  let bestRm1 = null;
  let doneSets = 0;
  let hasHighRepsOver15 = false;
  sets.forEach((st) => {
    const kg = num(st.kg);
    const reps = num(st.reps);
    if (st.done) doneSets += 1;
    if (kg !== null && kg > 0 && reps !== null && reps > 0) {
      volume += kg * reps;
      if (maxKg === null || kg > maxKg || (kg === maxKg && reps > (maxRepsAtMax || 0))) {
        maxKg = kg;
        maxRepsAtMax = reps;
      }
      if (reps > 15) {
        hasHighRepsOver15 = true;
      } else {
        const rm1 = calcBrzycki1RM(kg, reps);
        if (rm1 !== null && (bestRm1 === null || rm1 > bestRm1)) {
          bestRm1 = rm1;
        }
      }
    }
  });
  return { volume, maxKg, maxRepsAtMax, bestRm1, doneSets, hasHighRepsOver15 };
}

function getAllSortedSessionEntriesAsc(student) {
  const entries = [];
  (student?.workouts || []).forEach((w) => {
    (w.sessions || []).forEach((s) => {
      const stamp = `${String(s.date || "")}|${String(s.completedAt || s.startedAt || "")}`;
      entries.push({ workout: w, session: s, stamp });
    });
  });
  entries.sort((a, b) => a.stamp.localeCompare(b.stamp));
  return entries;
}

function getLatestExerciseLog(student, exKey, beforeSession = null) {
  const entries = getAllSortedSessionEntriesAsc(student);
  let endIdx = entries.length - 1;
  if (beforeSession) {
    const idx = entries.findIndex((e) => e.session.id === beforeSession.id);
    if (idx !== -1) {
      endIdx = idx - 1;
    } else {
      const refStamp = `${String(beforeSession.date || "")}|${String(beforeSession.completedAt || beforeSession.startedAt || "")}`;
      while (endIdx >= 0 && entries[endIdx].stamp >= refStamp) endIdx -= 1;
    }
  }
  for (let i = endIdx; i >= 0; i--) {
    const { workout: w, session: s } = entries[i];
    if (s.skipped?.[exKey]?.skipped) continue;
    const log = s.logs?.[exKey];
    if (Array.isArray(log) && log.some((st) => num(st.kg) !== null || num(st.reps) !== null)) {
      return { date: s.date, workoutId: w.id, workoutName: w.nome, sets: log, stats: computeExerciseLogStats(log) };
    }
  }
  return null;
}

function getPreviousSessionLog(workout, currentSession, exKey) {
  const student = getStudent();
  if (student && Array.isArray(student.workouts)) {
    return getLatestExerciseLog(student, exKey, currentSession);
  }
  const sorted = getSortedSessions(workout);
  const idx = sorted.findIndex((s) => s.id === currentSession.id);
  for (let i = idx - 1; i >= 0; i--) {
    const log = sorted[i].logs?.[exKey];
    if (Array.isArray(log) && log.some((st) => num(st.kg) !== null || num(st.reps) !== null)) {
      return { date: sorted[i].date, workoutId: workout.id, workoutName: workout.nome, sets: log, stats: computeExerciseLogStats(log) };
    }
  }
  return null;
}

function getExercisePersonalRecord(workout, exKey) {
  let prKg = null;
  let prReps = null;
  let prDate = null;
  let prRm1 = null;
  const student = getStudent();
  const targetSessions = student && Array.isArray(student.workouts)
    ? student.workouts.flatMap((w) => w.sessions || [])
    : (workout?.sessions || []);
  targetSessions.forEach((s) => {
    if (s.skipped?.[exKey]?.skipped) return;
    const log = s.logs?.[exKey];
    if (!Array.isArray(log)) return;
    log.forEach((st) => {
      const kg = num(st.kg);
      const reps = num(st.reps);
      if (kg !== null && kg > 0) {
        if (prKg === null || kg > prKg || (kg === prKg && (reps || 0) > (prReps || 0))) {
          prKg = kg;
          prReps = reps;
          prDate = s.date;
        }
        if (reps !== null && reps >= 1 && reps <= 15) {
          const rm = calcBrzycki1RM(kg, reps);
          if (rm !== null && (prRm1 === null || rm > prRm1)) prRm1 = rm;
        }
      }
    });
  });
  return prKg !== null ? { kg: prKg, reps: prReps, date: prDate, rm1: prRm1 } : null;
}

function fmtKgCompact(v) {
  const n = num(v);
  if (n === null) return "—";
  return Number.isInteger(n)
    ? String(n)
    : n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function createDefaultSetsForExercise(ex) {
  const count = Math.max(1, Number(ex.sets) || 3);
  const rawReps = String(ex.reps ?? "").trim();
  const isSingleNum = /^\d+$/.test(rawReps);
  const defaultReps = isSingleNum ? rawReps : "";
  const defaultKg = num(ex.pesoRef) !== null ? String(num(ex.pesoRef)) : "";
  return Array.from({ length: count }, () => ({
    kg: defaultKg,
    reps: defaultReps,
    done: false,
  }));
}

function getWorkoutGroupsSummary(workout) {
  const seen = [];
  (workout?.exercises || []).forEach((ex) => {
    const g = String(ex.group || "").trim();
    if (!g) return;
    const pretty = g.charAt(0).toUpperCase() + g.slice(1).toLowerCase();
    if (!seen.includes(pretty)) seen.push(pretty);
  });
  return seen.length ? seen.join(", ") : "Sem exercícios ainda";
}

function getLastCompletedWorkoutInfo(student) {
  let best = null;
  (student?.workouts || []).forEach((w, wIdx) => {
    (w.sessions || []).forEach((s) => {
      if (!s.completed) return;
      const stamp = s.completedAt || `${s.date || ""}T00:00:00`;
      if (!best || stamp > best.stamp) {
        best = { workout: w, workoutIdx: wIdx, session: s, stamp };
      }
    });
  });
  return best;
}

function getInProgressWorkoutInfo(student) {
  let best = null;
  (student?.workouts || []).forEach((w, wIdx) => {
    (w.sessions || []).forEach((s) => {
      if (s.completed) return;
      const stamp = s.startedAt || `${s.date || ""}T00:00:00`;
      if (!best || stamp > best.stamp) {
        best = { workout: w, workoutIdx: wIdx, session: s, stamp };
      }
    });
  });
  return best;
}

function getNextWorkoutInRotation(student) {
  const workouts = student?.workouts || [];
  if (!workouts.length) return null;
  const last = getLastCompletedWorkoutInfo(student);
  if (!last) return workouts[0];
  const nextIdx = (last.workoutIdx + 1) % workouts.length;
  return workouts[nextIdx];
}

function toLocalISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function summarizeSession(workout, session) {
  let totalVol = 0;
  let doneEx = 0;
  let skipCount = 0;
  (workout?.exercises || []).forEach((ex) => {
    if (session.skipped?.[ex.key]?.skipped) {
      skipCount += 1;
      return;
    }
    const st = computeExerciseLogStats(session.logs?.[ex.key] || []);
    totalVol += st.volume;
    if (st.maxKg !== null || st.doneSets > 0) doneEx += 1;
  });
  return { totalVol, doneEx, skipCount };
}

function getAllSessionsForStudent(student) {
  const items = [];
  (student?.workouts || []).forEach((w) => {
    (w.sessions || []).forEach((s) => {
      items.push({ workout: w, session: s });
    });
  });
  items.sort((a, b) => {
    const dc = String(b.session.date || "").localeCompare(String(a.session.date || ""));
    if (dc !== 0) return dc;
    const sa = a.session.completedAt || "";
    const sb = b.session.completedAt || "";
    return sb.localeCompare(sa);
  });
  return items;
}

function fmtDateWeekdayPT(iso) {
  if (!iso) return "";
  const parts = String(iso).split("-").map(Number);
  if (parts.length !== 3) return "";
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("pt-BR", { weekday: "long" });
}

function getWeekStripDays(student) {
  const labels = ["seg.", "ter.", "qua.", "qui.", "sex.", "sáb.", "dom."];
  const sessionsByDate = new Map();
  (student?.workouts || []).forEach((w) => {
    (w.sessions || []).forEach((s) => {
      if (!s.date) return;
      if (!sessionsByDate.has(s.date)) sessionsByDate.set(s.date, []);
      sessionsByDate.get(s.date).push({ workout: w, session: s });
    });
  });
  const now = new Date();
  const jsDay = now.getDay(); // 0=dom, 1=seg...
  const diffToMon = (jsDay + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon);
  const todayStr = toLocalISODate(now);
  return labels.map((label, i) => {
    const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const iso = toLocalISODate(dt);
    const daySessions = sessionsByDate.get(iso) || [];
    const done = daySessions.some((item) => Boolean(item.session.completed));
    const hasAny = daySessions.length > 0;
    return {
      label,
      dayNum: dt.getDate(),
      iso,
      isToday: iso === todayStr,
      done,
      hasAny,
      sessions: daySessions,
    };
  });
}

function fmtCompletedStamp(isoOrStamp, fallbackDate) {
  if (isoOrStamp && isoOrStamp.includes("T")) {
    const d = new Date(isoOrStamp);
    if (!Number.isNaN(d.getTime())) {
      const dm = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      return `${dm} às ${hm}`;
    }
  }
  return fallbackDate ? fmtDateShort(fallbackDate) : "";
}

function startNewSession(workout, copyPrev = true) {
  const student = getStudent();
  const existing = getInProgressWorkoutInfo(student);
  if (existing) {
    activeWorkoutId = existing.workout.id;
    activeSessionId = existing.session.id;
    sessionViewMode = "edit";
    workoutScreenPhase = "run";
    stopRestTimer();
    saveUiState();
    showToast(`Você já tem ${existing.workout.nome} em andamento. Retomando.`);
    renderTreino();
    return;
  }
  const logs = {};
  (workout.exercises || []).forEach((ex) => {
    const prevGlobal = copyPrev ? getLatestExerciseLog(student, ex.key, null) : null;
    if (prevGlobal && Array.isArray(prevGlobal.sets) && prevGlobal.sets.length) {
      logs[ex.key] = prevGlobal.sets.map((st) => ({
        kg: st.kg ?? "",
        reps: st.reps ?? "",
        done: false,
      }));
    } else {
      logs[ex.key] = createDefaultSetsForExercise(ex);
    }
  });
  const ses = {
    id: uid("ses"),
    date: toLocalISODate(new Date()),
    obs: "",
    completed: false,
    startedAt: new Date().toISOString(),
    completedAt: null,
    logs,
  };
  workout.sessions = workout.sessions || [];
  workout.sessions.push(ses);
  activeWorkoutId = workout.id;
  activeSessionId = ses.id;
  sessionViewMode = "edit";
  workoutScreenPhase = "run";
  focusExIdx = 0;
  stopRestTimer();
  saveUiState();
  saveState();
  showToast(copyPrev && prev ? `${workout.nome} iniciado com cargas da última!` : `${workout.nome} iniciado!`);
  renderTreino();
}

// =============================================================================
// HEADER & ABAS
// =============================================================================
function renderHeader() {
  const sel = document.getElementById("studentSelect");
  sel.innerHTML = state.students
    .map((s) => `<option value="${esc(s.id)}" ${s.id === state.activeStudentId ? "selected" : ""}>${esc(s.nome || "Sem nome")}</option>`)
    .join("");
}

function switchTab(tab) {
  activeTab = tab;
  saveUiState();
  if (tab !== "treino") {
    document.body.classList.remove("has-focus-footer", "is-workout-fullscreen");
  }
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${tab}`);
  });
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function renderActiveTab() {
  if (activeTab === "treino") renderTreino();
  else if (activeTab === "ficha") renderFicha();
  else if (activeTab === "progressao") renderProgressao();
}

function buildWorkoutPillsHtml(student, showAdd = true) {
  return `
    <div class="pill-group">
      ${student.workouts.map((w) => `
        <button type="button" class="pill-btn ${w.id === activeWorkoutId ? "active" : ""}" data-select-wk="${esc(w.id)}">${esc(w.nome)}</button>
      `).join("")}
      ${showAdd ? `<button type="button" class="btn btn-soft btn-sm" id="btnAddWorkout">+ Treino</button>` : ""}
    </div>
  `;
}

function wireWorkoutPills(panel, onRender) {
  const student = getStudent();
  panel.querySelectorAll("[data-select-wk]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutId = btn.dataset.selectWk;
      activeSessionId = null;
      selectedProgressExKey = null;
      saveUiState();
      onRender();
    });
  });
  const addBtn = panel.querySelector("#btnAddWorkout");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      const nextLetter = String.fromCharCode(65 + student.workouts.length);
      const nome = prompt("Nome do novo treino (ex.: Treino B, Superiores, Pernas):", `Treino ${nextLetter}`);
      if (!nome || !nome.trim()) return;
      const w = { id: uid("wk"), nome: nome.trim(), exercises: [], sessions: [] };
      student.workouts.push(w);
      activeWorkoutId = w.id;
      activeSessionId = null;
      saveUiState();
      saveState();
      onRender();
      showToast(`${w.nome} criado!`);
    });
  }
}

// =============================================================================
// ABA 1: REGISTRAR TREINO (FOCO MOBILE — SÉRIE POR SÉRIE)
// =============================================================================
function renderTreino() {
  const student = getStudent();
  const workout = ensureWorkout(student);
  const sessions = getSortedSessions(workout);
  const session = ensureSession(workout);
  const exercises = getAllExercisesForWorkout(student, workout);
  const panel = document.getElementById("panel-treino");

  const lastCompleted = getLastCompletedWorkoutInfo(student);
  const inProgressInfo = getInProgressWorkoutInfo(student);
  const nextWorkout = getNextWorkoutInRotation(student);
  const weekDays = getWeekStripDays(student);
  const rotationOptions = (student.workouts || []).map((w) => {
    const groupsTxt = getWorkoutGroupsSummary(w);
    return `<option value="${esc(w.id)}" ${nextWorkout && w.id === nextWorkout.id ? "selected" : ""}>${esc(w.nome)} — ${esc(groupsTxt)}</option>`;
  }).join("");

  const weekGoal = parseWeeklyGoal(student.frequencia);
  const doneDaysCount = weekDays.filter((d) => d.done).length;
  const weekGoalHtml = `
    <div class="week-goal-row">
      <span>Frequência da semana</span>
      <span class="week-goal-pill ${doneDaysCount >= weekGoal ? "met" : ""}">${doneDaysCount}/${weekGoal} treinos${doneDaysCount >= weekGoal ? " ✓" : ""}</span>
    </div>
  `;

  const weekStripHtml = `
    ${weekGoalHtml}
    <div class="week-strip" aria-label="Frequência da semana">
      ${weekDays.map((d) => {
        const isSelected = selectedWeekDayISO === d.iso;
        const classes = [
          "week-day",
          d.done ? "done" : "",
          !d.done && d.hasAny ? "has-session" : "",
          d.isToday ? "today" : "",
          isSelected ? "selected" : "",
        ].filter(Boolean).join(" ");
        return `
          <button type="button" class="${classes}" data-week-day="${d.iso}" aria-pressed="${isSelected ? "true" : "false"}" title="${d.hasAny ? `${fmtDateBR(d.iso)}: ver treino(s)` : `${fmtDateBR(d.iso)}: sem treino`}">
            <span class="wd-label">${d.label}</span>
            <span class="wd-circle">${d.done ? "✓" : d.dayNum}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;

  const selectedDayObj = selectedWeekDayISO ? weekDays.find((d) => d.iso === selectedWeekDayISO) : null;
  const weekDayDetailHtml = selectedDayObj ? `
    <div class="week-day-detail">
      <div class="wdd-head">
        <span><strong>${fmtDateBR(selectedDayObj.iso)}</strong> · ${esc(fmtDateWeekdayPT(selectedDayObj.iso))}</span>
        <button type="button" class="wdd-close" id="btnCloseWeekDayDetail" aria-label="Fechar">✕</button>
      </div>
      ${selectedDayObj.sessions.length ? selectedDayObj.sessions.map(({ workout: w, session: s }) => {
        const sum = summarizeSession(w, s);
        const isCurrent = session && w.id === activeWorkoutId && s.id === session.id;
        const actionsHtml = s.completed
          ? `
            <div class="wdd-actions">
              <button type="button" class="btn btn-soft btn-sm" data-wd-wk="${esc(w.id)}" data-wd-view="${esc(s.id)}">Visualizar</button>
              <button type="button" class="btn btn-primary btn-sm" data-wd-wk="${esc(w.id)}" data-wd-open="${esc(s.id)}">Editar</button>
            </div>
          `
          : `
            <div class="wdd-actions">
              <button type="button" class="btn btn-primary btn-sm" data-wd-wk="${esc(w.id)}" data-wd-open="${esc(s.id)}">${isCurrent ? "Aberta" : "Abrir"}</button>
            </div>
          `;
        return `
          <div class="wdd-item ${isCurrent ? "active" : ""}">
            <div class="wdd-info">
              <div class="wdd-title">
                <strong>${esc(w.nome)}</strong>
                ${s.completed
                  ? `<span class="badge badge-green">✓ Concluído</span>`
                  : `<span class="badge badge-blue">Em andamento</span>`}
                ${pseBadgeHtml(s.sessionPse)}
              </div>
              <div class="wdd-meta">${esc(getWorkoutGroupsSummary(w))} · ${sum.doneEx} ex. · ${fmt(sum.totalVol, 0)} kg</div>
            </div>
            ${actionsHtml}
          </div>
        `;
      }).join("") : `<div class="wdd-empty">Nenhum treino registrado neste dia.</div>`}
    </div>
  ` : "";

  const lastCompletedHtml = lastCompleted ? `
    <div class="last-done-row">
      <span class="last-done-badge">✓ Último concluído: <strong>${esc(lastCompleted.workout.nome)}</strong> · ${fmtCompletedStamp(lastCompleted.session.completedAt, lastCompleted.session.date)}</span>
      <div class="last-done-actions">
        <button type="button" class="btn btn-soft btn-sm" id="btnViewLastDone">Visualizar</button>
        <button type="button" class="btn btn-soft btn-sm" id="btnEditLastDone">Editar</button>
      </div>
    </div>
  ` : "";

  const totalHistCount = getAllSessionsForStudent(student).length;

  let rotationActionHtml = "";
  if (inProgressInfo) {
    const ipW = inProgressInfo.workout;
    const ipS = inProgressInfo.session;
    const ipSum = summarizeSession(ipW, ipS);
    const ipTotalEx = (ipW.exercises || []).length;
    const ipGroups = getWorkoutGroupsSummary(ipW);
    rotationActionHtml = `
      <div class="rotation-inprogress">
        <div class="ip-head">
          <div class="ip-kicker"><span class="ip-dot"></span>Treino em andamento</div>
          <span class="ip-clock" id="homeInProgressClock">--:--</span>
        </div>
        <div class="ip-title">${esc(ipW.nome)}</div>
        <div class="ip-meta">${esc(ipGroups)}${ipTotalEx ? ` · ${ipSum.doneEx}/${ipTotalEx} ex.` : ""} · ${fmtDateBR(ipS.date)}</div>
        <button type="button" class="btn btn-primary rotation-resume-btn" id="btnResumeInProgress">Acessar treino em andamento</button>
        <button type="button" class="btn btn-soft rotation-hist-btn" id="btnOpenHistory">📋 Histórico${totalHistCount ? ` (${totalHistCount})` : ""}</button>
      </div>
    `;
  } else {
    rotationActionHtml = `
      <div class="rotation-body">
        <div class="rotation-info">
          <div class="rotation-kicker">Próxima sessão na sequência (${(student.workouts || []).map((w) => esc(w.nome.replace(/^Treino\s+/i, ""))).join(" → ")})</div>
          <select id="nextWorkoutSelect" class="rotation-select" aria-label="Escolher próximo treino">${rotationOptions}</select>
        </div>
        <button type="button" class="btn btn-primary rotation-start-btn" id="btnStartNextWorkout">▶ Iniciar treino</button>
        <button type="button" class="btn btn-soft rotation-hist-btn" id="btnOpenHistory">📋 Histórico${totalHistCount ? ` (${totalHistCount})` : ""}</button>
      </div>
    `;
  }

  const rotationCardHtml = `
    <div class="rotation-card">
      ${weekStripHtml}
      ${weekDayDetailHtml}
      ${rotationActionHtml}
      ${lastCompletedHtml}
    </div>
  `;

  if (!exercises.length) {
    document.body.classList.remove("has-focus-footer", "is-workout-fullscreen");
    panel.innerHTML = `${rotationCardHtml}`;
    wireRotationCard(panel, student, lastCompleted, inProgressInfo);
    if (inProgressInfo) startSessionClock(inProgressInfo.session);
    else stopSessionClock();
    return;
  }

  // Modo somente leitura (Visualizar treino finalizado sem risco de edição)
  if (session && sessionViewMode === "view") {
    document.body.classList.remove("has-focus-footer", "is-workout-fullscreen");
    stopRestTimer();
    const sum = summarizeSession(workout, session);
    const durMin = getSessionDurationMinutes(session);
    const sPseNum = num(session.sessionPse);
    const exSummaryHtml = exercises.map((ex) => {
      const sk = session.skipped?.[ex.key];
      if (sk?.skipped) {
        return `
          <div class="ro-ex-item is-skipped">
            <div class="ro-ex-head">
              <strong>${esc(ex.nome)}</strong>
              <span class="badge badge-amber">⏭ Pulado</span>
            </div>
            ${sk.reason ? `<div class="ro-ex-note">${esc(sk.reason)}</div>` : ""}
          </div>
        `;
      }
      const sets = session.logs?.[ex.key] || [];
      const st = computeExerciseLogStats(sets);
      const rirVal = session.rir?.[ex.key];
      const setsList = sets
        .filter((s) => num(s.kg) !== null || num(s.reps) !== null)
        .map((s, i) => `<span class="ro-set-chip ${s.done ? "done" : ""}">S${i + 1}: <strong>${esc(s.reps || "0")}×${fmtKgCompact(s.kg)}kg</strong>${s.done ? " ✓" : ""}</span>`)
        .join("");
      return `
        <div class="ro-ex-item">
          <div class="ro-ex-head">
            <div>
              <span class="ro-ex-group">${esc(ex.group)}</span>
              <strong>${esc(ex.nome)}</strong>
            </div>
            ${rirVal ? `<span class="badge badge-blue">RIR ${esc(rirVal)}</span>` : ""}
          </div>
          <div class="ro-sets-row">${setsList || `<span class="ro-ex-note">Sem séries registradas.</span>`}</div>
          <div class="ro-ex-meta">
            <span>Máx.: <strong>${st.maxKg !== null ? fmtKgCompact(st.maxKg) + " kg" : "—"}</strong></span>
            <span>Vol.: <strong>${fmt(st.volume, 0)} kg</strong></span>
            <span>1RM est.: <strong>${st.bestRm1 ? fmt(st.bestRm1, 1) + " kg" : "—"}</strong></span>
          </div>
        </div>
      `;
    }).join("");

    panel.innerHTML = `
      ${rotationCardHtml}
      <div class="card readonly-session-card">
        <div class="card-header slate ro-card-head">
          <div>
            <strong>${esc(workout.nome)}</strong>
            <span class="ro-date"> · ${fmtDateBR(session.date)}</span>
            ${session.completed ? `<span class="badge badge-green" style="margin-left:6px">✓ Concluído</span>` : `<span class="badge badge-blue" style="margin-left:6px">Em andamento</span>`}
          </div>
          <div class="ro-head-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btnSwitchToEdit">Editar</button>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseSessionView">Fechar</button>
          </div>
        </div>
        <div class="card-body">
          <div class="ro-summary-bar">
            <span>Exercícios: <strong>${sum.doneEx}</strong></span>
            ${sum.skipCount ? `<span>Pulados: <strong>${sum.skipCount}</strong></span>` : ""}
            <span>Volume total: <strong>${fmt(sum.totalVol, 0)} kg</strong></span>
            ${durMin ? `<span>Duração: <strong>${durMin} min</strong></span>` : ""}
            ${sPseNum !== null ? `<span>sPSE: <strong>${sPseNum}</strong>${durMin ? ` (${durMin * sPseNum} UA)` : ""}</span>` : ""}
          </div>
          <div class="ro-ex-list">${exSummaryHtml}</div>
          ${session.obs ? `<div class="ro-obs-box"><strong>Observações:</strong> ${esc(session.obs)}</div>` : ""}
        </div>
      </div>
    `;
    wireRotationCard(panel, student, lastCompleted, inProgressInfo);
    if (inProgressInfo) startSessionClock(inProgressInfo.session);
    const btnSwitchEdit = panel.querySelector("#btnSwitchToEdit");
    if (btnSwitchEdit) {
      btnSwitchEdit.addEventListener("click", () => {
        sessionViewMode = "edit";
        focusExIdx = 0;
        renderTreino();
      });
    }
    const btnCloseView = panel.querySelector("#btnCloseSessionView");
    if (btnCloseView) {
      btnCloseView.addEventListener("click", () => {
        activeSessionId = null;
        sessionViewMode = "edit";
        saveUiState();
        renderTreino();
      });
    }
    return;
  }

  // Quando não há sessão aberta, exibe só a Home limpa (calendário + iniciar treino)
  if (!session) {
    document.body.classList.remove("has-focus-footer", "is-workout-fullscreen");
    workoutScreenPhase = "run";
    panel.innerHTML = `${rotationCardHtml}`;
    wireRotationCard(panel, student, lastCompleted, inProgressInfo);
    if (inProgressInfo) startSessionClock(inProgressInfo.session);
    else stopSessionClock();
    return;
  }

  // Tela limpa de encerramento ("Treino completo!")
  if (workoutScreenPhase === "finish") {
    document.body.classList.add("is-workout-fullscreen");
    document.body.classList.remove("has-focus-footer");
    stopRestTimer();
    renderFinishScreen(panel, student, workout, session, exercises);
    return;
  }

  // Tela cheia dedicada de execução (carrossel horizontal + barra superior enxuta + rodapé fixo)
  document.body.classList.add("is-workout-fullscreen", "has-focus-footer");
  session.skipped = session.skipped || {};
  session.pse = session.pse || {};
  session.rir = session.rir || {};

  if (focusExIdx < 0) focusExIdx = 0;
  if (focusExIdx >= exercises.length) focusExIdx = exercises.length - 1;

  const restTimerBarHtml = `
    <div class="focus-rest-wrap">
      <div class="rest-timer-bar" id="restTimerBar" ${restTimer.active ? "" : "hidden"}>
        <div class="rest-timer-content">
          <div class="rest-timer-label">
            <span>Descanso</span>
            <span class="rest-timer-time" id="restTimerTime">${fmtMMSS(restTimer.remaining)}</span>
          </div>
          <div class="rest-timer-actions">
            <button type="button" class="rest-timer-btn" id="btnRestMinus15">-15s</button>
            <button type="button" class="rest-timer-btn" id="btnRestPlus30">+30s</button>
            <button type="button" class="rest-timer-dismiss" id="btnRestSkip">Pular</button>
          </div>
        </div>
        <div class="rest-timer-progress" id="restTimerProgress" style="width:${restTimer.total > 0 ? Math.round((restTimer.remaining / restTimer.total) * 100) : 0}%"></div>
      </div>
    </div>
  `;

  const slidesHtml = exercises.map((ex, exIdx) => {
    if (!session.logs[ex.key]) {
      session.logs[ex.key] = createDefaultSetsForExercise(ex);
    }

    const skipInfo = session.skipped[ex.key];
    const isSkipped = Boolean(skipInfo && skipInfo.skipped);
    const exRir = session.rir[ex.key] ?? "";
    const sets = session.logs[ex.key];
    const stats = computeExerciseLogStats(sets);
    const prev = getPreviousSessionLog(workout, session, ex.key);
    const pr = getExercisePersonalRecord(workout, ex.key);

    let deltaBadge = "";
    if (!isSkipped && prev && stats.maxKg !== null && prev.stats.maxKg !== null) {
      if (stats.bestRm1 && prev.stats.bestRm1 && stats.bestRm1 > prev.stats.bestRm1 + 0.1) {
        deltaBadge = `<span class="badge badge-green">▲ e1RM</span>`;
      } else if (stats.volume > prev.stats.volume && stats.volume > 0) {
        deltaBadge = `<span class="badge badge-green">▲ Volume</span>`;
      } else if (stats.maxKg > prev.stats.maxKg) {
        deltaBadge = `<span class="badge badge-green">▲ Carga</span>`;
      } else if (stats.volume === prev.stats.volume && stats.volume > 0) {
        deltaBadge = `<span class="badge badge-blue">= Mantido</span>`;
      }
    }

    const prBadgeHtml = pr
      ? `<span class="pr-pill">★ PR: ${fmtKgCompact(pr.kg)} kg${pr.reps ? ` × ${pr.reps}` : ""}</span>`
      : `<span class="pr-pill pr-empty">★ Sem recorde ainda</span>`;

    if (isSkipped) {
      return `
        <div class="focus-slide" data-slide-idx="${exIdx}">
          <article class="ex-card ex-card-v2 focus-card is-skipped" data-ex-card="${esc(ex.key)}">
            <div class="ex-v2-head">
              <div class="ex-v2-top">
                <div class="ex-v2-group">
                  ${ex.ordem ? `<span class="ex-order">${esc(ex.ordem)}</span>` : ""}
                  <span class="ex-group-label">${esc(ex.group)}</span>
                </div>
                <span class="badge badge-amber">⏭ Pulado</span>
                <button type="button" class="skip-btn active" data-toggle-skip="${esc(ex.key)}">Desfazer pulo</button>
              </div>
              <h3 class="ex-v2-name" style="margin-bottom:4px;opacity:0.75">${esc(ex.nome)}</h3>
            </div>
            <div class="skipped-box">
              <input type="text" data-skip-reason="${esc(ex.key)}" value="${esc(skipInfo.reason || "")}" placeholder="Motivo (opcional): máquina ocupada, desconforto, tempo...">
            </div>
            <button type="button" class="ex-history-btn" data-view-prog="${esc(ex.key)}">
              <span aria-hidden="true">↻</span>
              <span>HISTÓRICO DA ATIVIDADE</span>
            </button>
          </article>
        </div>
      `;
    }

    const metaParts = [
      `Alvo: <strong>${esc(ex.sets || 3)} × ${esc(ex.reps || "—")}</strong>`,
      student.pausa ? `Pausa: <strong>${esc(student.pausa)}</strong>` : "",
      student.velocidade ? `Cadência: <strong>${esc(student.velocidade)}</strong>` : "",
      ex.obs ? `Obs.: <strong>${esc(ex.obs)}</strong>` : "",
    ].filter(Boolean).join(" · ");

    const prevFromOther = prev && prev.workoutId && prev.workoutId !== workout.id && prev.workoutName;
    const prevDateLabel = prev
      ? `Último (${prevFromOther ? `${esc(prev.workoutName)} · ` : ""}${fmtDateShort(prev.date)})`
      : "Último treino";

    const setsRows = sets.map((st, idx) => {
      const prevSet = prev?.sets?.[idx];
      const prevHasData = prevSet && (num(prevSet.reps) !== null || num(prevSet.kg) !== null);
      const prevRepsText = prevHasData && prevSet.reps !== "" && prevSet.reps !== null && prevSet.reps !== undefined
        ? String(prevSet.reps)
        : "—";
      const prevKgText = prevHasData && num(prevSet.kg) !== null
        ? `${fmtKgCompact(prevSet.kg)} kg`
        : "—";
      const prevCellHtml = prevHasData
        ? `<button type="button" class="prev-set-btn" data-copy-prev="1" data-prev-reps="${esc(prevSet.reps ?? "")}" data-prev-kg="${esc(prevSet.kg ?? "")}" title="Toque para copiar para esta série">${esc(prevRepsText)}×${esc(prevKgText)}</button>`
        : `<span class="prev-set-empty">—</span>`;

      return `
        <div class="set-row ${st.done ? "done" : ""}" data-ex-key="${esc(ex.key)}" data-set-idx="${idx}">
          <div class="set-label">${idx + 1}</div>
          <input type="number" class="set-pill-input" inputmode="numeric" step="1" min="0" data-field="reps" value="${esc(st.reps)}" placeholder="${esc(ex.reps || "reps")}" aria-label="Repetições série ${idx + 1}">
          <span class="set-mult" aria-hidden="true">×</span>
          <input type="number" class="set-pill-input" inputmode="decimal" step="0.5" min="0" data-field="kg" value="${esc(st.kg)}" placeholder="kg" aria-label="Carga série ${idx + 1}">
          <div class="set-prev-col">${prevCellHtml}</div>
          <button type="button" class="set-check" data-action="toggle-done" title="Marcar série concluída" aria-label="Marcar série ${idx + 1} concluída">${st.done ? "✓" : ""}</button>
        </div>
      `;
    }).join("");

    const rirPillsHtml = RIR_OPTIONS.map((o) => `
      <button type="button" class="rir-pill ${String(exRir) === o.v ? "active" : ""}" data-ex-rir="${esc(ex.key)}" data-rir-val="${o.v}">${o.label}</button>
    `).join("");

    return `
      <div class="focus-slide" data-slide-idx="${exIdx}">
        <article class="ex-card ex-card-v2 focus-card" data-ex-card="${esc(ex.key)}">
          <div class="ex-v2-head">
            <div class="ex-v2-top">
              <div class="ex-v2-group">
                ${ex.ordem ? `<span class="ex-order">${esc(ex.ordem)}</span>` : ""}
                <span class="ex-group-label">${esc(ex.group)}</span>
              </div>
              ${deltaBadge}
              <button type="button" class="skip-btn" data-toggle-skip="${esc(ex.key)}" title="Pular este exercício nesta sessão">⏭ Pular</button>
            </div>
            <h3 class="ex-v2-name">${esc(ex.nome)}</h3>
            <div class="ex-v2-pr-wrap">${prBadgeHtml}</div>
            <div class="ex-v2-meta">${metaParts}</div>
          </div>

          <div class="ex-body">
            <div class="sets-header">
              <span></span>
              <span>Reps</span>
              <span></span>
              <span>Carga (kg)</span>
              <span>${esc(prevDateLabel)}</span>
              <span></span>
            </div>
            <div class="sets-table">${setsRows}</div>

            <div class="rir-row">
              <span class="rir-label">RIR (opcional):</span>
              <div class="rir-pills">${rirPillsHtml}</div>
            </div>

            <div class="ex-footer">
              <div class="ex-stats" id="stats-${esc(ex.key)}">
                <span>Vol.: <strong>${fmt(stats.volume, 0)} kg</strong></span>
                <span>1RM est.: <strong>${stats.bestRm1 ? fmt(stats.bestRm1, 1) + " kg" : "—"}</strong></span>
                <span>Feitas: <strong>${stats.doneSets}/${sets.length}</strong></span>
              </div>
              <div class="ex-set-actions">
                <button type="button" class="btn btn-soft btn-sm" data-add-set="${esc(ex.key)}">+ Série</button>
                <button type="button" class="btn btn-soft btn-sm" data-rem-set="${esc(ex.key)}">− Série</button>
              </div>
            </div>
          </div>

          <button type="button" class="ex-history-btn" data-view-prog="${esc(ex.key)}">
            <span aria-hidden="true">↻</span>
            <span>HISTÓRICO DA ATIVIDADE</span>
          </button>
        </article>
      </div>
    `;
  }).join("");

  const curNextEx = focusExIdx < exercises.length - 1 ? exercises[focusExIdx + 1] : null;
  const segmentsHtml = exercises.map((item, i) => {
    const sk = Boolean(session.skipped?.[item.key]?.skipped);
    const itemSets = session.logs?.[item.key] || [];
    const itemDone = itemSets.some((st) => st.done);
    const cls = [
      "focus-seg",
      i === focusExIdx ? "current" : "",
      sk ? "skipped" : itemDone ? "done" : "",
    ].filter(Boolean).join(" ");
    return `<button type="button" class="${cls}" data-jump-ex="${i}" title="${esc(item.nome)}" aria-label="Ir para ${esc(item.nome)}"></button>`;
  }).join("");

  const topbarHtml = `
    <header class="focus-topbar">
      <div class="focus-topbar-left">
        <button type="button" class="focus-icon-btn" id="btnCloseActiveSession" title="Voltar (mantém em andamento)" aria-label="Voltar">←</button>
        <div class="focus-topbar-title">
          <strong>${esc(workout.nome)}</strong>
          <span>${esc(student.nome || "Aluno")} · ${session.completed ? "Editando concluído" : "Em andamento"}</span>
        </div>
      </div>
      <div class="focus-topbar-right">
        <button type="button" class="focus-finish-pill" id="btnOpenFinishScreen">✓ Encerrar</button>
        <div class="focus-menu-wrap">
          <button type="button" class="focus-icon-btn" id="btnFocusMenu" title="Mais opções" aria-label="Mais opções" aria-expanded="false">⋮</button>
          <div class="focus-menu-dropdown" id="focusMenuDropdown" hidden>
            <div class="focus-menu-date">
              <label for="sessionDateInput">Data da sessão</label>
              <input type="date" id="sessionDateInput" value="${esc(session.date || todayISO())}">
            </div>
            ${session.completed ? `<button type="button" class="focus-menu-item" id="btnSwitchToView">👁 Visualizar (somente leitura)</button>` : ""}
            <button type="button" class="focus-menu-item" id="btnMinimizeWorkout">↩ Minimizar treino</button>
            <button type="button" class="focus-menu-item danger" id="btnDelSession">🗑 Cancelar / Excluir treino</button>
          </div>
        </div>
      </div>
    </header>
  `;

  const focusFooterHtml = `
    <footer class="focus-footer" aria-label="Controles do exercício atual">
      <div class="focus-footer-inner">
        <div class="focus-progress-top">
          <span id="focusFooterMeta">${esc(workout.nome)}${curNextEx ? ` · Próx.: <strong>${esc(curNextEx.nome)}</strong>` : " · Último exercício"}</span>
          <span class="focus-clock" id="focusClock">00:00</span>
        </div>
        <div class="focus-segments" id="focusSegments">${segmentsHtml}</div>
        <div class="focus-footer-actions">
          <button type="button" class="focus-btn-skip" id="btnFocusSkip">✕ Pular</button>
          <button type="button" class="focus-btn-complete" id="btnFocusComplete">${curNextEx ? "✓ Completar atividade" : "✓ Encerrar treino"}</button>
        </div>
      </div>
    </footer>
  `;

  panel.innerHTML = `
    ${topbarHtml}
    ${restTimerBarHtml}
    <div class="focus-counter-row">
      <span class="focus-counter" id="focusCounterText">Atividade ${focusExIdx + 1} de ${exercises.length}</span>
      <span style="font-size:0.72rem;color:var(--text-light)">Deslize pro lado</span>
    </div>
    <div class="focus-carousel" id="focusCarousel">${slidesHtml}</div>
    ${focusFooterHtml}
  `;

  startSessionClock(session);

  // Posiciona o carrossel no exercício atual sem animação no render inicial
  const carouselEl = panel.querySelector("#focusCarousel");
  const syncFocusIndicator = () => {
    const counterEl = panel.querySelector("#focusCounterText");
    const metaEl = panel.querySelector("#focusFooterMeta");
    const completeBtn = panel.querySelector("#btnFocusComplete");
    const nextItem = focusExIdx < exercises.length - 1 ? exercises[focusExIdx + 1] : null;
    if (counterEl) counterEl.textContent = `Atividade ${focusExIdx + 1} de ${exercises.length}`;
    if (metaEl) {
      metaEl.innerHTML = `${esc(workout.nome)}${nextItem ? ` · Próx.: <strong>${esc(nextItem.nome)}</strong>` : " · Último exercício"}`;
    }
    if (completeBtn) {
      completeBtn.textContent = nextItem ? "✓ Completar atividade" : "✓ Encerrar treino";
    }
    panel.querySelectorAll("[data-jump-ex]").forEach((seg, i) => {
      seg.classList.toggle("current", i === focusExIdx);
    });
  };
  const scrollToFocusSlide = (idx, smooth = true) => {
    if (!carouselEl) return;
    const clamped = Math.max(0, Math.min(exercises.length - 1, idx));
    focusExIdx = clamped;
    const slide = carouselEl.querySelector(`[data-slide-idx="${clamped}"]`);
    if (slide) {
      const targetLeft = slide.offsetLeft - (carouselEl.clientWidth - slide.clientWidth) / 2;
      carouselEl.scrollTo({ left: Math.max(0, targetLeft), behavior: smooth ? "smooth" : "auto" });
    }
    syncFocusIndicator();
  };
  requestAnimationFrame(() => scrollToFocusSlide(focusExIdx, false));

  // Atualiza índice ao deslizar no carrossel (sem re-renderizar o DOM)
  if (carouselEl && exercises.length > 1) {
    let scrollTimer = null;
    carouselEl.addEventListener("scroll", () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const center = carouselEl.scrollLeft + carouselEl.clientWidth / 2;
        let bestIdx = focusExIdx;
        let bestDist = Infinity;
        carouselEl.querySelectorAll(".focus-slide").forEach((sl) => {
          const slCenter = sl.offsetLeft + sl.clientWidth / 2;
          const dist = Math.abs(slCenter - center);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = Number(sl.dataset.slideIdx) || 0;
          }
        });
        if (bestIdx !== focusExIdx) {
          focusExIdx = bestIdx;
          syncFocusIndicator();
        }
      }, 90);
    }, { passive: true });
  }

  // Menu ⋮ da topbar
  const btnMenu = panel.querySelector("#btnFocusMenu");
  const menuDrop = panel.querySelector("#focusMenuDropdown");
  if (btnMenu && menuDrop) {
    btnMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = menuDrop.hidden;
      menuDrop.hidden = !willOpen;
      btnMenu.setAttribute("aria-expanded", String(willOpen));
    });
    panel.addEventListener("click", (e) => {
      if (!menuDrop.hidden && !e.target.closest(".focus-menu-wrap")) {
        menuDrop.hidden = true;
        btnMenu.setAttribute("aria-expanded", "false");
      }
    });
  }

  const closeToHome = () => {
    activeSessionId = null;
    sessionViewMode = "edit";
    workoutScreenPhase = "run";
    stopRestTimer();
    saveUiState();
    renderTreino();
  };

  const btnCloseActive = panel.querySelector("#btnCloseActiveSession");
  if (btnCloseActive) btnCloseActive.addEventListener("click", closeToHome);
  const btnMin = panel.querySelector("#btnMinimizeWorkout");
  if (btnMin) btnMin.addEventListener("click", closeToHome);

  const btnOpenFinish = panel.querySelector("#btnOpenFinishScreen");
  if (btnOpenFinish) {
    btnOpenFinish.addEventListener("click", () => {
      workoutScreenPhase = "finish";
      stopRestTimer();
      renderTreino();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }

  const btnSwitchToView = panel.querySelector("#btnSwitchToView");
  if (btnSwitchToView && session) {
    btnSwitchToView.addEventListener("click", () => {
      sessionViewMode = "view";
      workoutScreenPhase = "run";
      stopRestTimer();
      renderTreino();
    });
  }

  panel.querySelectorAll("[data-jump-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIdx = Number(btn.dataset.jumpEx) || 0;
      scrollToFocusSlide(targetIdx, true);
    });
  });

  // Botões do timer único de descanso
  const btnRestMinus = panel.querySelector("#btnRestMinus15");
  if (btnRestMinus) btnRestMinus.addEventListener("click", () => adjustRestTimer(-15));
  const btnRestPlus = panel.querySelector("#btnRestPlus30");
  if (btnRestPlus) btnRestPlus.addEventListener("click", () => adjustRestTimer(30));
  const btnRestSkip = panel.querySelector("#btnRestSkip");
  if (btnRestSkip) btnRestSkip.addEventListener("click", () => stopRestTimer());

  // RIR opcional por exercício
  panel.querySelectorAll("[data-ex-rir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!session) return;
      const exKey = btn.dataset.exRir;
      const val = btn.dataset.rirVal;
      session.rir = session.rir || {};
      session.rir[exKey] = session.rir[exKey] === val ? "" : val;
      saveState();
      panel.querySelectorAll(`[data-ex-rir="${CSS.escape(exKey)}"]`).forEach((b) => {
        b.classList.toggle("active", session.rir[exKey] === b.dataset.rirVal);
      });
    });
  });

  // Rodapé fixo: Pular e Completar atividade
  const btnFocusSkip = panel.querySelector("#btnFocusSkip");
  if (btnFocusSkip && session) {
    btnFocusSkip.addEventListener("click", () => {
      const ex = exercises[focusExIdx];
      if (!ex) return;
      session.skipped = session.skipped || {};
      session.skipped[ex.key] = { skipped: true, reason: session.skipped[ex.key]?.reason || "" };
      saveState();
      showToast(`${ex.nome} pulado.`);
      if (focusExIdx < exercises.length - 1) focusExIdx += 1;
      renderTreino();
    });
  }
  const btnFocusComplete = panel.querySelector("#btnFocusComplete");
  if (btnFocusComplete && session) {
    btnFocusComplete.addEventListener("click", () => {
      const ex = exercises[focusExIdx];
      const nextEx = focusExIdx < exercises.length - 1 ? exercises[focusExIdx + 1] : null;
      if (!ex) return;
      openExFeedbackModal(student, workout, session, ex, nextEx);
    });
  }

  const sessionPseSel = panel.querySelector("#sessionPseSelect");
  if (sessionPseSel && session) {
    sessionPseSel.addEventListener("change", () => {
      session.sessionPse = sessionPseSel.value;
      const b = document.getElementById("sessionPseBadge");
      if (b) b.innerHTML = pseBadgeHtml(session.sessionPse);
      saveState();
    });
  }

  panel.querySelectorAll("[data-toggle-skip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!session) return;
      const exKey = btn.dataset.toggleSkip;
      session.skipped = session.skipped || {};
      if (session.skipped[exKey]?.skipped) {
        delete session.skipped[exKey];
        showToast("Exercício reativado.");
      } else {
        session.skipped[exKey] = { skipped: true, reason: "" };
        showToast("Exercício marcado como pulado.");
      }
      saveState();
      renderTreino();
    });
  });

  panel.querySelectorAll("[data-skip-reason]").forEach((inp) => {
    inp.addEventListener("input", () => {
      if (!session) return;
      const exKey = inp.dataset.skipReason;
      session.skipped = session.skipped || {};
      session.skipped[exKey] = { skipped: true, reason: inp.value };
      saveState();
    });
  });

  panel.querySelectorAll("[data-ex-pse]").forEach((sel) => {
    sel.addEventListener("change", () => {
      if (!session) return;
      const exKey = sel.dataset.exPse;
      session.pse = session.pse || {};
      session.pse[exKey] = sel.value;
      const b = document.getElementById(`pse-badge-${exKey}`);
      if (b) b.innerHTML = pseBadgeHtml(sel.value);
      saveState();
    });
  });

  const btnComplete = panel.querySelector("#btnCompleteSession");
  if (btnComplete && session) {
    btnComplete.addEventListener("click", () => {
      session.completed = true;
      session.completedAt = new Date().toISOString();
      const next = getNextWorkoutInRotation(student);
      saveState({ immediate: true });
      showToast(
        next && next.id !== workout.id
          ? `${workout.nome} concluído! Próxima sessão: ${next.nome}`
          : `${workout.nome} concluído!`
      );
      renderTreino();
    });
  }

  const btnReopen = panel.querySelector("#btnReopenSession");
  if (btnReopen && session) {
    btnReopen.addEventListener("click", () => {
      session.completed = false;
      session.completedAt = null;
      saveState({ immediate: true });
      renderTreino();
    });
  }

  const btnGoNextAfter = panel.querySelector("#btnGoNextAfterDone");
  if (btnGoNextAfter && nextWorkout) {
    btnGoNextAfter.addEventListener("click", () => {
      startNewSession(nextWorkout, (nextWorkout.sessions || []).length > 0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const btnStartFirst = panel.querySelector("#btnStartFirstSession");
  if (btnStartFirst) {
    btnStartFirst.addEventListener("click", () => startNewSession(workout, false));
  }

  const btnNewSession = panel.querySelector("#btnNewSession");
  if (btnNewSession) {
    btnNewSession.addEventListener("click", () => {
      const hasPrev = (workout.sessions || []).length > 0;
      startNewSession(workout, hasPrev);
    });
  }

  const sessionSel = panel.querySelector("#sessionSelect");
  if (sessionSel) {
    sessionSel.addEventListener("change", () => {
      activeSessionId = sessionSel.value;
      saveUiState();
      renderTreino();
    });
  }

  const dateInput = panel.querySelector("#sessionDateInput");
  if (dateInput && session) {
    dateInput.addEventListener("change", () => {
      session.date = dateInput.value;
      saveState();
      renderTreino();
    });
  }

  const delSessionBtn = panel.querySelector("#btnDelSession");
  if (delSessionBtn && session) {
    delSessionBtn.addEventListener("click", () => {
      const isInProgress = !session.completed;
      const confirmMsg = isInProgress
        ? `Cancelar e excluir o treino em andamento (${workout.nome})?`
        : `Excluir a sessão concluída de ${fmtDateBR(session.date)}?`;
      if (!confirm(confirmMsg)) return;

      workout.sessions = workout.sessions.filter((s) => s.id !== session.id);

      let removedExtra = 0;
      if (isInProgress) {
        let otherCount = 0;
        (student.workouts || []).forEach((w) => {
          otherCount += (w.sessions || []).filter((s) => !s.completed).length;
        });
        if (otherCount > 0) {
          const cleanAll = confirm(
            `Também existem ${otherCount} treino(s) antigo(s) em andamento abertos. Cancelar e remover todos eles agora? (Treinos concluídos não são apagados.)`
          );
          if (cleanAll) {
            (student.workouts || []).forEach((w) => {
              const before = (w.sessions || []).length;
              w.sessions = (w.sessions || []).filter((s) => s.completed);
              removedExtra += before - w.sessions.length;
            });
          }
        }
      }

      activeSessionId = null;
      sessionViewMode = "edit";
      workoutScreenPhase = "run";
      stopRestTimer();
      stopSessionClock();
      saveUiState();
      saveState({ immediate: true });
      renderTreino();
      window.scrollTo({ top: 0, behavior: "auto" });
      showToast(
        removedExtra > 0
          ? `Treino cancelado (${1 + removedExtra} em andamento removidos).`
          : isInProgress
            ? "Treino cancelado."
            : "Sessão excluída."
      );
    });
  }

  const obsInput = panel.querySelector("#sessionObsInput");
  if (obsInput && session) {
    obsInput.addEventListener("input", () => {
      session.obs = obsInput.value;
      saveState();
    });
  }

  // Inputs de carga e repetições por série
  panel.querySelectorAll(".set-row").forEach((row) => {
    const exKey = row.dataset.exKey;
    const idx = Number(row.dataset.setIdx);
    row.querySelectorAll("input[data-field]").forEach((inp) => {
      if (inp.dataset.field === "reps") {
        inp.addEventListener("focus", () => {
          inp.dataset.prevVal = inp.value;
          inp.dataset.prevPlaceholder = inp.placeholder;
          if (inp.value !== "") {
            inp.placeholder = inp.value;
            inp.value = "";
          }
        });
        inp.addEventListener("blur", () => {
          if (inp.value === "" && inp.dataset.prevVal) {
            inp.value = inp.dataset.prevVal;
          }
          if (inp.dataset.prevPlaceholder !== undefined) {
            inp.placeholder = inp.dataset.prevPlaceholder;
          }
        });
      }
      inp.addEventListener("input", () => {
        if (!session.logs[exKey] || !session.logs[exKey][idx]) return;
        session.logs[exKey][idx][inp.dataset.field] = inp.value;
        saveState();
        updateExerciseStatsInline(session, exKey);
      });
    });
    const chk = row.querySelector("[data-action='toggle-done']");
    if (chk) {
      chk.addEventListener("click", () => {
        const st = session.logs[exKey][idx];
        st.done = !st.done;
        row.classList.toggle("done", st.done);
        chk.textContent = st.done ? "✓" : "";
        saveState();
        updateExerciseStatsInline(session, exKey);
        const exIdxSeg = exercises.findIndex((item) => item.key === exKey);
        if (exIdxSeg >= 0) {
          const segBtn = panel.querySelector(`[data-jump-ex="${exIdxSeg}"]`);
          if (segBtn) {
            const anyDone = (session.logs[exKey] || []).some((s) => s.done);
            segBtn.classList.toggle("done", anyDone && !session.skipped?.[exKey]?.skipped);
          }
        }
        if (st.done) {
          const exObj = exercises.find((item) => item.key === exKey);
          const restSec = parseRestSeconds(student.pausa, exObj);
          startRestTimer(restSec, exObj?.nome || "");
        }
      });
    }
    const copyPrevBtn = row.querySelector("[data-copy-prev]");
    if (copyPrevBtn) {
      copyPrevBtn.addEventListener("click", () => {
        const st = session.logs[exKey][idx];
        const prevReps = copyPrevBtn.dataset.prevReps ?? "";
        const prevKg = copyPrevBtn.dataset.prevKg ?? "";
        st.reps = prevReps;
        st.kg = prevKg;
        const repsInp = row.querySelector("input[data-field='reps']");
        const kgInp = row.querySelector("input[data-field='kg']");
        if (repsInp) repsInp.value = prevReps;
        if (kgInp) kgInp.value = prevKg;
        saveState();
        updateExerciseStatsInline(session, exKey);
        showToast("Valores do último treino copiados!");
      });
    }
  });

  panel.querySelectorAll("[data-add-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const exKey = btn.dataset.addSet;
      const arr = session.logs[exKey];
      const last = arr[arr.length - 1] || { kg: "", reps: "" };
      arr.push({ kg: last.kg, reps: last.reps, done: false });
      saveState();
      renderTreino();
    });
  });

  panel.querySelectorAll("[data-rem-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const exKey = btn.dataset.remSet;
      const arr = session.logs[exKey];
      if (arr.length <= 1) return;
      arr.pop();
      saveState();
      renderTreino();
    });
  });

  panel.querySelectorAll("[data-view-prog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedProgressExKey = btn.dataset.viewProg;
      switchTab("progressao");
    });
  });
}

function renderFinishScreen(panel, student, workout, session, exercises) {
  const sum = summarizeSession(workout, session);
  const durMin = Math.max(1, getSessionDurationMinutes(session) || 1);
  const sPseNum = num(session.sessionPse);
  const getAcsmLabel = (v) => {
    if (v === null || Number.isNaN(v)) return "Selecione de 0 a 10 (ACSM / Foster)";
    if (v <= 1) return `${v} · Repouso / Muito leve`;
    if (v === 2) return `${v} · Leve`;
    if (v <= 5) return `${v} · Moderada`;
    if (v <= 8) return `${v} · Vigorosa`;
    return `${v} · Máxima`;
  };
  const spseButtons = Array.from({ length: 11 }, (_, i) => `
    <button type="button" class="spse-num-btn ${sPseNum === i ? "active" : ""}" data-finish-spse="${i}">${i}</button>
  `).join("");
  const fosterTxt = sPseNum !== null ? ` · Carga interna: <strong>${durMin * sPseNum} UA</strong>` : "";

  panel.innerHTML = `
    <div class="finish-screen">
      <header class="focus-topbar">
        <div class="focus-topbar-left">
          <button type="button" class="focus-icon-btn" id="btnBackToCarousel" title="Voltar para o treino" aria-label="Voltar">←</button>
          <div class="focus-topbar-title">
            <strong>Encerrar ${esc(workout.nome)}</strong>
            <span>${esc(student.nome || "Aluno")}</span>
          </div>
        </div>
      </header>

      <div class="finish-screen-body">
        <div class="finish-hero">
          <div class="finish-medal" aria-hidden="true">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="6"></circle>
              <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"></path>
              <path d="m9.5 8 1.8 1.8 3.2-3.3"></path>
            </svg>
          </div>
          <h2>Treino completo!</h2>
          <p>${esc(workout.nome)} · ${fmtDateBR(session.date)}</p>
        </div>

        <div class="finish-stats-grid">
          <div class="finish-stat-card">
            <div class="finish-stat-label">Duração</div>
            <div class="finish-stat-value">${durMin} min</div>
          </div>
          <div class="finish-stat-card">
            <div class="finish-stat-label">Volume</div>
            <div class="finish-stat-value">${fmt(sum.volume, 0)} kg</div>
          </div>
          <div class="finish-stat-card">
            <div class="finish-stat-label">Feitas</div>
            <div class="finish-stat-value">${sum.doneSets} séries</div>
          </div>
        </div>

        <div class="finish-spse-card">
          <div class="finish-spse-head">
            <strong>Esforço da sessão (sPSE · ACSM)</strong>
            <span id="finishSpseLabel" style="font-size:0.78rem;color:var(--brand-text);font-weight:700">${getAcsmLabel(sPseNum)}</span>
          </div>
          <div class="finish-spse-grid">${spseButtons}</div>
          <div class="finish-spse-meta" id="finishSpseMeta">
            0–1 muito leve · 2 leve · 3–5 moderada · 6–8 vigorosa · 9–10 máxima${fosterTxt}
          </div>
        </div>

        <div class="finish-obs-card">
          <label for="finishObsInput">Observação do treino (opcional)</label>
          <textarea id="finishObsInput" placeholder="Ex.: sentiu ombro, subiu carga no supino, reduzir pausa na próxima...">${esc(session.obs || "")}</textarea>
        </div>

        <button type="button" class="finish-primary-btn" id="btnFinishConfirm">Finalizar</button>
      </div>
    </div>
  `;

  const backBtn = panel.querySelector("#btnBackToCarousel");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      workoutScreenPhase = "run";
      renderTreino();
    });
  }

  panel.querySelectorAll("[data-finish-spse]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.finishSpse);
      session.sessionPse = String(val);
      panel.querySelectorAll("[data-finish-spse]").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.finishSpse) === val);
      });
      const lbl = panel.querySelector("#finishSpseLabel");
      const meta = panel.querySelector("#finishSpseMeta");
      if (lbl) lbl.textContent = getAcsmLabel(val);
      if (meta) {
        meta.innerHTML = `0–1 muito leve · 2 leve · 3–5 moderada · 6–8 vigorosa · 9–10 máxima · Carga interna: <strong>${durMin * val} UA</strong>`;
      }
      saveState();
    });
  });

  const obsEl = panel.querySelector("#finishObsInput");
  if (obsEl) {
    obsEl.addEventListener("input", () => {
      session.obs = obsEl.value;
      saveState();
    });
  }

  const confirmBtn = panel.querySelector("#btnFinishConfirm");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      session.completed = true;
      session.completedAt = session.completedAt || new Date().toISOString();
      const next = getNextWorkoutInRotation(student);
      activeSessionId = null;
      sessionViewMode = "edit";
      workoutScreenPhase = "run";
      stopRestTimer();
      saveState({ immediate: true });
      showToast(
        next && next.id !== workout.id
          ? `${workout.nome} concluído! Próxima sessão: ${next.nome}`
          : `${workout.nome} concluído!`
      );
      renderTreino();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }
}

function wireRotationCard(panel, student, lastCompleted, inProgressInfo) {
  const startBtn = panel.querySelector("#btnStartNextWorkout");
  const resumeBtn = panel.querySelector("#btnResumeInProgress");
  const histBtn = panel.querySelector("#btnOpenHistory");
  const sel = panel.querySelector("#nextWorkoutSelect");

  if (resumeBtn && inProgressInfo) {
    resumeBtn.addEventListener("click", () => {
      activeWorkoutId = inProgressInfo.workout.id;
      activeSessionId = inProgressInfo.session.id;
      sessionViewMode = "edit";
      workoutScreenPhase = "run";
      stopRestTimer();
      saveUiState();
      renderTreino();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }

  const getSelectedWk = () => {
    if (!sel) return student.workouts?.[0] || null;
    return (student.workouts || []).find((w) => w.id === sel.value) || null;
  };

  panel.querySelectorAll("[data-week-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const iso = btn.dataset.weekDay;
      selectedWeekDayISO = selectedWeekDayISO === iso ? null : iso;
      // Ao clicar num dia, não deixa nenhum treino aberto automaticamente (evita edição acidental)
      activeSessionId = null;
      sessionViewMode = "edit";
      stopRestTimer();
      saveUiState();
      renderTreino();
    });
  });

  const closeWdd = panel.querySelector("#btnCloseWeekDayDetail");
  if (closeWdd) {
    closeWdd.addEventListener("click", () => {
      selectedWeekDayISO = null;
      renderTreino();
    });
  }

  panel.querySelectorAll("[data-wd-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutId = btn.dataset.wdWk;
      activeSessionId = btn.dataset.wdView;
      sessionViewMode = "view";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      renderTreino();
    });
  });

  panel.querySelectorAll("[data-wd-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutId = btn.dataset.wdWk;
      activeSessionId = btn.dataset.wdOpen;
      sessionViewMode = "edit";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      renderTreino();
    });
  });

  if (histBtn) {
    histBtn.addEventListener("click", () => {
      openHistoryModal(student);
    });
  }

  if (startBtn && sel) {
    startBtn.addEventListener("click", () => {
      const wk = getSelectedWk();
      if (!wk) return;
      if (!(wk.exercises || []).length) {
        activeWorkoutId = wk.id;
        activeSessionId = null;
        saveUiState();
        switchTab("ficha");
        showToast(`Monte os exercícios do ${wk.nome} primeiro!`);
        return;
      }
      startNewSession(wk, (wk.sessions || []).length > 0);
    });
  }
  const viewLastBtn = panel.querySelector("#btnViewLastDone");
  if (viewLastBtn && lastCompleted) {
    viewLastBtn.addEventListener("click", () => {
      activeWorkoutId = lastCompleted.workout.id;
      activeSessionId = lastCompleted.session.id;
      sessionViewMode = "view";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      renderTreino();
    });
  }
  const editLastBtn = panel.querySelector("#btnEditLastDone");
  if (editLastBtn && lastCompleted) {
    editLastBtn.addEventListener("click", () => {
      activeWorkoutId = lastCompleted.workout.id;
      activeSessionId = lastCompleted.session.id;
      sessionViewMode = "edit";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      renderTreino();
    });
  }
}

function openExFeedbackModal(student, workout, session, ex, nextEx) {
  const modal = document.getElementById("exFeedbackModal");
  const title = document.getElementById("exFeedbackTitle");
  const body = document.getElementById("exFeedbackBody");
  if (!modal || !title || !body) return;

  const stats = computeExerciseLogStats(session.logs?.[ex.key] || []);
  const prev = getPreviousSessionLog(workout, session, ex.key);

  let volDeltaTxt = "—";
  let volCls = "same";
  let rmDeltaTxt = "—";
  let rmCls = "same";
  let loadDeltaTxt = stats.maxKg !== null ? `${fmtKgCompact(stats.maxKg)} kg` : "—";
  let loadCls = "same";
  let contextNote = "";

  if (prev && prev.stats) {
    const dv = stats.volume - prev.stats.volume;
    if (stats.volume > 0 || prev.stats.volume > 0) {
      volDeltaTxt = `${dv > 0 ? "+" : ""}${fmt(dv, 0)} kg`;
      volCls = dv > 0 ? "up" : dv < 0 ? "down" : "same";
    }
    if (stats.bestRm1 && prev.stats.bestRm1) {
      const dr = stats.bestRm1 - prev.stats.bestRm1;
      rmDeltaTxt = `${dr > 0 ? "+" : ""}${fmt(dr, 1)} kg`;
      rmCls = dr > 0.1 ? "up" : dr < -0.1 ? "down" : "same";
    }
    if (stats.maxKg !== null && prev.stats.maxKg !== null) {
      const dk = stats.maxKg - prev.stats.maxKg;
      loadDeltaTxt = `${dk > 0 ? "+" : ""}${fmtKgCompact(dk)} kg`;
      loadCls = dk > 0 ? "up" : dk < 0 ? "down" : "same";
      if (dk > 0 && stats.volume <= prev.stats.volume) {
        contextNote = "Carga subiu: queda leve de reps é esperada na progressão.";
      }
    }
  }

  session.rir = session.rir || {};
  const curRir = session.rir[ex.key] ?? "";
  const rirPillsHtml = RIR_OPTIONS.map((o) => `
    <button type="button" class="rir-pill ${String(curRir) === o.v ? "active" : ""}" data-fb-rir="${o.v}">${o.label}</button>
  `).join("");

  title.textContent = ex.nome;
  body.innerHTML = `
    <div style="font-size:0.78rem;color:var(--text-muted)">
      ${prev ? `Comparado com <strong>${fmtDateBR(prev.date)}</strong>${prev.workoutId && prev.workoutId !== workout.id && prev.workoutName ? ` (${esc(prev.workoutName)})` : ""}` : "Primeiro registro deste exercício"}
    </div>
    <div class="delta-grid">
      <div class="delta-box">
        <div class="delta-box-label">Volume</div>
        <div class="delta-box-val ${volCls}">${volDeltaTxt}</div>
      </div>
      <div class="delta-box">
        <div class="delta-box-label">e1RM</div>
        <div class="delta-box-val ${rmCls}">${rmDeltaTxt}</div>
      </div>
      <div class="delta-box">
        <div class="delta-box-label">Carga máx.</div>
        <div class="delta-box-val ${loadCls}">${loadDeltaTxt}</div>
      </div>
    </div>
    ${contextNote ? `<div style="font-size:0.76rem;color:var(--green-txt);background:var(--green-bg);padding:6px 10px;border-radius:8px">${contextNote}</div>` : ""}
    <div>
      <div class="rir-label" style="margin-bottom:6px">RIR opcional (1 toque):</div>
      <div class="rir-pills">${rirPillsHtml}</div>
    </div>
    ${nextEx ? `
      <div class="next-ex-preview">
        <div class="next-ex-preview-label">Próxima atividade · ${esc(nextEx.group)}</div>
        <div class="next-ex-preview-name">${esc(nextEx.nome)}</div>
      </div>
    ` : `
      <div class="next-ex-preview">
        <div class="next-ex-preview-label">Fim da lista</div>
        <div class="next-ex-preview-name">Você chegou ao último exercício de ${esc(workout.nome)}</div>
      </div>
    `}
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button type="button" class="btn btn-soft" id="btnFbStay">Ficar aqui</button>
      <button type="button" class="btn btn-primary" id="btnFbGoNext">${nextEx ? "Ir para próximo →" : "Concluir ficha"}</button>
    </div>
  `;

  body.querySelectorAll("[data-fb-rir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.fbRir;
      session.rir[ex.key] = session.rir[ex.key] === val ? "" : val;
      body.querySelectorAll("[data-fb-rir]").forEach((b) => {
        b.classList.toggle("active", session.rir[ex.key] === b.dataset.fbRir);
      });
      saveState();
    });
  });

  const btnStay = body.querySelector("#btnFbStay");
  if (btnStay) {
    btnStay.addEventListener("click", () => {
      modal.hidden = true;
      renderTreino();
    });
  }

  const btnGo = body.querySelector("#btnFbGoNext");
  if (btnGo) {
    btnGo.addEventListener("click", () => {
      modal.hidden = true;
      if (nextEx) {
        focusExIdx += 1;
        const carousel = document.getElementById("focusCarousel");
        const slide = carousel?.querySelector(`[data-slide-idx="${focusExIdx}"]`);
        if (carousel && slide) {
          const targetLeft = slide.offsetLeft - (carousel.clientWidth - slide.clientWidth) / 2;
          carousel.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
        } else {
          renderTreino();
        }
      } else {
        workoutScreenPhase = "finish";
        stopRestTimer();
        renderTreino();
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    });
  }

  modal.hidden = false;
}

function openHistoryModal(student) {
  const modal = document.getElementById("historyModal");
  const title = document.getElementById("historyModalTitle");
  const body = document.getElementById("historyModalBody");
  if (!modal || !title || !body) return;

  title.textContent = "Histórico Geral";
  const allItems = getAllSessionsForStudent(student);
  if (!allItems.length) {
    body.innerHTML = `<div class="empty-state">Nenhuma sessão salva ainda para este aluno.</div>`;
    modal.hidden = false;
    return;
  }

  // Agrupa por dia (mais recente primeiro)
  const dayGroups = [];
  allItems.forEach((item) => {
    const d = item.session.date || "sem-data";
    let g = dayGroups.find((x) => x.date === d);
    if (!g) {
      g = { date: d, items: [] };
      dayGroups.push(g);
    }
    g.items.push(item);
  });

  body.innerHTML = dayGroups.map((group) => {
    const dayLabel = group.date === "sem-data"
      ? "Sem data"
      : `${fmtDateBR(group.date)} · ${fmtDateWeekdayPT(group.date)}`;

    const itemsHtml = group.items.map(({ workout, session: s }) => {
      const isCurrent = workout.id === activeWorkoutId && s.id === activeSessionId;
      const sum = summarizeSession(workout, s);
      const statusBadge = s.completed
        ? `<span class="badge badge-green">✓ Concluído</span>`
        : `<span class="badge badge-blue">Em andamento</span>`;
      const pseBadge = pseBadgeHtml(s.sessionPse);

      return `
        <div class="hist-item ${isCurrent ? "active" : ""}">
          <div class="hist-item-top">
            <span class="hist-item-date">${esc(workout.nome)}${isCurrent ? " (aberta)" : ""}</span>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${pseBadge}${statusBadge}</div>
          </div>
          <div class="hist-item-meta">
            <span>Exercícios: <strong>${sum.doneEx}</strong></span>
            ${sum.skipCount ? `<span>Pulados: <strong>${sum.skipCount}</strong></span>` : ""}
            <span>Volume: <strong>${fmt(sum.totalVol, 0)} kg</strong></span>
          </div>
          ${s.obs ? `<div class="hist-item-obs">${esc(s.obs)}</div>` : ""}
          <div class="hist-item-actions">
            ${s.completed
              ? `<button type="button" class="btn btn-soft btn-sm" data-hist-wk="${esc(workout.id)}" data-hist-view="${esc(s.id)}">Visualizar</button>
                 <button type="button" class="btn btn-primary btn-sm" data-hist-wk="${esc(workout.id)}" data-hist-open="${esc(s.id)}">Editar</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-hist-wk="${esc(workout.id)}" data-hist-open="${esc(s.id)}">${isCurrent ? "Já aberta" : "Abrir"}</button>`}
            <button type="button" class="btn btn-danger-soft btn-sm" data-hist-wk="${esc(workout.id)}" data-hist-del="${esc(s.id)}">Excluir</button>
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="hist-day-group">
        <div class="hist-day-header">${esc(dayLabel)}</div>
        ${itemsHtml}
      </div>
    `;
  }).join("");

  body.querySelectorAll("[data-hist-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutId = btn.dataset.histWk;
      activeSessionId = btn.dataset.histView;
      sessionViewMode = "view";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      modal.hidden = true;
      renderTreino();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  body.querySelectorAll("[data-hist-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutId = btn.dataset.histWk;
      activeSessionId = btn.dataset.histOpen;
      sessionViewMode = "edit";
      focusExIdx = 0;
      stopRestTimer();
      saveUiState();
      modal.hidden = true;
      renderTreino();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  body.querySelectorAll("[data-hist-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wkId = btn.dataset.histWk;
      const sid = btn.dataset.histDel;
      const workout = (student.workouts || []).find((w) => w.id === wkId);
      if (!workout) return;
      const target = (workout.sessions || []).find((x) => x.id === sid);
      if (!target) return;
      if (!confirm(`Tem certeza que deseja excluir ${workout.nome} de ${fmtDateBR(target.date)}? Essa ação não pode ser desfeita.`)) return;
      workout.sessions = workout.sessions.filter((x) => x.id !== sid);
      if (activeWorkoutId === wkId && activeSessionId === sid) activeSessionId = null;
      saveUiState();
      saveState({ immediate: true });
      showToast("Sessão excluída.");
      openHistoryModal(student);
      renderTreino();
    });
  });

  modal.hidden = false;
}

function updateExerciseStatsInline(session, exKey) {
  const sets = session.logs[exKey] || [];
  const stats = computeExerciseLogStats(sets);
  const el = document.getElementById(`stats-${exKey}`);
  if (!el) return;
  el.innerHTML = `
    <span>Vol.: <strong>${fmt(stats.volume, 0)} kg</strong></span>
    <span>1RM est.: <strong>${stats.bestRm1 ? fmt(stats.bestRm1, 1) + " kg" : "—"}</strong></span>
    <span>Feitas: <strong>${stats.doneSets}/${sets.length}</strong></span>
  `;
}

// =============================================================================
// ABA 2: MONTAR FICHA (CATÁLOGO IGUAL À FOTO + EXERCÍCIO PERSONALIZADO)
// =============================================================================
function renderFicha() {
  const student = getStudent();
  const workout = ensureWorkout(student);
  const panel = document.getElementById("panel-ficha");

  const exMap = new Map();
  (workout.exercises || []).forEach((ex) => exMap.set(ex.key, ex));

  const groupsHtml = EXERCISE_CATALOG.map((cat) => {
    const customInGroup = (student.customExercises || [])
      .filter((c) => c.group === cat.group)
      .map((c) => c.nome);
    const allNames = [...cat.exercises, ...customInGroup];

    const rowsHtml = allNames.map((nome) => {
      const key = makeExKey(cat.group, nome);
      const sel = exMap.get(key);
      const isSelected = Boolean(sel);
      return `
        <div class="catalog-item ${isSelected ? "selected" : ""}">
          <div class="catalog-top">
            <input type="checkbox" id="chk-${esc(key)}" data-toggle-ex="${esc(key)}" data-group="${esc(cat.group)}" data-nome="${esc(nome)}" ${isSelected ? "checked" : ""}>
            <label class="catalog-name" for="chk-${esc(key)}">${esc(nome)}</label>
          </div>
          ${isSelected ? `
            <div class="catalog-fields" data-ex-cfg="${esc(key)}">
              <div>
                <label>Ordem</label>
                <input type="text" data-cfg="ordem" value="${esc(sel.ordem || "")}" placeholder="1 / A">
              </div>
              <div>
                <label>Séries</label>
                <input type="number" min="1" max="15" data-cfg="sets" value="${esc(sel.sets ?? 3)}">
              </div>
              <div>
                <label>Reps</label>
                <input type="text" data-cfg="reps" value="${esc(sel.reps || "")}" placeholder="8-12">
              </div>
              <div>
                <label>Peso ref.</label>
                <input type="text" data-cfg="pesoRef" value="${esc(sel.pesoRef || "")}" placeholder="kg">
              </div>
              <div class="cf-obs">
                <label>Obs.</label>
                <input type="text" data-cfg="obs" value="${esc(sel.obs || "")}" placeholder="Ex.: neutro, 2&quot; iso">
              </div>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    return `
      <div class="card">
        <div class="card-header slate">${esc(cat.group)}</div>
        <div class="card-body">
          <div class="catalog-list">${rowsHtml}</div>
          <div class="add-custom-row">
            <input type="text" data-custom-input="${esc(cat.group)}" placeholder="Adicionar outro exercício em ${esc(cat.group)}...">
            <button type="button" class="btn btn-navy btn-sm" data-add-custom="${esc(cat.group)}">+ Add</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  panel.innerHTML = `
    <div class="card">
      <div class="card-header">Dados da Ficha — Programa de Treino</div>
      <div class="card-body">
        <div class="form-grid">
          <div class="field">
            <label>Cliente / Aluno</label>
            <input type="text" data-stu="nome" value="${esc(student.nome)}" placeholder="Nome completo">
          </div>
          <div class="field">
            <label>Objetivo</label>
            <input type="text" data-stu="objetivo" value="${esc(student.objetivo)}" placeholder="Ex.: Saúde, Hipertrofia">
          </div>
          <div class="field">
            <label>Velocidade / Cadência</label>
            <input type="text" data-stu="velocidade" value="${esc(student.velocidade)}" placeholder="Ex.: Lenta">
          </div>
          <div class="field">
            <label>Frequência</label>
            <input type="text" data-stu="frequencia" value="${esc(student.frequencia)}" placeholder="Ex.: 3x">
          </div>
          <div class="field">
            <label>Pausa</label>
            <input type="text" data-stu="pausa" value="${esc(student.pausa)}" placeholder="Ex.: 1'">
          </div>
          <div class="field">
            <label>Métodos</label>
            <input type="text" data-stu="metodos" value="${esc(student.metodos)}" placeholder="Ex.: Bi-set, Rest-pause">
          </div>
        </div>
        <div class="field" style="margin-top:10px">
          <label>Observações Gerais da Ficha</label>
          <textarea data-stu="observacoes" placeholder="Orientações gerais, restrições articulares, progressão...">${esc(student.observacoes)}</textarea>
        </div>
      </div>
    </div>

    <div class="toolbar">
      ${buildWorkoutPillsHtml(student)}
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn btn-soft btn-sm" id="btnRenameWorkout">Renomear</button>
        ${student.workouts.length > 1 ? `<button type="button" class="btn btn-danger-soft btn-sm" id="btnDelWorkout">Excluir Treino</button>` : ""}
        <button type="button" class="btn btn-primary btn-sm" id="btnGoTreino">Ir para Registrar Treino →</button>
      </div>
    </div>

    <div class="group-grid">${groupsHtml}</div>
  `;

  wireWorkoutPills(panel, renderFicha);

  panel.querySelectorAll("[data-stu]").forEach((el) => {
    el.addEventListener("input", () => {
      student[el.dataset.stu] = el.value;
      saveState();
      if (el.dataset.stu === "nome") renderHeader();
    });
  });

  const renameBtn = panel.querySelector("#btnRenameWorkout");
  if (renameBtn) {
    renameBtn.addEventListener("click", () => {
      const novo = prompt("Novo nome para o treino:", workout.nome);
      if (!novo || !novo.trim()) return;
      workout.nome = novo.trim();
      saveState();
      renderFicha();
    });
  }

  const delBtn = panel.querySelector("#btnDelWorkout");
  if (delBtn) {
    delBtn.addEventListener("click", () => {
      if (!confirm(`Excluir "${workout.nome}" e todo o histórico dele?`)) return;
      student.workouts = student.workouts.filter((w) => w.id !== workout.id);
      activeWorkoutId = student.workouts[0].id;
      activeSessionId = null;
      saveState();
      renderFicha();
      showToast("Treino excluído.");
    });
  }

  panel.querySelector("#btnGoTreino").addEventListener("click", () => switchTab("treino"));

  // Marcar / desmarcar exercício da ficha
  panel.querySelectorAll("[data-toggle-ex]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const key = chk.dataset.toggleEx;
      const group = chk.dataset.group;
      const nome = chk.dataset.nome;
      if (chk.checked) {
        workout.exercises.push({
          key,
          group,
          nome,
          ordem: String(workout.exercises.length + 1),
          sets: 3,
          reps: getDefaultRepsForExercise(group, nome),
          pesoRef: "",
          obs: "",
        });
      } else {
        workout.exercises = workout.exercises.filter((e) => e.key !== key);
      }
      saveState();
      renderFicha();
    });
  });

  // Editar parâmetros do exercício selecionado
  panel.querySelectorAll("[data-ex-cfg]").forEach((box) => {
    const key = box.dataset.exCfg;
    const ex = workout.exercises.find((e) => e.key === key);
    if (!ex) return;
    box.querySelectorAll("[data-cfg]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const field = inp.dataset.cfg;
        ex[field] = field === "sets" ? Number(inp.value) || 3 : inp.value;
        saveState();
      });
    });
  });

  // Adicionar exercício personalizado em qualquer grupo
  panel.querySelectorAll("[data-add-custom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const group = btn.dataset.addCustom;
      const inp = panel.querySelector(`[data-custom-input="${group}"]`);
      const nome = (inp?.value || "").trim();
      if (!nome) return;
      student.customExercises = student.customExercises || [];
      if (!student.customExercises.some((c) => c.group === group && c.nome.toLowerCase() === nome.toLowerCase())) {
        student.customExercises.push({ group, nome });
      }
      const key = makeExKey(group, nome);
      if (!workout.exercises.some((e) => e.key === key)) {
        workout.exercises.push({
          key,
          group,
          nome,
          ordem: String(workout.exercises.length + 1),
          sets: 3,
          reps: getDefaultRepsForExercise(group, nome),
          pesoRef: "",
          obs: "",
        });
      }
      saveState();
      renderFicha();
      showToast(`"${nome}" adicionado em ${group}!`);
    });
  });
}

// =============================================================================
// ABA 3: PROGRESSÃO POR TREINO COMPLETO (LISTA + LINHA DO TEMPO)
// =============================================================================
function renderProgressao() {
  const student = getStudent();
  const workout = ensureWorkout(student);
  const exercises = getAllExercisesForWorkout(student, workout);
  const allSessions = getSortedSessions(workout);
  const rangeSessions = filterSessionsByRange(allSessions, progressRange);
  const sessions = progressStatusFilter === "completed"
    ? rangeSessions.filter((s) => Boolean(s.completed))
    : rangeSessions;
  const inProgressCount = sessions.filter((s) => !s.completed).length;
  const panel = document.getElementById("panel-progressao");

  if (!exercises.length) {
    panel.innerHTML = `
      <div class="toolbar">${buildWorkoutPillsHtml(student, false)}</div>
      <div class="card"><div class="card-body empty-state">Adicione exercícios em <strong>Montar Ficha</strong> para acompanhar a progressão.</div></div>
    `;
    wireWorkoutPills(panel, renderProgressao);
    return;
  }

  const rangeOptions = [
    { id: "7d", label: "7d" },
    { id: "30d", label: "30d" },
    { id: "90d", label: "90d" },
    { id: "180d", label: "6m" },
    { id: "365d", label: "1a" },
    { id: "all", label: "Tudo" },
  ];

  // KPIs gerais do treino no período
  let totalSessionVol = 0;
  let pseSum = 0;
  let pseCount = 0;
  sessions.forEach((s) => {
    exercises.forEach((ex) => {
      if (s.skipped?.[ex.key]?.skipped) return;
      totalSessionVol += computeExerciseLogStats(s.logs?.[ex.key] || []).volume;
    });
    const sp = num(s.sessionPse);
    if (sp !== null) { pseSum += sp; pseCount += 1; }
  });
  const avgVol = sessions.length ? totalSessionVol / sessions.length : 0;
  const avgPse = pseCount ? pseSum / pseCount : null;

  const globalSessionsAsc = getAllSortedSessionEntriesAsc(student).map((e) => e.session);
  const globalRangeSessions = filterSessionsByRange(globalSessionsAsc, progressRange);
  const globalFilteredSessions = progressStatusFilter === "completed"
    ? globalRangeSessions.filter((s) => Boolean(s.completed))
    : globalRangeSessions;

  let improvedCount = 0;
  const exBlocksData = exercises.map((ex, idx) => {
    const points = globalFilteredSessions
      .map((s) => {
        const skipped = Boolean(s.skipped?.[ex.key]?.skipped);
        const skipReason = s.skipped?.[ex.key]?.reason || "";
        const sets = s.logs?.[ex.key] || [];
        const st = computeExerciseLogStats(sets);
        const exPse = s.pse?.[ex.key] ?? "";
        return { date: s.date, completed: Boolean(s.completed), sets, skipped, skipReason, exPse, ...st };
      })
      .filter((p) => p.skipped || p.maxKg !== null || p.volume > 0);

    const numericPts = points.filter((p) => !p.skipped && (p.maxKg !== null || p.volume > 0));
    const firstPt = numericPts.length ? numericPts[0] : null;
    const lastPt = numericPts.length ? numericPts[numericPts.length - 1] : null;
    const diffKg = firstPt && lastPt && firstPt.maxKg !== null && lastPt.maxKg !== null
      ? lastPt.maxKg - firstPt.maxKg
      : null;
    if (diffKg !== null && diffKg > 0) improvedCount += 1;

    const pr = getExercisePersonalRecord(workout, ex.key);
    return { ex, idx, points, numericPts, firstPt, lastPt, diffKg, pr };
  });

  const exCardsHtml = exBlocksData.map(({ ex, idx, points, numericPts, firstPt, lastPt, diffKg, pr }) => {
    let deltaBadge = "";
    if (numericPts.length >= 2 && diffKg !== null) {
      if (diffKg > 0) deltaBadge = `<span class="badge badge-green">▲ +${fmtKgCompact(diffKg)} kg</span>`;
      else if (diffKg < 0) deltaBadge = `<span class="badge badge-amber">▼ ${fmtKgCompact(diffKg)} kg</span>`;
      else deltaBadge = `<span class="badge badge-blue">= Mantido</span>`;
    }

    const prHtml = pr ? `<span class="pr-pill" style="padding:2px 9px;font-size:0.74rem">★ PR ${fmtKgCompact(pr.kg)} kg${pr.reps ? ` × ${pr.reps}` : ""}</span>` : "";

    let summaryLineHtml = "";
    if (firstPt && lastPt && numericPts.length >= 2) {
      const volDiff = lastPt.volume - firstPt.volume;
      const volTag = volDiff > 0 ? `+${fmt(volDiff, 0)} kg` : `${fmt(volDiff, 0)} kg`;
      summaryLineHtml = `<div class="prog-summary-line">Evolução no período: <strong>${fmtKgCompact(firstPt.maxKg)} → ${fmtKgCompact(lastPt.maxKg)} kg</strong> · Volume: <strong>${fmt(firstPt.volume, 0)} → ${fmt(lastPt.volume, 0)} kg</strong> (${volTag})</div>`;
    }

    const rowsHtml = [...points].reverse().map((p) => {
      const statusTag = p.completed
        ? ""
        : ` <span class="badge badge-blue" style="font-size:0.65rem;padding:1px 6px">Em andamento</span>`;
      if (p.skipped) {
        return `
          <tr>
            <td style="white-space:nowrap;font-weight:700">${fmtDateBR(p.date)}${statusTag}</td>
            <td colspan="4"><span class="badge badge-amber">⏭ Pulado</span>${p.skipReason ? ` · ${esc(p.skipReason)}` : ""}</td>
          </tr>
        `;
      }
      const setsText = p.sets
        .filter((s) => num(s.kg) !== null || num(s.reps) !== null)
        .map((s, i) => `S${i + 1}: <strong>${esc(s.reps || "0")}×${esc(s.kg || "0")}kg</strong>`)
        .join(" · ");
      const rm1Cell = p.bestRm1
        ? `${fmt(p.bestRm1, 1)} kg`
        : p.hasHighRepsOver15
          ? `<span title="Brzycki perde precisão acima de 15 repetições" style="color:var(--text-light);font-size:0.75rem">&gt;15 reps*</span>`
          : "—";
      return `
        <tr>
          <td style="white-space:nowrap;font-weight:700">${fmtDateBR(p.date)}${statusTag}</td>
          <td>${setsText || "—"} ${pseBadgeHtml(p.exPse)}</td>
          <td class="num"><strong>${p.maxKg !== null ? fmtKgCompact(p.maxKg) + " kg" : "—"}</strong></td>
          <td class="num">${fmt(p.volume, 0)} kg</td>
          <td class="num">${rm1Cell}</td>
        </tr>
      `;
    }).join("");

    const sesWord = points.length === 1 ? "sessão" : "sessões";

    return `
      <div class="card prog-ex-card" data-prog-ex="${esc(ex.key)}">
        <div class="card-header slate prog-ex-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${ex.ordem ? `<span class="ex-order" style="background:rgba(255,255,255,0.2)">${esc(ex.ordem)}</span>` : ""}
            <span>${esc(ex.nome)}</span>
            <span style="font-size:0.72rem;opacity:0.8;font-weight:600">(${esc(ex.group)})</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${prHtml}
            ${deltaBadge}
          </div>
        </div>
        <div class="card-body">
          ${summaryLineHtml}
          <div class="chart-box" id="progChart-${idx}"></div>
          <details class="prog-details">
            <summary>Ver registros no período (${points.length} ${sesWord})</summary>
            <div class="table-wrap" style="margin-top:8px">
              ${points.length ? `
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Séries (Reps×Carga) / PSE</th>
                      <th class="num">Máx.</th>
                      <th class="num">Volume</th>
                      <th class="num">1RM Est.</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
              ` : `<div class="empty-state" style="padding:16px">Sem registros neste período.</div>`}
            </div>
          </details>
        </div>
      </div>
    `;
  }).join("");

  const pseSubText = `${pseCount} ${pseCount === 1 ? "sessão" : "sessões"} com PSE`;
  const volSubText = inProgressCount > 0
    ? `por sessão (inclui ${inProgressCount} em andamento)`
    : "por sessão concluída";

  panel.innerHTML = `
    <div class="toolbar">
      ${buildWorkoutPillsHtml(student, false)}
      <div class="pill-group" aria-label="Filtrar status das sessões">
        <button type="button" class="pill-btn ${progressStatusFilter === "all" ? "active" : ""}" data-status-filter="all">Todas</button>
        <button type="button" class="pill-btn ${progressStatusFilter === "completed" ? "active" : ""}" data-status-filter="completed">Concluídas</button>
      </div>
    </div>

    <div class="prog-controls-bar">
      <div class="pill-group" aria-label="Período de evolução">
        ${rangeOptions.map((r) => `
          <button type="button" class="pill-btn ${progressRange === r.id ? "active" : ""}" data-range="${r.id}">${r.label}</button>
        `).join("")}
      </div>
      <div class="pill-group" aria-label="Métrica do gráfico">
        <button type="button" class="pill-btn ${progressMetric === "maxKg" ? "active" : ""}" data-metric="maxKg">Carga Máx.</button>
        <button type="button" class="pill-btn ${progressMetric === "volume" ? "active" : ""}" data-metric="volume">Volume</button>
        <button type="button" class="pill-btn ${progressMetric === "rm1" ? "active" : ""}" data-metric="rm1">1RM Est.</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Sessões no período</div>
        <div class="kpi-value">${sessions.length}</div>
        <div class="kpi-sub">de ${allSessions.length} no total</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Volume médio</div>
        <div class="kpi-value">${fmt(avgVol, 0)} kg</div>
        <div class="kpi-sub">${volSubText}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Em evolução</div>
        <div class="kpi-value">${improvedCount}/${exercises.length}</div>
        <div class="kpi-sub">exercícios subiram carga</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">PSE média</div>
        <div class="kpi-value">${avgPse !== null ? fmt(avgPse, 1) : "—"}</div>
        <div class="kpi-sub">${pseSubText}</div>
      </div>
    </div>

    <div class="prog-ex-list">${exCardsHtml}</div>
  `;

  wireWorkoutPills(panel, renderProgressao);

  panel.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      progressStatusFilter = btn.dataset.statusFilter;
      renderProgressao();
    });
  });

  panel.querySelectorAll("[data-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      progressRange = btn.dataset.range;
      renderProgressao();
    });
  });

  panel.querySelectorAll("[data-metric]").forEach((btn) => {
    btn.addEventListener("click", () => {
      progressMetric = btn.dataset.metric;
      renderProgressao();
    });
  });

  exBlocksData.forEach(({ idx, numericPts }) => {
    renderLineChart(document.getElementById(`progChart-${idx}`), numericPts, progressMetric);
  });

  if (selectedProgressExKey) {
    const targetCard = panel.querySelector(`[data-prog-ex="${CSS.escape(selectedProgressExKey)}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      targetCard.classList.add("highlight");
      const det = targetCard.querySelector("details");
      if (det) det.open = true;
      setTimeout(() => targetCard.classList.remove("highlight"), 2200);
    }
    selectedProgressExKey = null;
  }
}

function computeNiceYScale(rawMin, rawMax, targetSteps = 4) {
  let minVal = rawMin;
  let maxVal = rawMax;
  if (minVal === maxVal) {
    const pad = maxVal <= 5 ? 1 : maxVal <= 20 ? 2 : 5;
    minVal = Math.max(0, minVal - pad);
    maxVal = maxVal + pad;
  }
  const span = Math.max(1e-6, maxVal - minVal);
  const roughStep = span / targetSteps;
  const pow10 = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const frac = roughStep / pow10;
  let niceFrac = 1;
  if (frac <= 1) niceFrac = 1;
  else if (frac <= 2) niceFrac = 2;
  else if (frac <= 2.5) niceFrac = 2.5;
  else if (frac <= 5) niceFrac = 5;
  else niceFrac = 10;
  const step = Math.max(0.5, niceFrac * pow10);
  const niceMin = Math.max(0, Math.floor(minVal / step) * step);
  const niceMax = Math.ceil(maxVal / step) * step;
  const ticks = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  const dec = Number.isInteger(step) ? 0 : 1;
  return { minV: niceMin, maxV: Math.max(niceMin + step, niceMax), ticks, dec };
}

function renderLineChart(container, points, metric) {
  if (!container) return;
  const labelMap = { maxKg: "Carga Máxima (kg)", volume: "Volume Total (kg)", rm1: "1RM Estimado (kg)" };
  const valid = points
    .map((p) => ({
      date: fmtDateShort(p.date),
      val: metric === "volume" ? p.volume : metric === "rm1" ? p.bestRm1 : p.maxKg,
    }))
    .filter((p) => p.val !== null && Number.isFinite(p.val));

  if (valid.length === 0) {
    container.innerHTML = `<div class="empty-state">Registre pelo menos 1 sessão com carga e repetições para ver o gráfico.</div>`;
    return;
  }

  const W = 720, H = 250;
  const padL = 54, padR = 24, padT = 26, padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const vals = valid.map((d) => d.val);
  const scale = computeNiceYScale(Math.min(...vals), Math.max(...vals), 4);
  const { minV, maxV, ticks, dec } = scale;

  const xOf = (i) => valid.length === 1 ? padL + plotW / 2 : padL + (i / (valid.length - 1)) * plotW;
  const yOf = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

  const gridLines = ticks.map((val) => {
    const y = yOf(val);
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1"/>
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--chart-axis)">${fmt(val, metric === "volume" ? 0 : dec)}</text>
    `;
  }).join("");

  const polyPts = valid.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.val).toFixed(1)}`).join(" ");
  const dots = valid.map((d, i) => {
    const cx = xOf(i).toFixed(1);
    const cy = yOf(d.val).toFixed(1);
    return `
      <circle cx="${cx}" cy="${cy}" r="5" fill="var(--chart-dot)" stroke="var(--surface)" stroke-width="2"/>
      <text x="${cx}" y="${(yOf(d.val) - 10).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--chart-label)">${fmt(d.val, metric === "volume" ? 0 : 1)}</text>
      <text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="11" fill="var(--chart-axis)">${esc(d.date)}</text>
    `;
  }).join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${labelMap[metric]}">
      <text x="${padL}" y="15" font-size="12" font-weight="700" fill="var(--chart-label)">${labelMap[metric]}</text>
      ${gridLines}
      ${valid.length > 1 ? `<polyline fill="none" stroke="var(--chart-line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}"/>` : ""}
      ${dots}
    </svg>
  `;
}

// =============================================================================
// GESTÃO DE ALUNOS & BACKUP JSON
// =============================================================================
function addNewStudent() {
  const nome = prompt("Nome do novo aluno:");
  if (!nome || !nome.trim()) return;
  const stu = createEmptyStudent(nome.trim());
  state.students.push(stu);
  state.activeStudentId = stu.id;
  activeWorkoutId = stu.workouts[0].id;
  activeSessionId = null;
  saveState();
  renderHeader();
  switchTab("ficha");
  showToast(`Aluno "${stu.nome}" criado!`);
}

function deleteCurrentStudent() {
  const s = getStudent();
  if (!s) return;
  if (state.students.length <= 1) {
    showToast("Mantenha pelo menos 1 aluno cadastrado.");
    return;
  }
  if (!confirm(`Excluir o aluno "${s.nome}" e todas as fichas/sessões dele?`)) return;
  const typed = prompt(`Para confirmar a exclusão permanente de "${s.nome}", digite EXCLUIR:`);
  if (typed === null || typed.trim().toUpperCase() !== "EXCLUIR") {
    showToast("Exclusão cancelada.");
    return;
  }
  const deletedId = s.id;
  state.students = state.students.filter((x) => x.id !== deletedId);
  state.activeStudentId = state.students[0].id;
  activeWorkoutId = null;
  activeSessionId = null;
  saveLocalOnly();
  deleteStudentFromCloud(deletedId);
  renderHeader();
  renderActiveTab();
  showToast("Aluno excluído.");
}

// =============================================================================
// GESTÃO DE ALUNOS & BACKUP (GOOGLE DRIVE 1 CLIQUE + JSON LOCAL)
// =============================================================================
const DRIVE_CFG_KEY = "df_ficha_drive_cfg_v1";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
let driveAccessToken = null;
let driveTokenExpiresAt = 0;
let driveTokenClient = null;
let driveGisPromise = null;
let driveBusy = false;

function getDriveConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(DRIVE_CFG_KEY) || "{}");
    return {
      clientId: String(raw.clientId || "").trim(),
      folderName: String(raw.folderName || "Backup Meu Treino").trim() || "Backup Meu Treino",
      folderId: String(raw.folderId || "").trim(),
      lastDriveBackupAt: String(raw.lastDriveBackupAt || ""),
      lastFileName: String(raw.lastFileName || ""),
    };
  } catch (_) {
    return { clientId: "", folderName: "Backup Meu Treino", folderId: "", lastDriveBackupAt: "", lastFileName: "" };
  }
}

function saveDriveConfig(cfg) {
  try {
    localStorage.setItem(DRIVE_CFG_KEY, JSON.stringify(cfg));
  } catch (_) {}
}

function isDriveConfigured() {
  const cfg = getDriveConfig();
  return Boolean(cfg.clientId && cfg.folderId);
}

function formatBackupFileName(date = new Date()) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `meu-treino-backup_${dd}-${mm}-${yyyy}_${hh}h${min}.json`;
}

function formatPtBrDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} às ${hh}:${min}`;
}

function loadGoogleIdentityScript() {
  if (window.google && window.google.accounts && window.google.accounts.oauth2) {
    return Promise.resolve();
  }
  if (driveGisPromise) return driveGisPromise;
  driveGisPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      driveGisPromise = null;
      reject(new Error("Não foi possível carregar o login do Google (verifique a internet)."));
    };
    document.head.appendChild(s);
  });
  return driveGisPromise;
}

async function ensureDriveToken(clientId, forcePrompt = false) {
  if (!clientId) throw new Error("Informe o OAuth Client ID do Google Cloud.");
  if (!forcePrompt && driveAccessToken && Date.now() < driveTokenExpiresAt - 60000) {
    return driveAccessToken;
  }
  await loadGoogleIdentityScript();
  return new Promise((resolve, reject) => {
    try {
      driveTokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: (resp) => {
          if (!resp || resp.error) {
            reject(new Error(resp?.error_description || resp?.error || "Autorização cancelada."));
            return;
          }
          driveAccessToken = resp.access_token;
          const expiresSec = Number(resp.expires_in) || 3500;
          driveTokenExpiresAt = Date.now() + expiresSec * 1000;
          resolve(driveAccessToken);
        },
        error_callback: () => reject(new Error("Janela de login do Google fechada ou bloqueada.")),
      });
      driveTokenClient.requestAccessToken({ prompt: forcePrompt ? "consent" : "" });
    } catch (err) {
      reject(err);
    }
  });
}

async function findOrCreateDriveFolder(token, folderName) {
  const safeName = folderName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${safeName}' and trashed = false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!searchRes.ok) throw new Error("Erro ao procurar a pasta no Google Drive.");
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  if (!createRes.ok) throw new Error("Erro ao criar a pasta no Google Drive.");
  const created = await createRes.json();
  return created.id;
}

async function uploadFileToDriveFolder(token, folderId, fileName, jsonString) {
  const metadata = {
    name: fileName,
    parents: [folderId],
    mimeType: "application/json",
  };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", new Blob([jsonString], { type: "application/json" }));

  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return res;
}

function renderDriveModal() {
  const statusEl = document.getElementById("driveStatusBox");
  const clientInput = document.getElementById("driveClientIdInput");
  const folderInput = document.getElementById("driveFolderNameInput");
  const sendBtn = document.getElementById("btnDriveSendNow");
  const disconnectBtn = document.getElementById("btnDriveDisconnect");
  if (!statusEl) return;

  const cfg = getDriveConfig();
  if (clientInput && document.activeElement !== clientInput) clientInput.value = cfg.clientId;
  if (folderInput && document.activeElement !== folderInput) folderInput.value = cfg.folderName;

  const lastLocal = (() => {
    try { return localStorage.getItem(LAST_BACKUP_KEY) || ""; } catch (_) { return ""; }
  })();
  const nextName = formatBackupFileName();

  if (cfg.clientId && cfg.folderId) {
    statusEl.className = "drive-status-box ok";
    const folderUrl = `https://drive.google.com/drive/folders/${encodeURIComponent(cfg.folderId)}`;
    const lastDriveTxt = cfg.lastDriveBackupAt
      ? `Último envio pro Drive: <strong>${esc(formatPtBrDateTime(cfg.lastDriveBackupAt))}</strong>`
      : "Nenhum envio pro Drive ainda.";
    const lastFileTxt = cfg.lastFileName ? `<div>Arquivo: <strong>${esc(cfg.lastFileName)}</strong></div>` : "";
    statusEl.innerHTML = `
      <div>Pasta conectada: <strong>${esc(cfg.folderName)}</strong> · <a href="${folderUrl}" target="_blank" rel="noopener">Abrir no Drive</a></div>
      <div>${lastDriveTxt}</div>
      ${lastFileTxt}
      <div>Próximo arquivo: <strong>${esc(nextName)}</strong></div>
    `;
    if (sendBtn) {
      sendBtn.disabled = driveBusy;
      sendBtn.textContent = driveBusy ? "Enviando pro Drive..." : "☁️ Enviar backup pro Drive agora";
    }
    if (disconnectBtn) disconnectBtn.hidden = false;
  } else {
    statusEl.className = "drive-status-box";
    const lastLocalTxt = lastLocal ? `<div>Último backup local: <strong>${esc(formatPtBrDateTime(lastLocal))}</strong></div>` : "";
    statusEl.innerHTML = `
      <div><strong>Google Drive ainda não conectado.</strong></div>
      <div>Cole seu Client ID abaixo e clique em <strong>Conectar e preparar pasta</strong> uma única vez.</div>
      ${lastLocalTxt}
      <div>Formato dos arquivos: <strong>${esc(nextName)}</strong></div>
    `;
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "☁️ Conecte o Google Drive abaixo primeiro";
    }
    if (disconnectBtn) disconnectBtn.hidden = !cfg.clientId && !cfg.folderId;
  }
}

function openDriveBackupModal() {
  const modal = document.getElementById("driveBackupModal");
  if (!modal) return;
  renderDriveModal();
  modal.hidden = false;
}

async function connectAndPrepareDriveFolder() {
  if (driveBusy) return;
  const clientInput = document.getElementById("driveClientIdInput");
  const folderInput = document.getElementById("driveFolderNameInput");
  const clientId = (clientInput?.value || "").trim();
  const folderName = (folderInput?.value || "Backup Meu Treino").trim() || "Backup Meu Treino";

  if (!clientId) {
    showToast("Cole o OAuth Client ID do Google Cloud primeiro.");
    if (clientInput) clientInput.focus();
    return;
  }

  driveBusy = true;
  renderDriveModal();
  try {
    const token = await ensureDriveToken(clientId, true);
    const folderId = await findOrCreateDriveFolder(token, folderName);
    const cfg = getDriveConfig();
    cfg.clientId = clientId;
    cfg.folderName = folderName;
    cfg.folderId = folderId;
    saveDriveConfig(cfg);
    showToast(`Pasta "${folderName}" conectada!`);
  } catch (err) {
    showToast(err?.message || "Falha ao conectar no Google Drive.");
  } finally {
    driveBusy = false;
    renderDriveModal();
    updateBackupStatusPill();
  }
}

async function uploadBackupToDrive() {
  if (driveBusy) return;
  const cfg = getDriveConfig();
  if (!cfg.clientId || !cfg.folderId) {
    openDriveBackupModal();
    return;
  }
  if (!navigator.onLine) {
    showToast("Sem internet. Use 'Baixar JSON local' no modal de Backup.");
    return;
  }

  driveBusy = true;
  setSyncStatus("saving", "Enviando pro Drive...");
  renderDriveModal();
  try {
    let token = await ensureDriveToken(cfg.clientId, false);
    const fileName = formatBackupFileName();
    const jsonString = JSON.stringify(state, null, 2);

    let res = await uploadFileToDriveFolder(token, cfg.folderId, fileName, jsonString);
    if (res.status === 401) {
      driveAccessToken = null;
      token = await ensureDriveToken(cfg.clientId, true);
      res = await uploadFileToDriveFolder(token, cfg.folderId, fileName, jsonString);
    }
    if (res.status === 404) {
      // Pasta antiga foi apagada/movida — cria ou localiza de novo pelo nome
      cfg.folderId = await findOrCreateDriveFolder(token, cfg.folderName);
      saveDriveConfig(cfg);
      res = await uploadFileToDriveFolder(token, cfg.folderId, fileName, jsonString);
    }
    if (!res.ok) {
      throw new Error(`Erro ao enviar pro Drive (HTTP ${res.status}).`);
    }

    const nowIso = new Date().toISOString();
    cfg.lastDriveBackupAt = nowIso;
    cfg.lastFileName = fileName;
    saveDriveConfig(cfg);
    try { localStorage.setItem(LAST_BACKUP_KEY, nowIso); } catch (_) {}
    showToast(`Backup enviado: ${fileName}`);
  } catch (err) {
    showToast(err?.message || "Não foi possível enviar o backup pro Drive.");
  } finally {
    driveBusy = false;
    renderDriveModal();
    updateBackupStatusPill();
  }
}

function disconnectDrive() {
  driveAccessToken = null;
  driveTokenExpiresAt = 0;
  saveDriveConfig({ clientId: "", folderName: "Backup Meu Treino", folderId: "", lastDriveBackupAt: "", lastFileName: "" });
  showToast("Google Drive desconectado deste aparelho.");
  renderDriveModal();
  updateBackupStatusPill();
}

function handleBackupButtonClick() {
  if (isDriveConfigured()) {
    uploadBackupToDrive();
  } else {
    openDriveBackupModal();
  }
}

function exportBackupJson() {
  const fileName = formatBackupFileName();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(a.href);
  try { localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString()); } catch (_) {}
  updateBackupStatusPill();
  renderDriveModal();
  showToast(`Backup salvo: ${fileName}`);
}

function updateBackupStatusPill() {
  try {
    const cfg = getDriveConfig();
    const last = cfg.lastDriveBackupAt || localStorage.getItem(LAST_BACKUP_KEY);
    const hasDrive = Boolean(cfg.clientId && cfg.folderId);
    if (!last) {
      setSyncStatus("local", hasDrive ? "Drive pronto · Backup" : "Offline · Backup Drive");
      return;
    }
    const hrs = (Date.now() - new Date(last).getTime()) / 3600000;
    if (hrs >= 24) {
      const days = Math.floor(hrs / 24);
      setSyncStatus("saving", `Backup há ${days}d (toque)`);
    } else {
      const dm = new Date(last).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setSyncStatus("synced", `${hasDrive ? "Drive OK" : "Local"} · ${dm}`);
    }
  } catch (_) {
    setSyncStatus("local", "Offline (local)");
  }
}

function importBackupJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || !Array.isArray(parsed.students) || !parsed.students.length) {
        throw new Error("Formato inválido");
      }
      state = parsed;
      activeWorkoutId = null;
      activeSessionId = null;
      saveLocalOnly();
      if (cloud.enabled) {
        pushAllToCloud(true);
      }
      renderHeader();
      renderActiveTab();
      showToast("Backup restaurado com sucesso!");
    } catch (_) {
      showToast("Arquivo JSON inválido.");
    }
  };
  reader.readAsText(file);
}

// =============================================================================
// INICIALIZAÇÃO
// =============================================================================
document.addEventListener("DOMContentLoaded", () => {
  applyTheme(getSavedTheme());
  renderHeader();

  const themeBtn = document.getElementById("btnThemeToggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  const exFbModal = document.getElementById("exFeedbackModal");
  const btnCloseExFb = document.getElementById("btnCloseExFeedback");
  if (btnCloseExFb && exFbModal) {
    btnCloseExFb.addEventListener("click", () => { exFbModal.hidden = true; });
  }
  if (exFbModal) {
    exFbModal.addEventListener("click", (e) => {
      if (e.target === exFbModal) exFbModal.hidden = true;
    });
  }

  document.getElementById("studentSelect").addEventListener("change", (e) => {
    state.activeStudentId = e.target.value;
    activeWorkoutId = null;
    activeSessionId = null;
    selectedProgressExKey = null;
    selectedWeekDayISO = null;
    saveState();
    renderActiveTab();
  });

  document.getElementById("btnNewStudent").addEventListener("click", addNewStudent);
  document.getElementById("btnDeleteStudent").addEventListener("click", deleteCurrentStudent);
  document.getElementById("btnBackup").addEventListener("click", handleBackupButtonClick);
  document.getElementById("btnPrint").addEventListener("click", () => window.print());

  const driveModal = document.getElementById("driveBackupModal");
  const btnCloseDrive = document.getElementById("btnCloseDriveModal");
  if (btnCloseDrive && driveModal) {
    btnCloseDrive.addEventListener("click", () => { driveModal.hidden = true; });
  }
  if (driveModal) {
    driveModal.addEventListener("click", (e) => {
      if (e.target === driveModal) driveModal.hidden = true;
    });
  }
  const btnDriveSendNow = document.getElementById("btnDriveSendNow");
  if (btnDriveSendNow) btnDriveSendNow.addEventListener("click", uploadBackupToDrive);
  const btnDriveSaveConnect = document.getElementById("btnDriveSaveConnect");
  if (btnDriveSaveConnect) btnDriveSaveConnect.addEventListener("click", connectAndPrepareDriveFolder);
  const btnDriveDisconnect = document.getElementById("btnDriveDisconnect");
  if (btnDriveDisconnect) btnDriveDisconnect.addEventListener("click", disconnectDrive);
  const btnDriveLocalDownload = document.getElementById("btnDriveLocalDownload");
  if (btnDriveLocalDownload) btnDriveLocalDownload.addEventListener("click", exportBackupJson);
  const btnDriveLocalImport = document.getElementById("btnDriveLocalImport");
  if (btnDriveLocalImport) btnDriveLocalImport.addEventListener("click", () => document.getElementById("restoreInput")?.click());

  const restoreInput = document.getElementById("restoreInput");
  document.getElementById("btnRestore").addEventListener("click", () => restoreInput.click());
  restoreInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      importBackupJson(e.target.files[0]);
      e.target.value = "";
    }
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  const syncBtn = document.getElementById("syncStatusBtn");
  if (syncBtn) {
    syncBtn.addEventListener("click", () => {
      if (!isOnlineMode) {
        openDriveBackupModal();
        return;
      }
      if (!cloud.enabled) {
        pullFromCloud(true);
      } else if (cloud.pendingStudents.size > 0) {
        flushPendingCloud();
      } else {
        pullFromCloud(true);
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && cloud.enabled) {
      if (cloud.pendingStudents.size > 0) {
        flushPendingCloud();
      } else if (Date.now() - cloud.lastPullAt > 120000 && activeTab !== "ficha") {
        pullFromCloud(false);
      }
    }
  });

  // Login próprio (Área do Personal)
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById("loginSubmit");
      const errEl = document.getElementById("loginError");
      const username = document.getElementById("loginUser").value.trim();
      const password = document.getElementById("loginPass").value;
      errEl.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = "Entrando...";
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          errEl.textContent = data.error || "Usuário ou senha incorretos.";
          errEl.hidden = false;
          return;
        }
        document.getElementById("loginPass").value = "";
        hideAuthGate();
        await pullFromCloud(true);
      } catch (_) {
        errEl.textContent = "Erro de conexão. Tente novamente.";
        errEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Entrar";
      }
    });
  }

  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST" }).catch(() => {});
      cloud.enabled = false;
      showAuthGate();
      showToast("Sessão encerrada.");
    });
  }

  const histModal = document.getElementById("historyModal");
  const btnCloseHist = document.getElementById("btnCloseHistoryModal");
  if (btnCloseHist && histModal) {
    btnCloseHist.addEventListener("click", () => { histModal.hidden = true; });
  }
  if (histModal) {
    histModal.addEventListener("click", (e) => {
      if (e.target === histModal) histModal.hidden = true;
    });
  }

  // Restaura a última aba ativa ao reabrir/recarregar
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === activeTab);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${activeTab}`);
  });

  // Não reabre automaticamente um treino já finalizado ao abrir o app
  if (activeSessionId) {
    const _initStu = getStudent();
    const _initWk = _initStu?.workouts?.find((w) => w.id === activeWorkoutId);
    const _initSes = _initWk?.sessions?.find((s) => s.id === activeSessionId);
    if (!_initSes || _initSes.completed) {
      activeSessionId = null;
      sessionViewMode = "edit";
      saveUiState();
    }
  }

  if (isOnlineMode) {
    showAuthGate();
    pullFromCloud(false);
  } else {
    renderActiveTab();
    updateBackupStatusPill();
  }
});
