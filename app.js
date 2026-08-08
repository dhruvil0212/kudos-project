const users = [
  { id: 'u1', name: 'Avery Shaw' },
  { id: 'u2', name: 'Jordan Lee' },
  { id: 'u3', name: 'Mina Patel' },
  { id: 'u4', name: 'Elliot Kim' },
  { id: 'u5', name: 'Casey Brooks' },
];
const CURRENT_USER = { id: 'me', name: 'You' };
const STORAGE_KEY = 'kudosFeed';

const recipientSelect = document.getElementById('recipient');
const messageInput = document.getElementById('message');
const messageCount = document.getElementById('message-count');
const kudosForm = document.getElementById('kudos-form');
const formError = document.getElementById('form-error');
const feedList = document.getElementById('kudos-feed');
const hiddenFeedList = document.getElementById('hidden-feed');
const feedEmpty = document.getElementById('feed-empty');
const hiddenEmpty = document.getElementById('hidden-empty');
const adminModeToggle = document.getElementById('admin-mode');
const hiddenPanel = document.getElementById('hidden-panel');

function populateRecipients() {
  users.forEach((user) => {
    const option = document.createElement('option');
    option.value = user.id;
    option.textContent = user.name;
    recipientSelect.appendChild(option);
  });
}

function loadKudos() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  try {
    const saved = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(saved)) {
      return [];
    }
    return saved.map((entry) => ({
      ...entry,
      is_visible: entry.hasOwnProperty('is_visible')
        ? Boolean(entry.is_visible)
        : entry.hasOwnProperty('hidden')
        ? !Boolean(entry.hidden)
        : true,
    }));
  } catch (error) {
    console.warn('Failed to parse stored kudos:', error);
    return [];
  }
}

function saveKudos(kudos) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(kudos));
    return true;
  } catch (error) {
    console.error('Failed to save kudos:', error);
    return false;
  }
}

function getVisibleKudos() {
  return loadKudos().filter((entry) => entry.is_visible);
}

function getHiddenKudos() {
  return loadKudos().filter((entry) => !entry.is_visible);
}

function createFeedItem(entry, isHidden) {
  const author = users.find((user) => user.id === entry.recipientId)?.name || 'Unknown user';
  const item = document.createElement('li');
  item.className = 'feed-item';
  item.innerHTML = `
    <header>
      <div>
        <div class="meta"><span class="sender">${escapeHtml(entry.senderName)}</span> gave kudos to <span class="recipient">${escapeHtml(author)}</span></div>
      </div>
      <div class="meta">${new Date(entry.timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</div>
    </header>
    <p>${escapeHtml(entry.message)}</p>
  `;

  if (adminModeToggle.checked) {
    const actions = document.createElement('div');
    actions.className = 'feed-actions';

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'feed-button delete';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => handleDelete(entry.id));
    actions.appendChild(deleteButton);

    if (isHidden) {
      const restoreButton = document.createElement('button');
      restoreButton.type = 'button';
      restoreButton.className = 'feed-button hide';
      restoreButton.textContent = 'Restore';
      restoreButton.addEventListener('click', () => handleRestore(entry.id));
      actions.appendChild(restoreButton);
    } else {
      const hideButton = document.createElement('button');
      hideButton.type = 'button';
      hideButton.className = 'feed-button hide';
      hideButton.textContent = 'Hide';
      hideButton.addEventListener('click', () => handleHide(entry.id));
      actions.appendChild(hideButton);
    }

    item.appendChild(actions);
  }

  return item;
}

function renderFeed() {
  const visibleKudos = getVisibleKudos();
  feedList.innerHTML = '';
  if (visibleKudos.length === 0) {
    feedEmpty.style.display = 'block';
  } else {
    feedEmpty.style.display = 'none';
    visibleKudos.forEach((entry) => feedList.appendChild(createFeedItem(entry, false)));
  }

  if (adminModeToggle.checked) {
    renderHiddenFeed();
  }
}

function showFormError(message) {
  formError.textContent = message;
}

function clearFormError() {
  formError.textContent = '';
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function handleHide(kudosId) {
  const kudos = loadKudos().map((entry) =>
    entry.id === kudosId ? { ...entry, is_visible: false } : entry
  );
  saveKudos(kudos);
  renderFeed();
}

function handleRestore(kudosId) {
  const kudos = loadKudos().map((entry) =>
    entry.id === kudosId ? { ...entry, is_visible: true } : entry
  );
  saveKudos(kudos);
  renderFeed();
}

function handleDelete(kudosId) {
  const kudos = loadKudos().filter((entry) => entry.id !== kudosId);
  saveKudos(kudos);
  renderFeed();
}

function renderHiddenFeed() {
  const hiddenKudos = getHiddenKudos();
  hiddenPanel.hidden = false;
  hiddenFeedList.innerHTML = '';
  if (hiddenKudos.length === 0) {
    hiddenEmpty.style.display = 'block';
  } else {
    hiddenEmpty.style.display = 'none';
    hiddenKudos.forEach((entry) => hiddenFeedList.appendChild(createFeedItem(entry, true)));
  }
}

function toggleAdminMode() {
  if (adminModeToggle.checked) {
    hiddenPanel.hidden = false;
  } else {
    hiddenPanel.hidden = true;
  }
  renderFeed();
}

adminModeToggle.addEventListener('change', toggleAdminMode);

messageInput.addEventListener('input', () => {
  messageCount.textContent = `${messageInput.value.length} / 250`;
  clearFormError();
});

recipientSelect.addEventListener('change', clearFormError);

kudosForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const recipientId = recipientSelect.value;
  const message = messageInput.value.trim();

  if (!recipientId || !message) {
    showFormError('Please select a colleague and enter a short message.');
    return;
  }

  const kudos = loadKudos();
  kudos.unshift({
    id: crypto.randomUUID(),
    senderId: CURRENT_USER.id,
    senderName: CURRENT_USER.name,
    recipientId,
    message,
    timestamp: new Date().toISOString(),
    is_visible: true,
  });

  if (!saveKudos(kudos.slice(0, 30))) {
    showFormError('Unable to save kudos. Please try again.');
    return;
  }

  clearFormError();
  renderFeed();
  kudosForm.reset();
  messageCount.textContent = '0 / 250';
});

populateRecipients();
renderFeed();
