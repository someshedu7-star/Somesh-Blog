const signupForm = document.querySelector('#signup-form');
const loginForm = document.querySelector('#login-form');
const adminStatus = document.querySelector('#admin-status');
const adminHeading = document.querySelector('#admin-heading');
const adminDescription = document.querySelector('#admin-description');
const adminActions = document.querySelector('#admin-actions');
const adminWelcome = document.querySelector('#admin-welcome');
const adminReviewList = document.querySelector('#admin-review-list');
const logoutButton = document.querySelector('#logout-button');

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setLoggedInState(username) {
  signupForm.classList.add('hidden-block');
  loginForm.classList.add('hidden-block');
  adminActions.classList.remove('hidden-block');
  adminHeading.textContent = 'Admin dashboard';
  adminDescription.textContent = 'Review new feedback, reply to visitors, and remove unwanted messages.';
  adminWelcome.textContent = `Logged in as ${username}`;
}

function setSignupState() {
  signupForm.classList.remove('hidden-block');
  loginForm.classList.add('hidden-block');
  adminActions.classList.add('hidden-block');
  adminHeading.textContent = 'Create your admin account';
  adminDescription.textContent = 'Sign up once to manage reviews, delete spam, and reply to visitors.';
}

function setLoginState() {
  signupForm.classList.add('hidden-block');
  loginForm.classList.remove('hidden-block');
  adminActions.classList.add('hidden-block');
  adminHeading.textContent = 'Admin login';
  adminDescription.textContent = 'Use your admin account to control review replies and deletions.';
}

function renderAdminReviews(reviews, loggedIn = false) {
  if (!reviews.length) {
    adminReviewList.innerHTML = `
      <article class="review-card">
        <strong>${loggedIn ? 'No reviews yet' : 'Login required'}</strong>
        <p>${loggedIn ? 'New visitor reviews will appear here for you to manage.' : 'Log in to manage reviews from this dashboard.'}</p>
      </article>
    `;
    return;
  }

  adminReviewList.innerHTML = reviews.map(review => `
    <article class="review-card" data-review-id="${review.id}">
      <div class="review-meta">
        <strong>${escapeHtml(review.name)}</strong>
        <span class="stars">${'&#9733;'.repeat(review.rating)}${'&#9734;'.repeat(5 - review.rating)}</span>
      </div>
      <p>${escapeHtml(review.message)}</p>
      <small>${formatDate(review.createdAt)}</small>
      ${review.reply ? `
        <div class="review-reply">
          <strong>Your reply</strong>
          <p>${escapeHtml(review.reply.text)}</p>
        </div>
      ` : ''}
      <form class="reply-form review-form">
        <label>
          Reply to this review
          <textarea name="reply" rows="3" maxlength="300" placeholder="Write your reply here...">${review.reply ? escapeHtml(review.reply.text) : ''}</textarea>
        </label>
        <div class="review-actions">
          <button class="button primary" type="submit">Save Reply</button>
          <button class="button danger delete-review" type="button">Delete Review</button>
        </div>
      </form>
    </article>
  `).join('');
}

async function fetchJson(url, options = {}) {
  const hasBody = Object.prototype.hasOwnProperty.call(options, 'body');
  const headers = { ...(options.headers || {}) };
  if (hasBody) headers['Content-Type'] = 'application/json';

  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

async function loadAdminReviews() {
  try {
    const data = await fetchJson('/api/admin/reviews');
    setLoggedInState(data.username);
    renderAdminReviews(data.reviews, true);
  } catch {
    renderAdminReviews([], false);
  }
}

async function checkAdminStatus() {
  try {
    const data = await fetchJson('/api/admin/status');
    if (data.authenticated) {
      adminStatus.textContent = '';
      await loadAdminReviews();
      return;
    }
    renderAdminReviews([], false);
    if (data.setupRequired) setSignupState(); else setLoginState();
  } catch {
    adminStatus.textContent = 'Unable to load admin tools right now.';
  }
}

signupForm.addEventListener('submit', async event => {
  event.preventDefault();
  adminStatus.textContent = 'Creating admin account...';
  const formData = new FormData(signupForm);
  try {
    const data = await fetchJson('/api/admin/signup', {
      method: 'POST',
      body: JSON.stringify({ username: formData.get('username'), password: formData.get('password') })
    });
    adminStatus.textContent = data.message;
    signupForm.reset();
    await loadAdminReviews();
  } catch (error) {
    adminStatus.textContent = error.message;
  }
});

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  adminStatus.textContent = 'Logging in...';
  const formData = new FormData(loginForm);
  try {
    const data = await fetchJson('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username: formData.get('username'), password: formData.get('password') })
    });
    adminStatus.textContent = data.message;
    loginForm.reset();
    await loadAdminReviews();
  } catch (error) {
    adminStatus.textContent = error.message;
  }
});

logoutButton.addEventListener('click', async () => {
  try {
    const data = await fetchJson('/api/admin/logout', { method: 'POST' });
    adminStatus.textContent = data.message;
    await checkAdminStatus();
  } catch (error) {
    adminStatus.textContent = error.message;
  }
});

adminReviewList.addEventListener('submit', async event => {
  const replyForm = event.target.closest('.reply-form');
  if (!replyForm) return;
  event.preventDefault();
  const card = replyForm.closest('[data-review-id]');
  const reviewId = card.dataset.reviewId;
  const formData = new FormData(replyForm);
  try {
    adminStatus.textContent = 'Saving reply...';
    await fetchJson(`/api/admin/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply: formData.get('reply') })
    });
    adminStatus.textContent = 'Reply saved.';
    await loadAdminReviews();
  } catch (error) {
    adminStatus.textContent = error.message;
  }
});

adminReviewList.addEventListener('click', async event => {
  const deleteButton = event.target.closest('.delete-review');
  if (!deleteButton) return;
  const card = deleteButton.closest('[data-review-id]');
  const reviewId = card.dataset.reviewId;
  try {
    adminStatus.textContent = 'Deleting review...';
    await fetchJson(`/api/admin/reviews/${reviewId}`, { method: 'DELETE' });
    adminStatus.textContent = 'Review deleted.';
    await loadAdminReviews();
  } catch (error) {
    adminStatus.textContent = error.message;
  }
});

checkAdminStatus();
