const STORAGE_KEY = 'business-card-vault.contacts';
const fields = ['name', 'role', 'company', 'email', 'phone', 'website', 'linkedin', 'instagram', 'social', 'notes'];
const dialog = document.querySelector('#contact-dialog');
const form = document.querySelector('#contact-form');
const list = document.querySelector('#contact-list');
const search = document.querySelector('#search');
const count = document.querySelector('#contact-count');
const statusMessage = document.querySelector('#status-message');
const dialogTitle = document.querySelector('#dialog-title');
let contacts = loadContacts();

function loadContacts() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter((contact) =>
      contact && typeof contact === 'object' && typeof contact.id === 'string' &&
      fields.every((field) => typeof contact[field] === 'string')
    ) : [];
  } catch {
    statusMessage.textContent = 'Your browser storage is unavailable. Changes may not be saved.';
    return [];
  }
}

function persistContacts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    statusMessage.textContent = '';
  } catch {
    statusMessage.textContent = 'Unable to save changes in this browser. Check available storage space.';
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function safeWebAddress(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function appendLink(container, label, value, protocol) {
  if (!value) return;
  const link = document.createElement('a');
  link.textContent = label;
  if (protocol) {
    const encodedValue = encodeURIComponent(value);
    const destination = protocol === 'mailto'
      ? encodedValue.replace(/%40/gi, '@')
      : encodedValue.replace(/%2B/gi, '+');
    link.href = `${protocol}:${destination}`;
  } else {
    const address = safeWebAddress(value);
    if (!address) {
      container.append(makeElement('span', '', label));
      return;
    }
    link.href = address;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  container.append(link);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
}

function renderContact(contact) {
  const card = makeElement('article', 'contact-card');
  const top = makeElement('div', 'card-top');
  top.append(makeElement('div', 'avatar', initials(contact.name)));
  const actions = makeElement('div', 'card-actions');

  const edit = makeElement('button', 'icon-button', '✎');
  edit.type = 'button';
  edit.setAttribute('aria-label', `Edit ${contact.name}`);
  edit.addEventListener('click', () => openContactForm(contact));

  const remove = makeElement('button', 'icon-button', '×');
  remove.type = 'button';
  remove.setAttribute('aria-label', `Delete ${contact.name}`);
  remove.addEventListener('click', () => {
    if (!window.confirm(`Remove ${contact.name} from your vault?`)) return;
    contacts = contacts.filter((item) => item.id !== contact.id);
    persistContacts();
    renderContacts();
  });
  actions.append(edit, remove);
  top.append(actions);
  card.append(top);

  card.append(makeElement('h3', 'contact-name', contact.name));
  const meta = makeElement('p', 'contact-meta');
  [contact.role, contact.company].filter(Boolean).forEach((value) => meta.append(makeElement('span', '', value)));
  card.append(meta, makeElement('div', 'card-divider'));

  const links = makeElement('div', 'contact-links');
  appendLink(links, 'Email', contact.email, 'mailto');
  appendLink(links, 'Call', contact.phone.replace(/[^\d+*#,;]/g, ''), 'tel');
  appendLink(links, 'Website', contact.website);
  appendLink(links, 'LinkedIn', contact.linkedin);
  appendLink(links, 'Instagram', contact.instagram);
  appendLink(links, 'Social', contact.social);
  if (!links.childElementCount) links.append(makeElement('span', '', 'No contact links yet'));
  card.append(links);

  if (contact.notes) card.append(makeElement('p', 'contact-note', contact.notes));
  return card;
}

function renderContacts() {
  const query = search.value.trim().toLocaleLowerCase();
  const matches = contacts.filter((contact) =>
    fields.some((field) => contact[field].toLocaleLowerCase().includes(query))
  );
  count.textContent = String(contacts.length);
  list.replaceChildren();

  if (matches.length) {
    matches.forEach((contact) => list.append(renderContact(contact)));
    return;
  }

  const empty = makeElement('div', 'empty-state');
  empty.append(makeElement('div', 'empty-icon', query ? '⌕' : '✳'));
  empty.append(makeElement('h3', '', query ? 'No connections found' : 'Your vault is ready'));
  empty.append(makeElement(
    'p',
    '',
    query ? 'Try another name, company, keyword, or social profile.' : 'Add someone you met and keep the details close.'
  ));
  list.append(empty);
}

function openContactForm(contact) {
  form.reset();
  form.dataset.contactId = contact?.id || '';
  dialogTitle.textContent = contact ? 'Edit connection' : 'A new connection';
  fields.forEach((field) => {
    form.elements.namedItem(field).value = contact?.[field] || '';
  });
  dialog.showModal();
  form.elements.namedItem('name').focus();
}

document.querySelector('#add-contact').addEventListener('click', () => openContactForm());
document.querySelector('.close-button').addEventListener('click', () => dialog.close());
document.querySelector('#cancel-form').addEventListener('click', () => dialog.close());
search.addEventListener('input', renderContacts);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const contact = { id: form.dataset.contactId || `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  fields.forEach((field) => {
    contact[field] = form.elements.namedItem(field).value.trim();
  });

  if (form.dataset.contactId) {
    contacts = contacts.map((item) => item.id === contact.id ? contact : item);
  } else {
    contacts.unshift(contact);
  }

  persistContacts();
  dialog.close();
  renderContacts();
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    search.focus();
  }
});

renderContacts();
