const trainerState = {
  goalFilter: 'all',
  clientQuery: '',
  planCategory: 'Workout',
};

function updateTrainerProfileUI(trainer) {
  byId('trainer-name').textContent = trainer.name.split(' ').slice(0, 2).join(' ');
  setAvatar(byId('header-avatar'), trainer);
}

function populateClientDropdowns() {
  const clients = getClients();

  const planSelect = byId('plan-client');
  const prevPlanClient = planSelect.value;
  planSelect.innerHTML = '';
  clients.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name + ' (' + (GOAL_LABELS[c.goal] || 'Fitness') + ')';
    planSelect.appendChild(opt);
  });
  if (prevPlanClient && clients.some((c) => c.id === prevPlanClient)) {
    planSelect.value = prevPlanClient;
  }
}

function renderClients() {
  const grid = byId('client-grid');
  const emptyBox = byId('client-empty');
  const query = trainerState.clientQuery.trim().toLowerCase();

  const filtered = getClients().filter((c) => {
    const matchesGoal = trainerState.goalFilter === 'all' || c.goal === trainerState.goalFilter;
    const matchesText =
      !query ||
      c.name.toLowerCase().includes(query) ||
      (c.username || '').toLowerCase().includes(query) ||
      (GOAL_LABELS[c.goal] || '').toLowerCase().includes(query);
    return matchesGoal && matchesText;
  });

  grid.innerHTML = '';
  emptyBox.classList.toggle('is-hidden', filtered.length > 0);

  filtered.forEach((client) => {
    const card = createEl('article', 'trainer-card');

    const head = createEl('div', 'trainer-card-head');
    const avatarFrame = createEl('div', 'trainer-avatar-frame');
    const img = createEl('img', 'media-cover');
    setAvatar(img, client);
    avatarFrame.appendChild(img);

    const info = createEl('div');
    info.appendChild(createEl('h3', 'card-title', client.name));
    info.appendChild(createEl('p', 'trainer-meta', 'Goal: ' + (GOAL_LABELS[client.goal] || 'General Fitness')));

    const statLine = formatClientStats(client);
    const subText = statLine ? statLine + ' · ' + (client.username || '@client') : (client.username || '@client') + ' · ' + client.email;
    info.appendChild(createEl('p', 'trainer-submeta', subText));

    head.appendChild(avatarFrame);
    head.appendChild(info);
    card.appendChild(head);

    card.appendChild(createEl('p', 'card-copy', client.bio || 'Active client coached by Personal Trainer Aliff Amjad.'));

    const foot = createEl('div', 'trainer-card-foot');
    const stats = getClientStats(client.id);
    const badgeText = stats.totalCount > 0
      ? stats.rate + '% done (' + stats.completedCount + '/' + stats.totalCount + ')'
      : '0% done';

    foot.appendChild(createEl('span', 'trainer-availability font-mono', badgeText));

    const assignBtn = createEl('button', 'btn btn-dark btn-sm', 'Assign Plan');
    assignBtn.type = 'button';
    assignBtn.dataset.assignClient = client.id;
    foot.appendChild(assignBtn);

    card.appendChild(foot);
    grid.appendChild(card);
  });
}

function renderPlans() {
  const feed = byId('plan-feed');
  const plans = getPlans();
  feed.innerHTML = '';

  plans.forEach((plan) => {
    const card = createEl('article', 'progress-post-card');

    const top = createEl('div', 'progress-post-top');
    top.appendChild(createEl('span', 'progress-meta', plan.category + ' · For ' + plan.targetClientName));

    card.appendChild(top);
    card.appendChild(createEl('h4', 'card-title', plan.title));

    const exercises = getPlanExercises(plan);
    if (exercises.length > 0) {
      let doneCount = 0;
      const list = createEl('ul', 'trainer-exercise-list');

      exercises.forEach((ex) => {
        const isDone = Boolean(ex.completed);
        if (isDone) doneCount += 1;

        const li = createEl('li', isDone ? 'trainer-exercise-item is-completed' : 'trainer-exercise-item');
        const dot = createEl('span', 'trainer-exercise-dot', isDone ? '✓' : '○');
        dot.setAttribute('aria-hidden', 'true');
        li.appendChild(dot);
        li.appendChild(createEl('span', '', ex.name));
        list.appendChild(li);
      });

      card.appendChild(list);

      const rate = Math.round((doneCount / exercises.length) * 100);
      top.appendChild(createEl('span', 'plan-completion-pill font-mono', doneCount + '/' + exercises.length + ' completed · ' + rate + '%'));
    } else {
      card.appendChild(createEl('p', 'card-copy', 'No exercises assigned yet.'));
    }

    const commentsBox = createEl('div', 'plan-comments-box');
    commentsBox.appendChild(createEl('span', 'plan-comments-label font-mono', 'Client Workout Updates'));

    const comments = Array.isArray(plan.comments) ? plan.comments : [];
    if (comments.length === 0) {
      commentsBox.appendChild(createEl('p', 'muted-note', 'No client updates yet.'));
    } else {
      comments.forEach((c) => {
        commentsBox.appendChild(buildCommentItem(c));
      });
    }

    commentsBox.appendChild(buildCommentForm({ planReplyId: plan.id }, 'Reply to client update...', 'Reply'));
    card.appendChild(commentsBox);

    const actions = createEl('div', 'progress-post-actions');
    const delBtn = createEl('button', 'remove-post-btn', 'Remove Plan');
    delBtn.type = 'button';
    delBtn.dataset.deletePlan = plan.id;
    actions.appendChild(delBtn);
    card.appendChild(actions);

    feed.appendChild(card);
  });
}

async function startTrainerPage() {
  try {
    await loadAppData();
  } catch (error) {
    alert(error.message);
    return;
  }

  const activeTrainer = requireRole('trainer', '../client/TRAINEE.html');
  if (!activeTrainer) return;

  setupLogout('../index.html');
  updateTrainerProfileUI(activeTrainer);
  populateClientDropdowns();
  renderClients();
  renderPlans();

  byId('client-search').addEventListener('input', function (e) {
    trainerState.clientQuery = e.target.value;
    renderClients();
  });

  byId('reset-client-filters').addEventListener('click', function () {
    trainerState.goalFilter = 'all';
    trainerState.clientQuery = '';
    byId('client-search').value = '';
    updateToggleGroup('#client-goal-filter [data-goal-filter]', 'goalFilter', 'all', 'is-active');
    renderClients();
  });

  document.addEventListener('click', async function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.dataset.goalFilter) {
      trainerState.goalFilter = btn.dataset.goalFilter;
      updateToggleGroup('#client-goal-filter [data-goal-filter]', 'goalFilter', trainerState.goalFilter, 'is-active');
      renderClients();
    } else if (btn.dataset.planCat) {
      trainerState.planCategory = btn.dataset.planCat;
      updateToggleGroup('#plan-category-switch [data-plan-cat]', 'planCat', trainerState.planCategory);
    } else if (btn.dataset.assignClient) {
      byId('plan-client').value = btn.dataset.assignClient;
      byId('workout-plan').scrollIntoView({ behavior: 'smooth' });
    } else if (btn.dataset.deletePlan) {
      try {
        await phpRequest('plan_delete.php', { planId: btn.dataset.deletePlan });
        renderPlans();
        renderClients();
      } catch (error) {
        alert(error.message);
      }
    }
  });

  byId('plan-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const titleEl = byId('plan-title');
    const noteEl = byId('plan-note');
    const errEl = byId('plan-error');

    const title = titleEl.value.trim();
    const exercises = parseExercises(noteEl.value);

    if (title.length < 3) {
      errEl.textContent = 'Please add a short headline for the plan.';
      errEl.classList.remove('is-hidden');
      return;
    }
    if (exercises.length === 0) {
      errEl.textContent = 'Please enter at least one exercise (one per line).';
      errEl.classList.remove('is-hidden');
      return;
    }

    errEl.classList.add('is-hidden');
    try {
      await phpRequest('plan_add.php', {
        category: trainerState.planCategory,
        targetClientId: byId('plan-client').value,
        title: title,
        exercises: exercises,
      });
      renderPlans();
      renderClients();
      titleEl.value = '';
      noteEl.value = '';
    } catch (error) {
      errEl.textContent = error.message;
      errEl.classList.remove('is-hidden');
    }
  });

  document.addEventListener('submit', async function (e) {
    const form = e.target;
    if (form.tagName !== 'FORM') return;

    try {
      if (form.dataset.planReplyId) {
        e.preventDefault();
        const input = form.querySelector('input');
        const text = input.value.trim();
        if (!text) return;

        await phpRequest('comment_add.php', {
          targetId: form.dataset.planReplyId,
          text: text,
        });
        renderPlans();
      }
    } catch (error) {
      alert(error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', startTrainerPage);
