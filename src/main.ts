import './index.css';
import { onAuthStateChanged } from 'firebase/auth';
import { Unsubscribe } from 'firebase/firestore';
import {
  User,
  TeacherRecord,
  Question,
  Answer,
  ClassRoom,
  QuestionType,
} from './types';
import {
  auth,
  firebaseMetadata,
  logOutFirebase,
  signInWithGoogle,
  testConnection,
} from './services/firebase';
import { dbService } from './services/db';

interface AppState {
  authReady: boolean;
  isLoadingData: boolean;
  currentUser: User | null;
  simulatedTeacher: User | null;
  classes: ClassRoom[];
  questions: Question[];
  teachers: TeacherRecord[];
  answers: Answer[];
  dbStatus: { ok: boolean; latencyMs: number; message: string } | null;
  dirTab: 'answers' | 'questions' | 'teachers' | 'classes' | 'database';
  dbColTab: 'classes' | 'questions' | 'teachers' | 'answers';
  teacherTab: 'respond' | 'history';
  selectedTeacherClass: string;
  draftValues: Record<string, { value: string | number | boolean; comment?: string }>;
  ansFilters: {
    className: string;
    teacherId: string;
    category: string;
    search: string;
  };
  qFilters: {
    className: string;
    category: string;
  };
}

const state: AppState = {
  authReady: false,
  isLoadingData: false,
  currentUser: null,
  simulatedTeacher: null,
  classes: [],
  questions: [],
  teachers: [],
  answers: [],
  dbStatus: null,
  dirTab: 'answers',
  dbColTab: 'classes',
  teacherTab: 'respond',
  selectedTeacherClass: '6º Ano A',
  draftValues: {},
  ansFilters: {
    className: 'all',
    teacherId: 'all',
    category: 'all',
    search: '',
  },
  qFilters: {
    className: 'all',
    category: 'all',
  },
};

let unsubs: Unsubscribe[] = [];
let toastTimer: number | null = null;
let pendingConfirmAction: (() => Promise<void> | void) | null = null;

function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

function escapeHtml(raw: unknown): string {
  const str = String(raw ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg: string) {
  const box = $('toast-container');
  const txt = $('toast-text');
  if (!box || !txt) return;
  txt.textContent = msg;
  box.classList.remove('hidden');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    box.classList.add('hidden');
  }, 4200);
}

function showErrorScreen(err: Error) {
  const errView = $('view-error');
  const errMsg = $('error-message');
  const quotaLink = $('error-quota-link') as HTMLAnchorElement | null;
  if (!errView || !errMsg) return;

  ['view-loading', 'view-login', 'view-director', 'view-teacher'].forEach((id) => {
    $(id)?.classList.add('hidden');
  });

  errMsg.textContent = err.message || 'Erro inesperado no Firestore.';
  if (
    quotaLink &&
    err.message.includes("Quota exceeded for quota metric 'Free daily read units per project")
  ) {
    quotaLink.href = `https://console.firebase.google.com/project/${firebaseMetadata.projectId}/firestore/databases/${firebaseMetadata.databaseId}/data?openUpgradeDialog=true`;
    quotaLink.classList.remove('hidden');
    quotaLink.classList.add('inline-flex');
  }
  errView.classList.remove('hidden');
  errView.classList.add('flex');
}

function openModal(id: string) {
  const m = $(id);
  if (!m) return;
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function closeModal(id: string) {
  const m = $(id);
  if (!m) return;
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function openConfirm(message: string, onConfirm: () => Promise<void> | void) {
  const msgEl = $('confirm-message');
  if (msgEl) msgEl.textContent = message;
  pendingConfirmAction = onConfirm;
  openModal('modal-confirm');
}

function effectiveUser(): User | null {
  return state.simulatedTeacher || state.currentUser;
}

function updateNavbar() {
  const navDot = $('nav-db-dot');
  const navProj = $('nav-project-id');
  const btnGoogle = $('btn-nav-google-login');
  const userArea = $('nav-user-area');
  const btnExitSim = $('btn-exit-simulation');
  const userName = $('nav-user-name');
  const userRole = $('nav-user-role');
  const userEmail = $('nav-user-email');

  if (navProj) navProj.textContent = firebaseMetadata.projectId;
  if (navDot) {
    navDot.className = `w-2 h-2 rounded-full ${
      state.dbStatus?.ok ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
    }`;
  }

  const active = effectiveUser();
  if (!active) {
    btnGoogle?.classList.remove('hidden');
    userArea?.classList.add('hidden');
    userArea?.classList.remove('flex');
  } else {
    btnGoogle?.classList.add('hidden');
    userArea?.classList.remove('hidden');
    userArea?.classList.add('flex');
    if (userName) userName.textContent = active.name;
    if (userRole) userRole.textContent = state.simulatedTeacher ? 'simulação' : active.role;
    if (userEmail) userEmail.textContent = active.email;

    if (state.simulatedTeacher) {
      btnExitSim?.classList.remove('hidden');
      btnExitSim?.classList.add('inline-flex');
    } else {
      btnExitSim?.classList.add('hidden');
      btnExitSim?.classList.remove('inline-flex');
    }
  }
}

function updateLoginView() {
  const dot = $('login-db-dot');
  const statusText = $('login-db-status-text');
  const projEl = $('login-project-id');
  const dbIdEl = $('login-db-id');
  const provStatus = $('login-provider-status');

  if (projEl) projEl.textContent = firebaseMetadata.projectId;
  if (dbIdEl) {
    dbIdEl.textContent = firebaseMetadata.databaseId;
    dbIdEl.setAttribute('title', firebaseMetadata.databaseId);
  }

  if (state.dbStatus?.ok) {
    if (dot) dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse';
    if (statusText) {
      statusText.textContent = `BANCO DE DADOS CLOUD FIRESTORE ATIVO (${state.dbStatus.latencyMs}ms)`;
    }
    if (provStatus) {
      provStatus.textContent = 'CONECTADO';
      provStatus.className = 'text-emerald-400 font-bold';
    }
  }
}

function renderDirectorMetrics() {
  const sessionInfo = $('dir-session-info');
  if (sessionInfo && state.currentUser) {
    sessionInfo.textContent = `[SESSÃO ATIVA: ${state.currentUser.name} (${state.currentUser.email})] • Todas as deliberações, turmas e diagnósticos são sincronizados em tempo real com o Firestore.`;
  }
  const setTxt = (id: string, val: number) => {
    const el = $(id);
    if (el) el.textContent = String(val);
  };
  setTxt('metric-answers', state.answers.length);
  setTxt('metric-questions', state.questions.length);
  setTxt('metric-teachers', state.teachers.length);
  setTxt('metric-classes', state.classes.length);
  setTxt('tab-count-answers', state.answers.length);
  setTxt('tab-count-questions', state.questions.length);
  setTxt('tab-count-teachers', state.teachers.length);
  setTxt('tab-count-classes', state.classes.length);
}

function renderDirectorAnswers() {
  const classSelect = $('ans-filter-class') as HTMLSelectElement | null;
  const teacherSelect = $('ans-filter-teacher') as HTMLSelectElement | null;
  const catSelect = $('ans-filter-category') as HTMLSelectElement | null;

  if (classSelect) {
    const prev = state.ansFilters.className;
    classSelect.innerHTML =
      `<option value="all">Todas as Turmas (${state.classes.length})</option>` +
      state.classes
        .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
        .join('');
    classSelect.value = prev;
  }

  if (teacherSelect) {
    const prev = state.ansFilters.teacherId;
    teacherSelect.innerHTML =
      `<option value="all">Todos os Professores (${state.teachers.length})</option>` +
      state.teachers
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} (${escapeHtml(t.email)})</option>`
        )
        .join('');
    teacherSelect.value = prev;
  }

  if (catSelect) {
    const cats = Array.from(new Set(state.answers.map((a) => a.questionCategory).filter(Boolean)));
    const prev = state.ansFilters.category;
    catSelect.innerHTML =
      `<option value="all">Todas as Categorias</option>` +
      cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    catSelect.value = prev;
  }

  const term = state.ansFilters.search.trim().toLowerCase();
  const filtered = state.answers.filter((a) => {
    const matchClass =
      state.ansFilters.className === 'all' || a.targetClass === state.ansFilters.className;
    const matchTeacher =
      state.ansFilters.teacherId === 'all' ||
      a.teacherId === state.ansFilters.teacherId ||
      a.teacherEmail === state.ansFilters.teacherId;
    const matchCat =
      state.ansFilters.category === 'all' || a.questionCategory === state.ansFilters.category;
    const matchSearch =
      !term ||
      a.questionTitle.toLowerCase().includes(term) ||
      a.teacherName.toLowerCase().includes(term) ||
      a.teacherEmail.toLowerCase().includes(term) ||
      String(a.value).toLowerCase().includes(term) ||
      (a.comment && a.comment.toLowerCase().includes(term));
    return matchClass && matchTeacher && matchCat && matchSearch;
  });

  const badge = $('ans-count-badge');
  if (badge) badge.textContent = `${filtered.length} registros`;

  const list = $('answers-list');
  if (!list) return;

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="cyber-glass-card rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
        <h3 class="text-sm font-bold text-zinc-300">Nenhum feedback encontrado</h3>
        <p class="text-xs text-zinc-500 font-mono mt-1">Nenhuma resposta corresponde aos filtros selecionados.</p>
      </div>`;
    return;
  }

  list.innerHTML = filtered
    .map((ans) => {
      let valHtml = `<p class="text-zinc-200 text-xs leading-relaxed whitespace-pre-wrap">${escapeHtml(ans.value)}</p>`;
      if (ans.questionType === 'rating') {
        const rating = Number(ans.value) || 0;
        const stars = [1, 2, 3, 4, 5]
          .map(
            (s) =>
              `<span class="text-sm ${rating >= s ? 'text-zinc-100' : 'text-zinc-700'}">★</span>`
          )
          .join('');
        valHtml = `<div class="flex items-center gap-2"><div class="flex items-center gap-0.5">${stars}</div><span class="text-zinc-100 font-bold text-sm">(${rating} de 5)</span></div>`;
      } else if (ans.questionType === 'boolean') {
        valHtml = `<span class="font-bold text-sm ${ans.value ? 'text-zinc-100' : 'text-zinc-400'}">${
          ans.value ? 'SIM // AFIRMATIVO' : 'NÃO // NEGATIVO'
        }</span>`;
      }

      const commentHtml = ans.comment
        ? `<div class="mt-2 pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400"><strong class="text-zinc-300">OBSERVAÇÃO COMPLEMENTAR: </strong>${escapeHtml(ans.comment)}</div>`
        : '';

      return `
        <article class="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800/60 font-mono text-xs">
            <div class="flex items-center gap-2 flex-wrap">
              <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
                <span class="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                <span class="font-bold">${escapeHtml(ans.teacherName)}</span>
              </div>
              <div class="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800/80 text-zinc-400 text-[11px]">
                ${escapeHtml(ans.teacherEmail)}
              </div>
              <span class="text-[10px] uppercase px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold">
                TURMA: ${escapeHtml(ans.targetClass)}
              </span>
            </div>
            <div class="text-[10px] text-zinc-500">${escapeHtml(new Date(ans.submittedAt).toLocaleString('pt-BR'))}</div>
          </div>
          <h3 class="text-sm font-bold text-zinc-100">${escapeHtml(ans.questionTitle)}</h3>
          <div class="bg-zinc-950/80 p-3.5 rounded-xl border border-zinc-800 font-mono text-xs">
            <span class="text-[10px] uppercase text-zinc-500 block mb-1">Diagnóstico Registrado:</span>
            ${valHtml}
            ${commentHtml}
          </div>
        </article>`;
    })
    .join('');
}

function renderDirectorQuestions() {
  const qFilterClass = $('q-filter-class') as HTMLSelectElement | null;
  if (qFilterClass) {
    const prev = state.qFilters.className;
    qFilterClass.innerHTML =
      `<option value="all">Todas as Turmas / Gerais</option>` +
      state.classes
        .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
        .join('');
    qFilterClass.value = prev;
  }

  const qInputTarget = $('q-input-target') as HTMLSelectElement | null;
  if (qInputTarget) {
    qInputTarget.innerHTML =
      `<option value="all">Todas as Turmas (Geral)</option>` +
      state.classes
        .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
        .join('');
  }

  const badge = $('q-count-badge');
  if (badge) badge.textContent = `${state.questions.length} ativas`;

  const filtered = state.questions.filter((q) => {
    const matchClass =
      state.qFilters.className === 'all' ||
      q.targetClass === 'all' ||
      q.targetClass === state.qFilters.className;
    const matchCat =
      state.qFilters.category === 'all' || q.category === state.qFilters.category;
    return matchClass && matchCat;
  });

  const grid = $('questions-grid');
  if (!grid) return;

  grid.innerHTML = filtered
    .map((q, idx) => {
      const desc = q.description
        ? `<p class="text-xs text-zinc-400 font-mono leading-relaxed">${escapeHtml(q.description)}</p>`
        : '';
      return `
        <article class="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-mono text-[10px] text-zinc-500 font-bold">#${String(idx + 1).padStart(2, '0')}</span>
              <span class="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300 border border-zinc-700">${escapeHtml(q.category)}</span>
              <span class="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                ALVO: ${q.targetClass === 'all' ? 'TODAS AS TURMAS' : escapeHtml(q.targetClass)}
              </span>
            </div>
            <button type="button" data-delete-question="${escapeHtml(q.id)}" class="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer" title="Excluir pergunta">
              ✕
            </button>
          </div>
          <h3 class="text-sm font-black text-zinc-100 tracking-tight leading-snug">${escapeHtml(q.title)}</h3>
          ${desc}
          <div class="pt-2 border-t border-zinc-800/60 flex items-center justify-between text-[11px] font-mono text-zinc-500">
            <span class="uppercase text-zinc-300">${escapeHtml(q.type)}</span>
            <span>${q.required ? 'OBRIGATÓRIA' : 'OPCIONAL'}</span>
          </div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-delete-question]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-question');
      if (!id) return;
      openConfirm('Deseja remover esta pergunta e suas respostas vinculadas do Firestore?', async () => {
        await dbService.deleteQuestion(id);
        showToast('Pergunta removida do Cloud Firestore.');
      });
    });
  });
}

function renderDirectorTeachers() {
  const badge = $('t-count-badge');
  if (badge) badge.textContent = `${state.teachers.length} docentes cadastrados`;

  const checkboxes = $('t-classes-checkboxes');
  if (checkboxes) {
    checkboxes.innerHTML = state.classes
      .map(
        (cls) => `
          <label class="flex items-center gap-2 p-2 rounded-lg text-xs font-mono cursor-pointer text-zinc-300 hover:bg-zinc-900">
            <input type="checkbox" name="teacher-sala" value="${escapeHtml(cls.name)}" class="rounded bg-zinc-900 border-zinc-700" />
            <span class="truncate">${escapeHtml(cls.name)}</span>
          </label>`
      )
      .join('');
  }

  const grid = $('teachers-grid');
  if (!grid) return;

  grid.innerHTML = state.teachers
    .map((t) => {
      const subj = t.subject
        ? `<div class="text-xs font-mono text-zinc-300 bg-zinc-950/80 p-2.5 rounded-xl border border-zinc-800"><span class="text-[10px] uppercase text-zinc-500 block">Disciplina:</span><span class="font-bold">${escapeHtml(t.subject)}</span></div>`
        : '';
      const salas =
        t.salas && t.salas.length > 0
          ? t.salas
              .map(
                (s) =>
                  `<span class="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/80 text-zinc-300 text-[10px]">${escapeHtml(s)}</span>`
              )
              .join('')
          : `<span class="text-zinc-500 text-[10px]">Todas as turmas (Geral)</span>`;

      return `
        <article class="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-4">
          <div class="flex items-start justify-between">
            <div>
              <h3 class="font-black text-zinc-100 text-base tracking-tight">${escapeHtml(t.name)}</h3>
              <div class="text-xs text-zinc-400 font-mono mt-1">${escapeHtml(t.email)}</div>
            </div>
            <button type="button" data-delete-teacher="${escapeHtml(t.id)}" class="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer" title="Remover docente">✕</button>
          </div>
          ${subj}
          <div class="space-y-1.5 font-mono text-xs">
            <span class="text-[10px] uppercase text-zinc-500 block">Turmas Vinculadas:</span>
            <div class="flex flex-wrap gap-1">${salas}</div>
          </div>
          <div class="pt-3 border-t border-zinc-800/80 flex items-center justify-between font-mono text-xs">
            <span class="text-emerald-400 text-[10px]">Login via Google OAuth</span>
            <button type="button" data-sim-teacher="${escapeHtml(t.id)}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-[11px] font-bold transition-all cursor-pointer">
              Simular Visão
            </button>
          </div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-delete-teacher]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-teacher');
      if (!id) return;
      openConfirm('Deseja remover este docente do cadastro no Firestore?', async () => {
        await dbService.deleteTeacher(id);
        showToast('Docente removido do banco de dados.');
      });
    });
  });

  grid.querySelectorAll('[data-sim-teacher]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sim-teacher');
      const teacher = state.teachers.find((t) => t.id === id);
      if (!teacher) return;
      state.simulatedTeacher = {
        id: teacher.id,
        uid: state.currentUser?.id,
        name: teacher.name,
        email: teacher.email,
        role: 'professor',
        salas: teacher.salas,
        subject: teacher.subject,
        createdAt: teacher.createdAt,
      };
      state.selectedTeacherClass = teacher.salas?.[0] || state.classes[0]?.name || '6º Ano A';
      syncDraftsForTeacher();
      showToast(`Visualizando painel como: ${teacher.name}`);
      renderApp();
    });
  });
}

function renderDirectorClasses() {
  const badge = $('c-count-badge');
  if (badge) badge.textContent = `${state.classes.length} unidades ativas`;

  const grid = $('classes-grid');
  if (!grid) return;

  grid.innerHTML = state.classes
    .map((cls) => {
      const assigned = state.teachers.filter((t) => t.salas?.includes(cls.name));
      const ansCount = state.answers.filter((a) => a.targetClass === cls.name).length;
      const locHtml = cls.roomNumber
        ? `<span class="font-mono text-[11px] text-zinc-400 block mt-0.5">LOC: ${escapeHtml(cls.roomNumber)}</span>`
        : '';
      const teamHtml =
        assigned.length > 0
          ? `<div class="text-[11px] text-zinc-400 pt-1">
              <span class="font-mono text-[9px] uppercase tracking-wider text-zinc-500 block mb-1">Equipe Vinculada:</span>
              <div class="flex flex-wrap gap-1">
                ${assigned
                  .map(
                    (t) =>
                      `<span class="bg-zinc-800/60 border border-zinc-700/60 text-zinc-300 px-2 py-0.5 rounded font-mono text-[10px]">${escapeHtml(
                        t.name.split(' ')[0]
                      )}</span>`
                  )
                  .join('')}
              </div>
            </div>`
          : '';

      return `
        <article class="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-4">
          <div class="flex items-start justify-between">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-black text-zinc-100 text-base tracking-tight">${escapeHtml(cls.name)}</span>
                <span class="font-mono text-[9px] font-bold px-2 py-0.5 rounded border uppercase bg-zinc-800/80 text-zinc-300 border-zinc-700">${escapeHtml(cls.shift)}</span>
              </div>
              ${locHtml}
            </div>
            <button type="button" data-delete-class="${escapeHtml(cls.id)}" class="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer" title="Excluir turma">✕</button>
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-zinc-800/60 font-mono">
            <div class="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80">
              <span class="text-[9px] text-zinc-500 block uppercase tracking-wider">Docentes:</span>
              <span class="font-bold text-zinc-200 text-xs">${assigned.length} vinculados</span>
            </div>
            <div class="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80">
              <span class="text-[9px] text-zinc-500 block uppercase tracking-wider">Feedbacks:</span>
              <span class="font-bold text-zinc-100 text-xs">${ansCount} registrados</span>
            </div>
          </div>
          ${teamHtml}
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-delete-class]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-class');
      if (!id) return;
      openConfirm('Tem certeza que deseja remover esta turma do Firestore?', async () => {
        await dbService.deleteClass(id);
        showToast('Turma removida do Cloud Firestore.');
      });
    });
  });
}

function renderDirectorDatabase() {
  const total =
    state.classes.length +
    state.questions.length +
    state.teachers.length +
    state.answers.length;
  const totalBadge = $('db-total-badge');
  const metaLine = $('db-meta-line');
  if (totalBadge) totalBadge.textContent = `ONLINE • ${total} DOCUMENTOS`;
  if (metaLine) {
    metaLine.textContent = `[PROJETO: ${firebaseMetadata.projectId} // DB: ${firebaseMetadata.databaseId}]`;
  }

  const cols: Array<{ key: AppState['dbColTab']; label: string; desc: string; count: number }> = [
    { key: 'classes', label: '/classes', desc: 'Turmas & Salas', count: state.classes.length },
    { key: 'questions', label: '/questions', desc: 'Questões Ativas', count: state.questions.length },
    { key: 'teachers', label: '/teachers', desc: 'Corpo Docente', count: state.teachers.length },
    { key: 'answers', label: '/answers', desc: 'Respostas & Logs', count: state.answers.length },
  ];

  const colGrid = $('db-col-grid');
  if (colGrid) {
    colGrid.innerHTML = cols
      .map((col) => {
        const selected = state.dbColTab === col.key;
        return `
          <button type="button" data-db-col="${col.key}" class="text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            selected
              ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg'
              : 'cyber-glass-card border-zinc-800 text-zinc-200 hover:border-zinc-700'
          }">
            <div class="font-mono text-xs font-black">${col.label}</div>
            <div class="text-2xl font-mono font-black mt-2">${col.count}</div>
            <div class="text-[10px] font-mono uppercase mt-1 ${selected ? 'text-zinc-700' : 'text-zinc-500'}">${col.desc}</div>
          </button>`;
      })
      .join('');

    colGrid.querySelectorAll('[data-db-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-db-col') as AppState['dbColTab'];
        if (key) {
          state.dbColTab = key;
          renderDirectorDatabase();
        }
      });
    });
  }

  const titleEl = $('db-inspector-title');
  if (titleEl) titleEl.textContent = `Inspetor em Tempo Real: /${state.dbColTab}`;

  const records =
    state.dbColTab === 'classes'
      ? state.classes
      : state.dbColTab === 'questions'
      ? state.questions
      : state.dbColTab === 'teachers'
      ? state.teachers
      : state.answers;

  const bodyEl = $('db-inspector-body');
  if (!bodyEl) return;

  if (records.length === 0) {
    bodyEl.innerHTML = `<div class="py-10 text-center font-mono text-xs text-zinc-500">Coleção /${state.dbColTab} sem registros ativos no momento.</div>`;
    return;
  }

  bodyEl.innerHTML = records
    .map(
      (rec) => `
      <div class="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/90 font-mono text-[11px]">
        <div class="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-800/80">
          <span class="text-zinc-100 font-bold">doc/${escapeHtml(state.dbColTab)}/${escapeHtml(rec.id)}</span>
          <span class="text-[10px] text-zinc-500">Firestore Document</span>
        </div>
        <pre class="text-zinc-300 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">${escapeHtml(
          JSON.stringify(rec, null, 2)
        )}</pre>
      </div>`
    )
    .join('');
}

function renderDirectorDashboard() {
  renderDirectorMetrics();

  document.querySelectorAll('.dir-tab-btn').forEach((btn) => {
    const tab = btn.getAttribute('data-tab');
    if (tab === state.dirTab) {
      btn.className =
        'dir-tab-btn flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap bg-zinc-100 text-zinc-950 shadow-lg';
    } else {
      btn.className =
        'dir-tab-btn flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60';
    }
  });

  (['answers', 'questions', 'teachers', 'classes', 'database'] as const).forEach((panel) => {
    const el = $(`dir-panel-${panel}`);
    if (!el) return;
    if (panel === state.dirTab) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });

  if (state.dirTab === 'answers') renderDirectorAnswers();
  if (state.dirTab === 'questions') renderDirectorQuestions();
  if (state.dirTab === 'teachers') renderDirectorTeachers();
  if (state.dirTab === 'classes') renderDirectorClasses();
  if (state.dirTab === 'database') renderDirectorDatabase();
}

function getTeacherClasses(user: User): string[] {
  if (user.salas && user.salas.length > 0) return user.salas;
  return state.classes.map((c) => c.name);
}

function getTeacherAnswers(user: User): Answer[] {
  return state.answers.filter(
    (a) =>
      a.teacherId === user.id ||
      a.teacherEmail.toLowerCase() === user.email.toLowerCase()
  );
}

function syncDraftsForTeacher() {
  const user = effectiveUser();
  if (!user) return;
  const teacherClasses = getTeacherClasses(user);
  if (teacherClasses.length > 0 && !teacherClasses.includes(state.selectedTeacherClass)) {
    state.selectedTeacherClass = teacherClasses[0];
  }
  const tAnswers = getTeacherAnswers(user);
  const applicable = state.questions.filter(
    (q) => q.targetClass === 'all' || q.targetClass === state.selectedTeacherClass
  );
  const nextDrafts: AppState['draftValues'] = {};
  for (const q of applicable) {
    const existing = tAnswers.find(
      (a) => a.questionId === q.id && a.targetClass === state.selectedTeacherClass
    );
    if (existing) {
      nextDrafts[q.id] = { value: existing.value, comment: existing.comment || '' };
    } else {
      nextDrafts[q.id] = {
        value: q.type === 'rating' ? 0 : q.type === 'boolean' ? false : '',
        comment: '',
      };
    }
  }
  state.draftValues = nextDrafts;
}

function updateTeacherProgress(applicable: Question[]) {
  let answered = 0;
  for (const q of applicable) {
    const draft = state.draftValues[q.id];
    if (!draft) continue;
    if (q.type === 'rating' && typeof draft.value === 'number' && draft.value > 0) answered++;
    else if (q.type === 'boolean' && draft.value !== undefined) answered++;
    else if ((q.type === 'text' || q.type === 'multiple') && String(draft.value).trim()) answered++;
  }
  const txt = $('teacher-progress-text');
  const bar = $('teacher-progress-bar');
  if (txt) txt.textContent = `${answered} / ${applicable.length} respondidas`;
  if (bar) {
    const pct = applicable.length > 0 ? (answered / applicable.length) * 100 : 0;
    bar.style.width = `${pct}%`;
  }
}

function renderTeacherDashboard() {
  const user = effectiveUser();
  if (!user) return;

  const teacherClasses = getTeacherClasses(user);
  const tAnswers = getTeacherAnswers(user);

  const nameEl = $('teacher-name');
  const emailDesc = $('teacher-email-desc');
  const subjWrap = $('teacher-subject-wrap');
  const subjEl = $('teacher-subject');
  const classesCount = $('teacher-classes-count');
  const histCount = $('teacher-history-count');
  const histBadge = $('teacher-history-badge');

  if (nameEl) nameEl.textContent = `Olá, ${user.name}`;
  if (emailDesc) {
    emailDesc.textContent = `[IDENTIFICAÇÃO: ${user.email}] • Registre com precisão o diagnóstico das turmas. Todas as respostas alimentam diretamente o painel de deliberação da Diretoria no Firestore.`;
  }
  if (user.subject && subjWrap && subjEl) {
    subjWrap.classList.remove('hidden');
    subjWrap.classList.add('inline-block');
    subjEl.textContent = user.subject;
  } else if (subjWrap) {
    subjWrap.classList.add('hidden');
  }
  if (classesCount) classesCount.textContent = String(teacherClasses.length);
  if (histCount) histCount.textContent = String(tAnswers.length);
  if (histBadge) histBadge.textContent = `${tAnswers.length} registros`;

  document.querySelectorAll('.teacher-tab-btn').forEach((btn) => {
    const tab = btn.getAttribute('data-teacher-tab');
    if (tab === state.teacherTab) {
      btn.className =
        'teacher-tab-btn py-2.5 px-5 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer bg-zinc-100 text-zinc-950 shadow-lg';
    } else {
      btn.className =
        'teacher-tab-btn py-2.5 px-5 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60';
    }
  });

  if (state.teacherTab === 'respond') {
    $('teacher-panel-respond')?.classList.remove('hidden');
    $('teacher-panel-history')?.classList.add('hidden');
  } else {
    $('teacher-panel-respond')?.classList.add('hidden');
    $('teacher-panel-history')?.classList.remove('hidden');
  }

  // Class buttons
  const classBtns = $('teacher-class-buttons');
  if (classBtns) {
    classBtns.innerHTML = teacherClasses
      .map((sala) => {
        const active = sala === state.selectedTeacherClass;
        return `<button type="button" data-select-sala="${escapeHtml(sala)}" class="px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
          active
            ? 'bg-zinc-100 text-zinc-950 shadow-md'
            : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-zinc-800'
        }">${escapeHtml(sala)}</button>`;
      })
      .join('');

    classBtns.querySelectorAll('[data-select-sala]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sala = btn.getAttribute('data-select-sala');
        if (!sala) return;
        state.selectedTeacherClass = sala;
        $('teacher-success-banner')?.classList.add('hidden');
        syncDraftsForTeacher();
        renderTeacherDashboard();
      });
    });
  }

  const applicable = state.questions.filter(
    (q) => q.targetClass === 'all' || q.targetClass === state.selectedTeacherClass
  );
  updateTeacherProgress(applicable);

  const qList = $('teacher-questions-list');
  const submitBar = $('teacher-submit-bar');
  const submitMeta = $('teacher-submit-meta');
  const submitBtn = $('teacher-submit-btn');

  if (submitMeta) {
    submitMeta.innerHTML = `<span>REGISTRO EM NOME DE: </span><strong class="text-zinc-100">${escapeHtml(
      user.name
    )}</strong> (${escapeHtml(user.email)})`;
  }
  if (submitBtn) {
    submitBtn.textContent = `Transmitir Respostas (${state.selectedTeacherClass})`;
  }

  if (qList) {
    if (applicable.length === 0) {
      submitBar?.classList.add('hidden');
      qList.innerHTML = `
        <div class="cyber-glass-card rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
          <h3 class="text-base font-bold text-zinc-200">Nenhum questionário ativo para esta turma</h3>
          <p class="text-xs text-zinc-500 mt-1 font-mono max-w-sm mx-auto">A Diretoria ainda não registrou perguntas específicas para a turma ${escapeHtml(
            state.selectedTeacherClass
          )}.</p>
        </div>`;
    } else {
      submitBar?.classList.remove('hidden');
      qList.innerHTML = applicable
        .map((q, idx) => {
          const draft = state.draftValues[q.id] || { value: '', comment: '' };
          let inputHtml = '';

          if (q.type === 'rating') {
            const cur = Number(draft.value) || 0;
            inputHtml = `
              <div class="space-y-2">
                <span class="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Escala de Avaliação (1 a 5):</span>
                <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
                  ${[1, 2, 3, 4, 5]
                    .map((star) => {
                      const isSel = cur >= star;
                      const isExact = cur === star;
                      return `<button type="button" data-q-rate="${escapeHtml(q.id)}" data-val="${star}" class="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                        isExact
                          ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg'
                          : isSel
                          ? 'bg-zinc-800 text-zinc-100 border-zinc-600'
                          : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                      }">★ ${star}</button>`;
                    })
                    .join('')}
                </div>
                ${
                  cur > 0
                    ? `<span class="font-mono text-xs text-zinc-400 block mt-1">[NOTA REGISTRADA: ${cur} / 5]</span>`
                    : ''
                }
              </div>`;
          } else if (q.type === 'boolean') {
            inputHtml = `
              <div class="space-y-2">
                <span class="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Decisão Binária:</span>
                <div class="flex items-center gap-3">
                  <button type="button" data-q-bool="${escapeHtml(q.id)}" data-val="true" class="flex-1 py-3 px-4 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    draft.value === true
                      ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg'
                      : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 border-zinc-800'
                  }">SIM // AFIRMATIVO</button>
                  <button type="button" data-q-bool="${escapeHtml(q.id)}" data-val="false" class="flex-1 py-3 px-4 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    draft.value === false
                      ? 'bg-zinc-800 text-zinc-100 border-zinc-600 shadow-md'
                      : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 border-zinc-800'
                  }">NÃO // NEGATIVO</button>
                </div>
              </div>`;
          } else if (q.type === 'text') {
            inputHtml = `
              <textarea rows="3" ${q.required ? 'required' : ''} data-q-text="${escapeHtml(q.id)}" placeholder="Descreva detalhadamente as observações pedagógicas e operacionais para a Diretoria..." class="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500">${escapeHtml(
              String(draft.value || '')
            )}</textarea>`;
          } else if (q.type === 'multiple' && q.options) {
            inputHtml = `
              <div class="space-y-2">
                <span class="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Selecione a Opção Correspondente:</span>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${q.options
                    .map(
                      (opt) => `<button type="button" data-q-multi="${escapeHtml(q.id)}" data-val="${escapeHtml(opt)}" class="text-left p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                        draft.value === opt
                          ? 'bg-zinc-100 text-zinc-950 border-white font-bold'
                          : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-300 border-zinc-800'
                      }">${escapeHtml(opt)}</button>`
                    )
                    .join('')}
                </div>
              </div>`;
          }

          return `
            <div class="cyber-glass-card rounded-2xl border border-zinc-800 p-5 sm:p-6 space-y-4">
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-[10px] text-zinc-500 font-bold">#${String(idx + 1).padStart(2, '0')}</span>
                  <span class="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">${escapeHtml(q.category)}</span>
                  ${
                    q.required
                      ? `<span class="font-mono text-[9px] uppercase text-zinc-300 font-bold bg-zinc-800/80 px-1.5 py-0.5 rounded">* Obrigatória</span>`
                      : ''
                  }
                </div>
                <h3 class="text-base font-bold text-zinc-100 leading-snug">${escapeHtml(q.title)}</h3>
                ${
                  q.description
                    ? `<p class="text-xs text-zinc-400 leading-relaxed font-mono">${escapeHtml(q.description)}</p>`
                    : ''
                }
              </div>
              <div class="pt-2">
                ${inputHtml}
                <div class="mt-3 pt-3 border-t border-zinc-800/80">
                  <label class="block text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">Observação Adicional / Anotação Complementar (Opcional):</label>
                  <input type="text" data-q-comment="${escapeHtml(q.id)}" value="${escapeHtml(draft.comment || '')}" placeholder="Ex: Alunos com alto rendimento, sugerir projeto interdisciplinar..." class="w-full px-3 py-1.5 text-xs font-mono border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600 bg-zinc-950 text-zinc-200 placeholder-zinc-700" />
                </div>
              </div>
            </div>`;
        })
        .join('');

      qList.querySelectorAll('[data-q-rate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qId = btn.getAttribute('data-q-rate')!;
          const val = Number(btn.getAttribute('data-val'));
          state.draftValues[qId] = { ...(state.draftValues[qId] || {}), value: val };
          renderTeacherDashboard();
        });
      });

      qList.querySelectorAll('[data-q-bool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qId = btn.getAttribute('data-q-bool')!;
          const val = btn.getAttribute('data-val') === 'true';
          state.draftValues[qId] = { ...(state.draftValues[qId] || {}), value: val };
          renderTeacherDashboard();
        });
      });

      qList.querySelectorAll('[data-q-multi]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qId = btn.getAttribute('data-q-multi')!;
          const val = btn.getAttribute('data-val') || '';
          state.draftValues[qId] = { ...(state.draftValues[qId] || {}), value: val };
          renderTeacherDashboard();
        });
      });

      qList.querySelectorAll('[data-q-text]').forEach((el) => {
        el.addEventListener('input', () => {
          const qId = el.getAttribute('data-q-text')!;
          state.draftValues[qId] = {
            ...(state.draftValues[qId] || {}),
            value: (el as HTMLTextAreaElement).value,
          };
          updateTeacherProgress(applicable);
        });
      });

      qList.querySelectorAll('[data-q-comment]').forEach((el) => {
        el.addEventListener('input', () => {
          const qId = el.getAttribute('data-q-comment')!;
          state.draftValues[qId] = {
            ...(state.draftValues[qId] || { value: '' }),
            comment: (el as HTMLInputElement).value,
          };
        });
      });
    }
  }

  // History list
  const histList = $('teacher-history-list');
  if (histList) {
    if (tAnswers.length === 0) {
      histList.innerHTML = `<div class="p-8 text-center text-zinc-500 font-mono text-xs">Nenhuma resposta submetida até o momento. Acesse a aba "Responder Questionário" para iniciar.</div>`;
    } else {
      histList.innerHTML = tAnswers
        .map((ans) => {
          let valText = escapeHtml(ans.value);
          if (ans.questionType === 'rating') valText = `★ ${escapeHtml(ans.value)} de 5 Estrelas`;
          else if (ans.questionType === 'boolean') {
            valText = ans.value ? 'SIM // AFIRMATIVO' : 'NÃO // NEGATIVO';
          }
          return `
            <div class="py-4 space-y-2">
              <div class="flex items-center justify-between text-xs font-mono">
                <span class="font-bold text-zinc-200 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">TURMA: ${escapeHtml(ans.targetClass)}</span>
                <span class="text-zinc-500">${escapeHtml(new Date(ans.submittedAt).toLocaleString('pt-BR'))}</span>
              </div>
              <h4 class="text-sm font-semibold text-zinc-200">${escapeHtml(ans.questionTitle)}</h4>
              <div class="text-xs bg-zinc-950/80 p-3 rounded-xl border border-zinc-800 font-mono">
                <span class="text-zinc-500 block text-[9px] uppercase tracking-wider">Dado Registrado:</span>
                <span class="text-zinc-100 font-semibold text-sm">${valText}</span>
                ${
                  ans.comment
                    ? `<p class="text-zinc-400 text-xs mt-1.5 border-t border-zinc-800/60 pt-1.5">OBS: ${escapeHtml(ans.comment)}</p>`
                    : ''
                }
              </div>
            </div>`;
        })
        .join('');
    }
  }
}

function renderApp() {
  updateNavbar();
  updateLoginView();

  const loadingView = $('view-loading');
  const loginView = $('view-login');
  const dirView = $('view-director');
  const teacherView = $('view-teacher');

  [loadingView, loginView, dirView, teacherView].forEach((v) => v?.classList.add('hidden'));

  if (!state.authReady || state.isLoadingData) {
    loadingView?.classList.remove('hidden');
    return;
  }

  const user = effectiveUser();
  if (!user) {
    loginView?.classList.remove('hidden');
    return;
  }

  if (user.role === 'diretor') {
    dirView?.classList.remove('hidden');
    renderDirectorDashboard();
  } else {
    teacherView?.classList.remove('hidden');
    renderTeacherDashboard();
  }
}

function bindStaticEvents() {
  // Google Sign-In
  const triggerGoogleLogin = async () => {
    const errBox = $('login-auth-error');
    if (errBox) errBox.classList.add('hidden');
    try {
      await signInWithGoogle();
    } catch (err) {
      if (errBox) {
        errBox.textContent = `[ERRO]: ${err instanceof Error ? err.message : 'Falha na autenticação Google.'}`;
        errBox.classList.remove('hidden');
      }
    }
  };

  $('btn-nav-google-login')?.addEventListener('click', triggerGoogleLogin);
  $('btn-login-google')?.addEventListener('click', triggerGoogleLogin);
  $('btn-logout')?.addEventListener('click', async () => {
    state.simulatedTeacher = null;
    await logOutFirebase();
    showToast('Sessão encerrada com segurança.');
  });
  $('btn-exit-simulation')?.addEventListener('click', () => {
    state.simulatedTeacher = null;
    renderApp();
  });
  $('btn-reload-app')?.addEventListener('click', () => window.location.reload());

  // Director tabs
  document.querySelectorAll('.dir-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab') as AppState['dirTab'];
      if (!tab) return;
      state.dirTab = tab;
      renderDirectorDashboard();
    });
  });

  // Teacher tabs
  document.querySelectorAll('.teacher-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-teacher-tab') as AppState['teacherTab'];
      if (!tab) return;
      state.teacherTab = tab;
      renderTeacherDashboard();
    });
  });

  // Answers filters
  $('ans-filter-class')?.addEventListener('change', (e) => {
    state.ansFilters.className = (e.target as HTMLSelectElement).value;
    renderDirectorAnswers();
  });
  $('ans-filter-teacher')?.addEventListener('change', (e) => {
    state.ansFilters.teacherId = (e.target as HTMLSelectElement).value;
    renderDirectorAnswers();
  });
  $('ans-filter-category')?.addEventListener('change', (e) => {
    state.ansFilters.category = (e.target as HTMLSelectElement).value;
    renderDirectorAnswers();
  });
  $('ans-filter-search')?.addEventListener('input', (e) => {
    state.ansFilters.search = (e.target as HTMLInputElement).value;
    renderDirectorAnswers();
  });
  $('btn-print-answers')?.addEventListener('click', () => window.print());

  // Questions filters
  $('q-filter-class')?.addEventListener('change', (e) => {
    state.qFilters.className = (e.target as HTMLSelectElement).value;
    renderDirectorQuestions();
  });
  $('q-filter-category')?.addEventListener('change', (e) => {
    state.qFilters.category = (e.target as HTMLSelectElement).value;
    renderDirectorQuestions();
  });

  // Modals open/close
  $('btn-open-question-modal')?.addEventListener('click', () => openModal('modal-question'));
  $('btn-open-teacher-modal')?.addEventListener('click', () => openModal('modal-teacher'));
  $('btn-open-class-modal')?.addEventListener('click', () => openModal('modal-class'));

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-modal');
      if (id) closeModal(id);
    });
  });

  $('btn-confirm-cancel')?.addEventListener('click', () => {
    pendingConfirmAction = null;
    closeModal('modal-confirm');
  });
  $('btn-confirm-ok')?.addEventListener('click', async () => {
    const fn = pendingConfirmAction;
    pendingConfirmAction = null;
    closeModal('modal-confirm');
    if (fn) {
      try {
        await fn();
      } catch (err) {
        showErrorScreen(err instanceof Error ? err : new Error(String(err)));
      }
    }
  });

  $('q-input-type')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    const wrap = $('q-options-wrap');
    if (wrap) {
      if (val === 'multiple') wrap.classList.remove('hidden');
      else wrap.classList.add('hidden');
    }
  });

  // Form: New Question
  $('form-question')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = ($('q-input-title') as HTMLInputElement).value.trim();
    const description = ($('q-input-desc') as HTMLTextAreaElement).value.trim();
    const category = ($('q-input-category') as HTMLSelectElement).value;
    const targetClass = ($('q-input-target') as HTMLSelectElement).value;
    const type = ($('q-input-type') as HTMLSelectElement).value as QuestionType;
    const required = ($('q-input-required') as HTMLInputElement).checked;
    const optionsRaw = ($('q-input-options') as HTMLInputElement).value;
    const options =
      type === 'multiple' && optionsRaw.trim()
        ? optionsRaw.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

    if (!title) return;
    try {
      await dbService.createQuestion({
        title,
        description: description || undefined,
        category,
        targetClass,
        type,
        options,
        required,
      });
      ($('form-question') as HTMLFormElement).reset();
      $('q-options-wrap')?.classList.add('hidden');
      closeModal('modal-question');
      showToast('Nova pergunta salva no Cloud Firestore.');
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    }
  });

  // Form: New Teacher
  $('form-teacher')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = ($('t-input-name') as HTMLInputElement).value.trim();
    const email = ($('t-input-email') as HTMLInputElement).value.trim().toLowerCase();
    const subject = ($('t-input-subject') as HTMLInputElement).value.trim();
    const salas = Array.from(
      document.querySelectorAll<HTMLInputElement>('input[name="teacher-sala"]:checked')
    ).map((el) => el.value);

    if (!name || !email) return;
    try {
      await dbService.createTeacher({
        name,
        email,
        salas,
        subject: subject || undefined,
      });
      ($('form-teacher') as HTMLFormElement).reset();
      closeModal('modal-teacher');
      showToast(`Docente ${name} salvo no Firestore.`);
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    }
  });

  // Form: New Class
  $('form-class')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = ($('c-input-name') as HTMLInputElement).value.trim();
    const shift = ($('c-input-shift') as HTMLSelectElement).value as ClassRoom['shift'];
    const roomNumber = ($('c-input-room') as HTMLInputElement).value.trim();

    if (!name) return;
    try {
      await dbService.createClass({
        name,
        shift,
        roomNumber: roomNumber || undefined,
      });
      ($('form-class') as HTMLFormElement).reset();
      closeModal('modal-class');
      showToast(`Turma ${name} salva no Firestore.`);
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    }
  });

  // Teacher answers submit
  $('teacher-questions-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = effectiveUser();
    if (!user) return;
    const applicable = state.questions.filter(
      (q) => q.targetClass === 'all' || q.targetClass === state.selectedTeacherClass
    );
    const tAnswers = getTeacherAnswers(user);
    const payload = applicable.map((q) => {
      const draft = state.draftValues[q.id] || { value: '', comment: '' };
      const existing = tAnswers.find(
        (a) => a.questionId === q.id && a.targetClass === state.selectedTeacherClass
      );
      return {
        id: existing
          ? existing.id
          : `ans-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        isExisting: Boolean(existing),
        questionId: q.id,
        questionTitle: q.title,
        questionType: q.type,
        questionCategory: q.category,
        teacherId: user.id,
        teacherName: user.name,
        teacherEmail: user.email,
        targetClass: state.selectedTeacherClass,
        value: draft.value,
        comment: draft.comment || undefined,
      };
    });

    try {
      await dbService.saveMultipleAnswers(payload);
      const banner = $('teacher-success-banner');
      const txt = $('teacher-success-text');
      if (banner && txt) {
        txt.textContent = `Respostas da turma "${state.selectedTeacherClass}" salvas no Cloud Firestore com sucesso! Diretoria já notificada.`;
        banner.classList.remove('hidden');
        banner.classList.add('flex');
      }
      showToast('Respostas persistidas no Cloud Firestore em tempo real!');
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    }
  });

  // Database tab actions
  $('btn-test-conn')?.addEventListener('click', async () => {
    const res = await testConnection();
    state.dbStatus = res;
    const banner = $('db-conn-banner');
    if (banner) {
      banner.classList.remove('hidden');
      banner.classList.add('flex');
      banner.innerHTML = `<span class="text-zinc-100 font-bold">${escapeHtml(res.message)}</span><span class="text-zinc-400">Latência: ${res.latencyMs} ms</span>`;
    }
    updateNavbar();
  });

  $('btn-seed-db')?.addEventListener('click', async () => {
    if (!state.currentUser) return;
    try {
      const seeded = await dbService.seedInitialDataIfEmpty(state.currentUser.id);
      showToast(
        seeded
          ? 'Coleções iniciais populadas no Cloud Firestore.'
          : 'Todas as coleções já possuem registros ativos.'
      );
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    }
  });

  $('btn-export-json')?.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      projectId: firebaseMetadata.projectId,
      databaseId: firebaseMetadata.databaseId,
      collections: {
        classes: state.classes,
        questions: state.questions,
        teachers: state.teachers,
        answers: state.answers,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `firestore-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  $('btn-reset-db')?.addEventListener('click', () => {
    if (!state.currentUser) return;
    openConfirm(
      'Confirmar restauração do banco de dados no Firestore para o estado padrão de demonstração?',
      async () => {
        if (!state.currentUser) return;
        await dbService.resetDatabase(state.currentUser.id);
        showToast('Banco de dados Firestore restaurado com sucesso.');
      }
    );
  });
}

function bootstrap() {
  bindStaticEvents();
  renderApp();

  testConnection().then((res) => {
    state.dbStatus = res;
    updateNavbar();
    updateLoginView();
  });

  onAuthStateChanged(auth, async (fbUser) => {
    unsubs.forEach((u) => u());
    unsubs = [];
    state.simulatedTeacher = null;

    if (!fbUser) {
      state.currentUser = null;
      state.classes = [];
      state.questions = [];
      state.teachers = [];
      state.answers = [];
      state.authReady = true;
      state.isLoadingData = false;
      renderApp();
      return;
    }

    state.isLoadingData = true;
    renderApp();

    try {
      const resolved = await dbService.resolveAuthenticatedUser(fbUser);
      state.currentUser = resolved;

      if (resolved.role === 'diretor') {
        const seeded = await dbService.seedInitialDataIfEmpty(resolved.id);
        if (seeded) {
          showToast('Coleções iniciais criadas e populadas no Firestore.');
        }
      }

      const isDirector = resolved.role === 'diretor';
      unsubs = [
        dbService.subscribeClasses((items) => {
          state.classes = items;
          if (!state.selectedTeacherClass && items.length > 0) {
            state.selectedTeacherClass = items[0].name;
          }
          renderApp();
        }, showErrorScreen),
        dbService.subscribeQuestions((items) => {
          state.questions = items;
          syncDraftsForTeacher();
          renderApp();
        }, showErrorScreen),
        dbService.subscribeTeachers(
          isDirector,
          resolved.email,
          (items) => {
            state.teachers = items;
            renderApp();
          },
          showErrorScreen
        ),
        dbService.subscribeAnswers(
          isDirector,
          resolved.id,
          (items) => {
            state.answers = items;
            syncDraftsForTeacher();
            renderApp();
          },
          showErrorScreen
        ),
      ];
    } catch (err) {
      showErrorScreen(err instanceof Error ? err : new Error(String(err)));
    } finally {
      state.authReady = true;
      state.isLoadingData = false;
      renderApp();
    }
  });
}

bootstrap();
