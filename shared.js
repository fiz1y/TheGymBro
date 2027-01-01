const BASE_URL =
  window.location.pathname.includes('/client/') || window.location.pathname.includes('/trainer/')
    ? '../'
    : '';

const appData = {
  session: null,
  users: [],
  plans: [],
};

const ROLE_LABELS = {
  client: 'Client',
  trainer: 'Personal Trainer',
};

const GOAL_LABELS = {
  'fat-loss': 'Fat Loss',
  muscle: 'Muscle & Strength',
  endurance: 'Endurance',
};

const EXP_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

function byId(id) {
  return document.getElementById(id);
}

function createEl(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function syncAppData(data) {
  if (!data || typeof data !== 'object') return;
  if ('session' in data) appData.session = data.session;
  if (Array.isArray(data.users)) appData.users = data.users;
  if (Array.isArray(data.plans)) appData.plans = data.plans;
}

async function phpRequest(file, body) {
  const options = {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: {},
  };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(BASE_URL + file, options);
  let data = null;
  try {
    data = await res.json();
  } catch (error) {
    throw new Error('Server error. Make sure Apache & MySQL are running in XAMPP.');
  }

  if (!res.ok || !data || data.ok === false) {
    throw new Error((data && data.error) || 'Request failed.');
  }

  syncAppData(data);
  return data;
}

async function loadAppData() {
  return phpRequest('data.php');
}

function getSession() {
  return appData.session;
}

function getUsers() {
  return appData.users;
}

function getPlans() {
  return appData.plans;
}

function getUserById(userId) {
  return getUsers().find((user) => user.id === userId) || null;
}

function getClients() {
  return getUsers().filter((user) => user.role === 'client');
}

function requireRole(role, wrongRoleUrl) {
  const session = getSession();
  if (!session) {
    window.location.href = '../index.html';
    return null;
  }
  if (session.role !== role) {
    window.location.href = wrongRoleUrl;
    return null;
  }
  return getUserById(session.id) || session;
}

function getFallbackAvatar(name) {
  const safeName = encodeURIComponent(name || 'User');
  return 'https://ui-avatars.com/api/?name=' + safeName + '&background=14181f&color=60a5fa';
}

function resolveAvatar(url, name) {
  if (!url) return getFallbackAvatar(name);
  if (url.startsWith('data:') || url.startsWith('http')) return url;

  return '../' + url.replace(/^\.\.\//, '');
}

function setAvatar(img, user) {
  img.src = resolveAvatar(user.avatarUrl, user.name);
  img.alt = user.name;
  img.onerror = function () {
    img.src = getFallbackAvatar(user.name);
  };
}

function formatClientStats(user) {
  const parts = [];
  if (user.experienceLevel) {
    parts.push(EXP_LABELS[user.experienceLevel] || user.experienceLevel);
  }
  if (user.age) parts.push(user.age + ' yrs');
  if (user.weight) parts.push(user.weight + ' kg');
  return parts.join(' · ');
}

function parseExercises(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const exercises = [];

  for (let i = 0; i < lines.length; i++) {
    const name = lines[i].trim();
    if (name.length > 0) exercises.push(name);
  }

  return exercises;
}

function getPlanExercises(plan) {
  return Array.isArray(plan.exercises) ? plan.exercises : [];
}

function getPlansForUser(user) {
  return getPlans().filter((plan) => {
    return plan.targetClientId === user.id || plan.targetClientName === user.name;
  });
}

function getClientStats(clientId) {
  const plans = getPlans().filter((plan) => plan.targetClientId === clientId);

  let totalCount = 0;
  let completedCount = 0;

  plans.forEach((plan) => {
    const exercises = getPlanExercises(plan);
    totalCount += exercises.length;

    exercises.forEach((ex) => {
      if (ex.completed) {
        completedCount += 1;
      }
    });
  });

  const rate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount: completedCount, totalCount: totalCount, rate: rate };
}

function setupLogout(homeUrl) {
  const link = byId('logout-link');
  if (!link) return;
  link.addEventListener('click', async function (e) {
    e.preventDefault();
    try {
      await phpRequest('logout.php', {});
    } catch (error) {
    }
    window.location.href = homeUrl;
  });
}

function updateToggleGroup(selector, dataKey, selectedValue, activeClass) {
  const cls = activeClass || 'is-selected';
  document.querySelectorAll(selector).forEach((btn) => {
    btn.classList.toggle(cls, btn.dataset[dataKey] === selectedValue);
  });
}

function buildCommentItem(comment, options) {
  const opts = options || {};
  const author = getUserById(comment.authorId) || {
    name: comment.authorName || 'Member',
    role: comment.authorRole || 'client',
  };
  const isCoach = author.role === 'trainer';

  const box = createEl('div', isCoach ? 'plan-comment-item is-coach' : 'plan-comment-item');
  const head = createEl('div', 'plan-comment-head');
  const headLeft = createEl('div', 'plan-comment-head-left');

  const label = isCoach ? 'Coach ' + author.name + ' · Reply' : author.name;

  headLeft.appendChild(createEl('strong', 'plan-comment-author', label));
  head.appendChild(headLeft);

  if (opts.deleteData) {
    const delBtn = createEl('button', 'remove-post-btn', 'Delete');
    delBtn.type = 'button';
    Object.assign(delBtn.dataset, opts.deleteData);
    head.appendChild(delBtn);
  }

  box.appendChild(head);
  box.appendChild(createEl('p', 'plan-comment-text', comment.text));
  return box;
}

function buildCommentForm(dataAttrs, placeholder, buttonLabel) {
  const form = createEl('form', 'plan-comment-form');
  Object.assign(form.dataset, dataAttrs);

  const input = createEl('input', 'field-input');
  input.type = 'text';
  input.placeholder = placeholder;

  const btn = createEl('button', 'btn btn-dark btn-sm', buttonLabel);
  btn.type = 'submit';

  form.appendChild(input);
  form.appendChild(btn);
  return form;
}
