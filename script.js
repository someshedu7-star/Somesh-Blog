const reviewForm = document.querySelector('#review-form');
const reviewList = document.querySelector('#review-list');
const formStatus = document.querySelector('#form-status');
const revealElements = document.querySelectorAll('.reveal');
const isFileProtocol = window.location.protocol === 'file:';
const apiBase = isFileProtocol ? 'http://localhost:3000' : '';

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function renderReviews(reviews) {
  if (!reviews.length) {
    reviewList.innerHTML = `
      <article class="review-card">
        <strong>No reviews yet</strong>
        <p>Be the first person to leave a kind review for Somesh.</p>
      </article>
    `;
    return;
  }

  reviewList.innerHTML = reviews.map(review => `
    <article class="review-card">
      <div class="review-meta">
        <strong>${review.name}</strong>
        <span class="stars">${'&#9733;'.repeat(review.rating)}${'&#9734;'.repeat(5 - review.rating)}</span>
      </div>
      <p>${review.message}</p>
      <small>${formatDate(review.createdAt)}</small>
      ${review.reply ? `
        <div class="review-reply">
          <strong>Somesh replied</strong>
          <p>${review.reply.text}</p>
        </div>
      ` : ''}
    </article>
  `).join('');
}

async function loadReviews() {
  if (isFileProtocol) {
    reviewList.innerHTML = `
      <article class="review-card">
        <strong>Start the local server</strong>
        <p>Open this site from <code>http://localhost:3000</code> after running <code>node server.js</code> in the project folder.</p>
      </article>
    `;
    return;
  }

  try {
    const response = await fetch(`${apiBase}/api/reviews`);
    const reviews = await response.json();
    renderReviews(reviews);
  } catch (error) {
    reviewList.innerHTML = `
      <article class="review-card">
        <strong>Reviews unavailable</strong>
        <p>The review section could not load right now.</p>
      </article>
    `;
  }
}

reviewForm.addEventListener('submit', async event => {
  event.preventDefault();

  if (isFileProtocol) {
    formStatus.textContent = 'Start the site with "node server.js" and open http://localhost:3000 to save reviews.';
    return;
  }

  formStatus.textContent = 'Saving review...';

  const formData = new FormData(reviewForm);
  const payload = {
    name: formData.get('name'),
    rating: Number(formData.get('rating')),
    message: formData.get('message')
  };

  try {
    const response = await fetch(`${apiBase}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to save review.');

    formStatus.textContent = 'Review saved successfully.';
    reviewForm.reset();
    await loadReviews();
  } catch (error) {
    formStatus.textContent = error.message || 'Could not save the review right now.';
  }
});

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.16 });

revealElements.forEach(element => observer.observe(element));
loadReviews();
