// VYRNOK project planner — optional mailto handoff. No network or storage.
// Set this only to an active business email approved for public use.
export const BUSINESS_EMAIL = 'vyrnokai@gmail.com';

export function emailDraft(brief, recipient = BUSINESS_EMAIL) {
  const address = recipient.trim();
  if (!address) return { state: 'disabled' };
  const valid = /^[a-z0-9]+(?:[._+-][a-z0-9]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
  if (address.length > 254 || address.split('@')[0].length > 64 || !valid.test(address)) {
    return { state: 'disabled' };
  }
  const text = brief.trim();
  if (!text) return { state: 'empty', address };
  const body = text.replace(/\r\n?|\n/g, '\r\n');
  const subject = encodeURIComponent('VYRNOK project enquiry');
  const href = 'mailto:' + address.replaceAll('+', '%2B') + '?subject=' + subject +
    '&body=' + encodeURIComponent(body.toWellFormed());
  // A conservative limit for clients that truncate longer mailto links.
  return href.length > 1800 ? { state: 'long', address } : { state: 'ready', address, href };
}

// Mount once beside the existing Copy brief action, within the review panel.
// Reuse the project's button classes. Keep the existing copy/edit and unsent notice.
// Call refresh() after programmatic changes to the editable brief.
export function mountEmailDraft({ container, draft, buttonClass = '', recipient = BUSINESS_EMAIL }) {
  const group = document.createElement('div');
  const action = document.createElement('a');
  const hint = document.createElement('p');
  action.className = buttonClass;
  action.textContent = 'Open email draft';
  group.append(action, hint);
  container.append(group);
  function refresh() {
    const data = emailDraft(draft.value, recipient);
    group.hidden = data.state === 'disabled';
    action.hidden = data.state !== 'ready';
    if (data.state === 'ready') {
      action.href = data.href;
      hint.textContent = 'To ' + data.address + ' · Review and send in your email app. If it does not open, copy your brief and email it directly.';
    } else {
      action.removeAttribute('href');
      hint.textContent = data.state === 'long'
        ? 'This brief is too long for an email link. Copy it and email it to ' + data.address + '.'
        : data.state === 'empty' ? 'Add a project description to prepare an email.' : '';
    }
  }
  draft.addEventListener('input', refresh);
  refresh();
  return refresh;
}
