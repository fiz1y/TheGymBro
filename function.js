const homeState = {
  authMode: 'signup',
  signupGoal: 'fat-loss',
  signupExperience: 'beginner',
  user: null,
};

function getWorkspaceUrl(role) {
  return role === 'trainer' ? 'trainer/TRAINER.html' : 'client/TRAINEE.html';
}

function showError(elementId, message) {
  const errEl = byId(elementId);
  if (!errEl) return;
  errEl.textContent = message;
  errEl.classList.remove('is-hidden');
}

function updateHeaderUI() {
  const guestBar = byId('header-guest');
  const userBar = byId('header-user');
  const nameEl = byId('header-user-name');
  const roleEl = byId('header-user-role');
  const workspaceLink = byId('header-workspace-link');
  if (!guestBar || !userBar) return;

  if (homeState.user) {
    nameEl.textContent = String(homeState.user.name || 'Member').split(' ')[0];
    roleEl.textContent = ROLE_LABELS[homeState.user.role] || 'Client';
    workspaceLink.href = getWorkspaceUrl(homeState.user.role);
    guestBar.classList.add('is-hidden');
    userBar.classList.remove('is-hidden');
  } else {
    guestBar.classList.remove('is-hidden');
    userBar.classList.add('is-hidden');
  }
}

function updateAuthModalUI() {
  const isSignup = homeState.authMode === 'signup';
  const titleEl = byId('auth-modal-title');
  if (titleEl) {
    titleEl.textContent = isSignup ? 'Create Your Client Account' : 'Log In to TheGymBros';
  }

  document.querySelectorAll('#auth-mode-switch [data-auth-mode]').forEach((btn) => {
    const isActive = btn.dataset.authMode === homeState.authMode;
    btn.classList.toggle('is-dark-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  byId('signup-form').classList.toggle('is-hidden', !isSignup);
  byId('login-form').classList.toggle('is-hidden', isSignup);

  updateToggleGroup('#signup-goal-switch [data-signup-goal]', 'signupGoal', homeState.signupGoal);
  updateToggleGroup('#signup-exp-switch [data-signup-exp]', 'signupExp', homeState.signupExperience);
}

function openAuthModal(mode) {
  homeState.authMode = mode === 'login' ? 'login' : 'signup';
  byId('auth-form-container').classList.remove('is-hidden');
  byId('auth-receipt').classList.add('is-hidden');
  byId('signup-error').classList.add('is-hidden');
  byId('login-error').classList.add('is-hidden');
  updateAuthModalUI();
  byId('auth-modal').classList.remove('is-hidden');
}

function showAuthSuccess(user, isNewAccount) {
  homeState.user = user;
  updateHeaderUI();

  byId('auth-modal-title').textContent = isNewAccount ? 'Client Account Created' : 'Welcome Back';
  byId('auth-receipt-heading').textContent = isNewAccount
    ? 'Welcome to TheGymBros, ' + user.name.split(' ')[0] + '.'
    : 'Signed in as ' + user.name + '.';

  if (user.role === 'trainer') {
    byId('auth-receipt-copy').textContent =
      'Signed in as Personal Trainer. Open your Trainer Workspace to manage clients and assign workout/diet plans.';
  } else {
    byId('auth-receipt-copy').textContent =
      'Registered as a Client (' + (GOAL_LABELS[user.goal] || 'Fitness') + '). Open your Client Workspace to view Coach Amjad\'s plans.';
  }

  byId('auth-go-workspace').href = getWorkspaceUrl(user.role);
  byId('auth-form-container').classList.add('is-hidden');
  byId('auth-receipt').classList.remove('is-hidden');
}

async function startHomepage() {
  try {
    await loadAppData();
    homeState.user = getSession();
  } catch (error) {
    console.error(error.message);
  }

  updateHeaderUI();

  document.addEventListener('click', async function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.id === 'header-logout-btn') {
      try {
        await phpRequest('logout.php', {});
      } catch (error) {
      }
      homeState.user = null;
      updateHeaderUI();
    } else if (btn.dataset.openAuth) {
      openAuthModal(btn.dataset.openAuth);
    } else if (btn.dataset.authMode) {
      homeState.authMode = btn.dataset.authMode;
      byId('signup-error').classList.add('is-hidden');
      byId('login-error').classList.add('is-hidden');
      updateAuthModalUI();
    } else if (btn.dataset.signupGoal) {
      homeState.signupGoal = btn.dataset.signupGoal;
      updateAuthModalUI();
    } else if (btn.dataset.signupExp) {
      homeState.signupExperience = btn.dataset.signupExp;
      updateAuthModalUI();
    }
  });

  function closeAuthModal() {
    byId('auth-modal').classList.add('is-hidden');
  }
  byId('auth-modal-close').addEventListener('click', closeAuthModal);
  byId('auth-modal').addEventListener('click', function (e) {
    if (e.target.id === 'auth-modal') closeAuthModal();
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAuthModal();
  });

  byId('signup-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const name = byId('signup-name').value.trim();
    const rawUsername = byId('signup-username').value.trim();
    const email = byId('signup-email').value.trim().toLowerCase();
    const password = byId('signup-password').value;
    const age = Number(byId('signup-age').value);
    const weight = Number(byId('signup-weight').value);

    if (name.length < 2) return showError('signup-error', 'Please enter your full name.');
    if (rawUsername.length < 2) return showError('signup-error', 'Please choose a username.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('signup-error', 'Please enter a valid email.');
    if (password.length < 6) return showError('signup-error', 'Password must be at least 6 characters.');
    if (!age || age < 10 || age > 100) return showError('signup-error', 'Please enter a valid age (10–100).');
    if (!weight || weight < 25 || weight > 300) return showError('signup-error', 'Please enter a valid weight in kg (25–300).');

    byId('signup-error').classList.add('is-hidden');
    try {
      const data = await phpRequest('signup.php', {
        name: name,
        username: rawUsername,
        email: email,
        password: password,
        goal: homeState.signupGoal,
        experienceLevel: homeState.signupExperience,
        age: age,
        weight: weight,
      });
      showAuthSuccess(data.session, true);
    } catch (error) {
      showError('signup-error', error.message);
    }
  });

  byId('login-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const identifier = byId('login-identifier').value.trim().toLowerCase();
    const password = byId('login-password').value;

    if (!identifier || !password) {
      return showError('login-error', 'Please enter your email/username and password.');
    }

    byId('login-error').classList.add('is-hidden');
    try {
      const data = await phpRequest('login.php', {
        identifier: identifier,
        password: password,
      });
      showAuthSuccess(data.session, false);
    } catch (error) {
      showError('login-error', error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', startHomepage);
