const API_BASE_URL = 'https://coffee-workshop-api.madihsiang.workers.dev';

const sessions = [
  {
    id: 'session-01', number: 'SESSION 01', title: '精品咖啡入門',
    lead: '認識咖啡豆、產區特色、烘焙程度與基礎風味辨識，適合第一次接觸精品咖啡的人。',
    date: '待填寫', seats: '待填寫', time: '約 2.5 小時',
    status: 'open', statusLabel: '可報名', cta: '留下報名資料',
  },
  {
    id: 'session-02', number: 'SESSION 02', title: '手沖咖啡風味實驗室',
    lead: '實際操作 V60、Kalita、Origami，練習水溫控制、研磨粗細與注水技巧。',
    date: '待填寫', seats: '待填寫', time: '約 2.5 小時',
    status: 'ending', statusLabel: '報名快結束', cta: '把握報名機會',
  },
  {
    id: 'session-03', number: 'SESSION 03', title: '咖啡品飲與風味筆記',
    lead: '學習描述酸質、甜感、醇厚度、餘韻與香氣，練習喝懂一杯咖啡。',
    date: '待填寫', seats: '待填寫', time: '',
    status: 'closed', statusLabel: '報名截止', closedReason: '此場次已截止報名',
  },
];

const form = document.querySelector('#registration-form');
const formStatus = document.querySelector('.form-status');
const submitButton = form.querySelector('button[type="submit"]');
const carousel = document.querySelector('.session-carousel');
const searchInput = document.querySelector('#session-search-input');
const searchStatus = document.querySelector('#session-search-status');
const emptyState = document.querySelector('.session-empty');
const sessionSelect = document.querySelector('#session-select');

const getSearchText = (session) => [
  session.number, session.title, session.lead, session.date, session.seats,
  session.time, session.statusLabel, session.closedReason,
].filter(Boolean).join(' ').toLocaleLowerCase();

const renderSessionCard = (session) => {
  const statusClass = session.status === 'open' ? 'badge-open' : `badge-${session.status}`;
  const cardClass = session.status === 'closed' ? 'session-card-closed' : `session-card-${session.status}`;
  const details = session.status === 'closed'
    ? `<div><dt>日期</dt><dd>${session.date}</dd></div><div><dt>剩餘名額</dt><dd>${session.seats}</dd></div><div><dt>截止原因</dt><dd>${session.closedReason}</dd></div>`
    : `<div><dt>日期</dt><dd>${session.date}</dd></div><div><dt>剩餘名額</dt><dd>${session.seats}</dd></div><div><dt>課程時間</dt><dd>${session.time}</dd></div>`;
  const cta = session.status === 'closed'
    ? '<button class="card-link card-link-disabled" type="button" disabled>目前無法報名</button>'
    : `<a class="card-link" href="#registration" data-session-id="${session.id}">${session.cta} <span aria-hidden="true">↗</span></a>`;

  return `<article class="session-card ${cardClass}" data-session-id="${session.id}"><div class="session-card-top"><span class="badge ${statusClass}">${session.statusLabel}</span><span class="session-number">${session.number}</span></div><h3>${session.title}</h3><p class="session-lead">${session.lead}</p><dl>${details}</dl>${cta}</article>`;
};

const renderSessionOptions = () => {
  sessionSelect.innerHTML = sessions.map((session) => `<option value="${session.id}"${session.status === 'closed' ? ' disabled' : ''}>${session.title}｜${session.number}${session.status === 'ending' ? '（報名快結束）' : ''}${session.status === 'closed' ? '（報名截止）' : ''}</option>`).join('');
};

const renderSessions = (query = '') => {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredSessions = sessions.filter((session) => !normalizedQuery || getSearchText(session).includes(normalizedQuery));
  carousel.innerHTML = filteredSessions.map(renderSessionCard).join('');
  emptyState.hidden = filteredSessions.length > 0;
  searchStatus.textContent = normalizedQuery ? `找到 ${filteredSessions.length} 個場次` : `共 ${filteredSessions.length} 個場次`;
};

const selectSession = (sessionId) => {
  const session = sessions.find((item) => item.id === sessionId);
  if (!session || session.status === 'closed') return;
  sessionSelect.value = session.id;
  document.querySelector('#registration').scrollIntoView({ behavior: 'smooth' });
  window.setTimeout(() => sessionSelect.focus(), 350);
};

const showFormStatus = (message, state) => {
  formStatus.textContent = message;
  formStatus.className = `form-status ${state}`;
};

let submitting = false;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;

  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const session = sessions.find((item) => item.id === form.elements.session.value);
  if (!name) {
    showFormStatus('請填寫姓名。', 'error');
    form.elements.name.focus();
    return;
  }
  if (!form.elements.email.validity.valid || !email) {
    showFormStatus('請填寫有效的 Email。', 'error');
    form.elements.email.focus();
    return;
  }
  if (!session || session.status === 'closed') {
    showFormStatus('請選擇可報名的場次。', 'error');
    sessionSelect.focus();
    return;
  }

  submitting = true;
  submitButton.disabled = true;
  showFormStatus('正在送出報名意願…', 'pending');
  try {
    const response = await fetch(`${API_BASE_URL}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, sessionId: session.id }),
    });
    if (response.status !== 201) {
      showFormStatus(response.status === 400 ? '報名資料未通過檢查，請確認後重試。' : '送出失敗，請稍後重試。', 'error');
      return;
    }

    const created = await response.json();
    if (!created || typeof created.id !== 'string' || created.sessionId !== session.id) {
      throw new Error('Invalid registration response');
    }
    showFormStatus(`已收到「${session.title}｜${session.number}」的報名意願。活動資訊待主辦方補充。`, 'success');
    form.reset();
  } catch {
    showFormStatus('無法連接報名服務，請稍後重試。', 'error');
  } finally {
    submitting = false;
    submitButton.disabled = false;
  }
});

searchInput.addEventListener('input', (event) => renderSessions(event.target.value));
document.querySelector('.session-clear').addEventListener('click', () => {
  searchInput.value = '';
  renderSessions();
  searchInput.focus();
});
carousel.addEventListener('click', (event) => {
  const link = event.target.closest('[data-session-id]');
  if (!link) return;
  event.preventDefault();
  selectSession(link.dataset.sessionId);
});
document.querySelectorAll('.carousel-button').forEach((button) => {
  button.addEventListener('click', () => {
    const amount = Math.min(carousel.clientWidth * 0.82, 440);
    carousel.scrollBy({ left: button.dataset.direction === 'next' ? amount : -amount, behavior: 'smooth' });
  });
});

renderSessionOptions();
renderSessions();
