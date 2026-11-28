/* ==========================================================================
   Sales Management Dashboard — application logic
   Vanilla JS. No build step, no dependencies. State lives in localStorage.
   ========================================================================== */

const STORAGE_KEY = 'sales-dashboard:v1';

const STAGES = ['Prospecting', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const PROBABILITY = {
    Prospecting: 0.1,
    Qualified: 0.3,
    Proposal: 0.5,
    Negotiation: 0.7,
    Won: 1,
    Lost: 0,
};
const OPEN_STAGES = STAGES.filter((s) => s !== 'Won' && s !== 'Lost');

/* ---------- Formatting ---------- */

const money = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

const moneyCompact = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
});

const fmtMoney = (n) => money.format(Number(n) || 0);
const fmtCompact = (n) => moneyCompact.format(Number(n) || 0);

function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
}

function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/* ---------- Dates ---------- */

function todayISO() {
    const d = new Date();
    return toISODate(d);
}

function toISODate(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDate(iso) {
    if (!iso) return null;
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function daysFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return toISODate(d);
}

function monthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatDate(iso) {
    const d = parseDate(iso);
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ---------- State ---------- */

function seedState() {
    const c1 = uid();
    const c2 = uid();
    const c3 = uid();
    const c4 = uid();

    return {
        contacts: [
            { id: c1, name: 'Ishant Sharma', company: 'Hosho Digital', email: 'ishantsharma@gmail.com', phone: '+91 98110 22114' },
            { id: c2, name: 'Prashant Jakhmola', company: 'Priyanshu Shivam', email: 'prashantjakhmola@gmail.com', phone: '+91 98730 45510' },
            { id: c3, name: 'Kavya Menon', company: 'Kavya Retail', email: 'kavya@kavyaretail.in', phone: '' },
            { id: c4, name: 'Aditya Rao', company: 'Aditya Logistics', email: 'aditya@adityalogistics.in', phone: '' },
        ],
        deals: [
            { id: uid(), title: 'Hosho Digital — annual licence', contactId: c1, value: 800000, stage: 'Negotiation', closeDate: daysFromNow(14), closedAt: null },
            { id: uid(), title: 'Priyanshu Shivam — sales officer rollout', contactId: c2, value: 450000, stage: 'Proposal', closeDate: daysFromNow(30), closedAt: null },
            { id: uid(), title: 'Kavya Retail — pilot programme', contactId: c3, value: 300000, stage: 'Qualified', closeDate: daysFromNow(45), closedAt: null },
            { id: uid(), title: 'Hosho Digital — onboarding', contactId: c1, value: 250000, stage: 'Won', closeDate: daysFromNow(-20), closedAt: daysFromNow(-20) },
            { id: uid(), title: 'Northwind — renewal', contactId: c3, value: 620000, stage: 'Won', closeDate: daysFromNow(-75), closedAt: daysFromNow(-75) },
            { id: uid(), title: 'Aditya Logistics — expansion', contactId: c4, value: 180000, stage: 'Lost', closeDate: daysFromNow(-40), closedAt: daysFromNow(-40) },
            { id: uid(), title: 'Ishant Sharma — support add-on', contactId: c1, value: 120000, stage: 'Prospecting', closeDate: daysFromNow(60), closedAt: null },
        ],
        activities: [
            { id: uid(), title: 'Meeting with Hosho Digital', contactId: c1, dueDate: daysFromNow(0), done: false },
            { id: uid(), title: 'Follow up with Priyanshu Shivam', contactId: c2, dueDate: daysFromNow(1), done: false },
            { id: uid(), title: 'Send proposal to Kavya Retail', contactId: c3, dueDate: daysFromNow(-2), done: true },
        ],
    };
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return seedState();
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.contacts) || !Array.isArray(parsed.deals) || !Array.isArray(parsed.activities)) {
            return seedState();
        }
        return parsed;
    } catch (err) {
        console.warn('Could not read saved data, starting from the demo set.', err);
        return seedState();
    }
}

let state = loadState();

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
        toast('Could not save — browser storage is full or blocked.');
        console.error(err);
    }
}

/* ---------- Derived numbers ---------- */

function contactName(id) {
    const c = state.contacts.find((x) => x.id === id);
    return c ? c.name : '—';
}

function openDeals() {
    return state.deals.filter((d) => OPEN_STAGES.includes(d.stage));
}

function pipelineValue() {
    return openDeals().reduce((sum, d) => sum + Number(d.value || 0), 0);
}

function weightedValue() {
    return openDeals().reduce((sum, d) => sum + Number(d.value || 0) * (PROBABILITY[d.stage] || 0), 0);
}

function wonDeals() {
    return state.deals.filter((d) => d.stage === 'Won');
}

function dealsClosedInMonth(date) {
    const key = monthKey(date);
    return state.deals.filter((d) => {
        if (!d.closedAt) return false;
        const closed = parseDate(d.closedAt);
        return closed && monthKey(closed) === key;
    });
}

/* ---------- Rendering: dashboard ---------- */

function renderDashboard() {
    const now = new Date();
    const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    document.getElementById('dashboard-period').textContent = monthLabel;

    const open = openDeals();
    document.getElementById('kpi-pipeline').textContent = fmtCompact(pipelineValue());
    document.getElementById('kpi-pipeline-note').textContent =
        open.length === 1 ? '1 open deal' : `${open.length} open deals`;

    document.getElementById('kpi-weighted').textContent = fmtCompact(weightedValue());

    const wonThisMonth = dealsClosedInMonth(now).filter((d) => d.stage === 'Won');
    const wonValue = wonThisMonth.reduce((sum, d) => sum + Number(d.value || 0), 0);
    document.getElementById('kpi-won').textContent = fmtCompact(wonValue);
    document.getElementById('kpi-won-note').textContent =
        wonThisMonth.length === 1 ? '1 deal closed' : `${wonThisMonth.length} deals closed`;

    const won = state.deals.filter((d) => d.stage === 'Won').length;
    const lost = state.deals.filter((d) => d.stage === 'Lost').length;
    const rate = won + lost === 0 ? null : Math.round((won / (won + lost)) * 100);
    document.getElementById('kpi-winrate').textContent = rate === null ? '—' : `${rate}%`;
    document.getElementById('kpi-winrate-note').textContent =
        won + lost === 0 ? 'No closed deals yet' : `${won} won · ${lost} lost`;

    renderRevenueChart();
    renderFunnel();
}

/* ---------- Rendering: charts ---------- */

function lastSixMonths() {
    const months = [];
    const d = new Date();
    d.setDate(1);
    for (let i = 5; i >= 0; i -= 1) {
        const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
        months.push(m);
    }
    return months;
}

function niceMax(value) {
    if (value <= 0) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(value)));
    const scaled = value / pow;
    const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
    return step * pow;
}

function renderRevenueChart() {
    const host = document.getElementById('chart-revenue');
    const months = lastSixMonths();
    const data = months.map((m) => {
        const key = monthKey(m);
        const total = state.deals
            .filter((d) => d.stage === 'Won' && d.closedAt && monthKey(parseDate(d.closedAt)) === key)
            .reduce((sum, d) => sum + Number(d.value || 0), 0);
        return { label: m.toLocaleDateString('en-IN', { month: 'short' }), total };
    });

    const W = 560;
    const H = 210;
    const padL = 52;
    const padR = 10;
    const padT = 16;
    const padB = 30;
    const max = niceMax(Math.max(...data.map((d) => d.total), 1));
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const slot = plotW / data.length;
    const barW = Math.min(54, slot * 0.55);

    const bars = data.map((d, i) => {
        const h = max === 0 ? 0 : (d.total / max) * plotH;
        const x = padL + slot * i + (slot - barW) / 2;
        const y = padT + plotH - h;
        const labelY = y - 6;
        return `
            <rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(h, d.total > 0 ? 2 : 0).toFixed(1)}" rx="4" fill="var(--brand)">
                <title>${esc(d.label)}: ${esc(fmtMoney(d.total))}</title>
            </rect>
            ${d.total > 0 ? `<text class="axis" x="${(x + barW / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle">${esc(fmtCompact(d.total))}</text>` : ''}
            <text class="axis" x="${(x + barW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(d.label)}</text>`;
    }).join('');

    const ticks = [0, 0.5, 1].map((f) => {
        const y = padT + plotH - f * plotH;
        return `
            <line class="grid-line" x1="${padL}" x2="${W - padR}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"></line>
            <text class="axis" x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${esc(fmtCompact(max * f))}</text>`;
    }).join('');

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${ticks}${bars}</svg>`;
}

function renderFunnel() {
    const host = document.getElementById('chart-funnel');
    const rows = STAGES.filter((s) => s !== 'Lost').map((stage) => {
        const deals = state.deals.filter((d) => d.stage === stage);
        return { stage, count: deals.length, value: deals.reduce((sum, d) => sum + Number(d.value || 0), 0) };
    });
    const max = Math.max(...rows.map((r) => r.value), 1);

    host.innerHTML = rows.map((r) => {
        const pct = Math.max((r.value / max) * 100, r.value > 0 ? 3 : 0);
        return `
            <div class="funnel-row">
                <span class="funnel-label">${esc(r.stage)}</span>
                <span class="funnel-track"><span class="funnel-fill" style="width:${pct.toFixed(1)}%"></span></span>
                <span class="funnel-value">${esc(fmtCompact(r.value))}</span>
            </div>`;
    }).join('');
}

function renderWinLoss() {
    const host = document.getElementById('chart-winloss');
    if (!host) return;
    const wonValue = wonDeals().reduce((s, d) => s + Number(d.value || 0), 0);
    const lostValue = state.deals.filter((d) => d.stage === 'Lost').reduce((s, d) => s + Number(d.value || 0), 0);
    const max = Math.max(wonValue, lostValue, 1);

    const row = (label, value, color) => `
        <div class="funnel-row">
            <span class="funnel-label">${esc(label)}</span>
            <span class="funnel-track"><span class="funnel-fill" style="width:${((value / max) * 100).toFixed(1)}%;background:${color}"></span></span>
            <span class="funnel-value">${esc(fmtCompact(value))}</span>
        </div>`;

    host.innerHTML = row('Won', wonValue, 'var(--good)') + row('Lost', lostValue, 'var(--bad)');
}

function renderTopDeals() {
    const list = document.getElementById('top-deals');
    const empty = document.getElementById('top-deals-empty');
    const top = [...state.deals].sort((a, b) => Number(b.value) - Number(a.value)).slice(0, 5);

    list.innerHTML = top.map((d) => `
        <li>${esc(d.title)} <span class="rank-value">— ${esc(fmtMoney(d.value))} · ${esc(d.stage)}</span></li>
    `).join('');
    empty.classList.toggle('is-hidden', top.length > 0);
}

/* ---------- Rendering: tables ---------- */

function stageClass(stage) {
    if (stage === 'Won') return 'stage-won';
    if (stage === 'Lost') return 'stage-lost';
    if (stage === 'Negotiation') return 'stage-neg';
    return 'stage-open';
}

function renderDeals() {
    const body = document.getElementById('deals-body');
    const empty = document.getElementById('deals-empty');
    const deals = [...state.deals].sort((a, b) => {
        const order = (s) => (s === 'Won' || s === 'Lost' ? 1 : 0);
        return order(a.stage) - order(b.stage) || Number(b.value) - Number(a.value);
    });

    body.innerHTML = deals.map((d) => `
        <tr data-id="${esc(d.id)}">
            <td>${esc(d.title)}</td>
            <td>${esc(contactName(d.contactId))}</td>
            <td class="num">${esc(fmtMoney(d.value))}</td>
            <td>
                <select class="stage-select ${stageClass(d.stage)}" data-action="stage" aria-label="Stage for ${esc(d.title)}">
                    ${STAGES.map((s) => `<option value="${esc(s)}"${s === d.stage ? ' selected' : ''}>${esc(s)}</option>`).join('')}
                </select>
            </td>
            <td>${esc(formatDate(d.closeDate))}</td>
            <td class="num">
                <button type="button" class="btn btn-ghost btn-small" data-action="edit">Edit</button>
                <button type="button" class="btn btn-danger btn-small" data-action="delete">Delete</button>
            </td>
        </tr>
    `).join('');

    empty.classList.toggle('is-hidden', deals.length > 0);
    renderContactOptions();
}

function renderContacts() {
    const body = document.getElementById('contacts-body');
    const empty = document.getElementById('contacts-empty');

    body.innerHTML = state.contacts.map((c) => {
        const count = state.deals.filter((d) => d.contactId === c.id).length;
        return `
            <tr data-id="${esc(c.id)}">
                <td>${esc(c.name)}</td>
                <td>${esc(c.company || '—')}</td>
                <td>${esc(c.email)}</td>
                <td>${esc(c.phone || '—')}</td>
                <td class="num">${count}</td>
                <td class="num">
                    <button type="button" class="btn btn-ghost btn-small" data-action="edit">Edit</button>
                    <button type="button" class="btn btn-danger btn-small" data-action="delete">Delete</button>
                </td>
            </tr>`;
    }).join('');

    empty.classList.toggle('is-hidden', state.contacts.length > 0);
    renderContactOptions();
}

function renderContactOptions() {
    const options = ['<option value="">— none —</option>']
        .concat(state.contacts.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`))
        .join('');

    ['deal-contact', 'activity-contact'].forEach((id) => {
        const select = document.getElementById(id);
        if (!select) return;
        const previous = select.value;
        select.innerHTML = options;
        if (previous && state.contacts.some((c) => c.id === previous)) select.value = previous;
    });
}

function renderActivities() {
    const list = document.getElementById('activities-list');
    const empty = document.getElementById('activities-empty');
    const items = [...state.activities].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
    });

    list.innerHTML = items.map((a) => `
        <li class="${a.done ? 'done' : ''}" data-id="${esc(a.id)}">
            <input type="checkbox" ${a.done ? 'checked' : ''} data-action="toggle" aria-label="Mark ${esc(a.title)} done">
            <span>
                <span class="activity-title">${esc(a.title)}</span>
                <span class="activity-meta"> — ${esc(contactName(a.contactId))} · ${esc(formatDate(a.dueDate))}</span>
            </span>
            <span class="spacer"></span>
            <button type="button" class="btn btn-danger btn-small" data-action="delete">Delete</button>
        </li>
    `).join('');

    empty.classList.toggle('is-hidden', items.length > 0);
}

function renderAll() {
    renderDashboard();
    renderDeals();
    renderContacts();
    renderActivities();
    renderWinLoss();
    renderTopDeals();
}

/* ---------- Delete confirmation (two-tap, no native dialog) ---------- */

const pending = { id: null, timer: null };

function armedFor(id, button) {
    if (pending.id === id) {
        clearTimeout(pending.timer);
        pending.id = null;
        return true;
    }

    clearTimeout(pending.timer);
    pending.id = id;

    const label = button.textContent;
    button.textContent = 'Confirm?';
    button.classList.add('btn-confirm');

    pending.timer = setTimeout(() => {
        button.textContent = label;
        button.classList.remove('btn-confirm');
        pending.id = null;
    }, 4000);

    return false;
}

/* ---------- Toasts ---------- */

let toastTimer = null;
function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- Deal form ---------- */

let editingDealId = null;

function resetDealForm() {
    editingDealId = null;
    document.getElementById('deal-form').reset();
    document.getElementById('deal-submit').textContent = 'Add deal';
    document.getElementById('deal-cancel').classList.add('is-hidden');
}

document.getElementById('deal-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const title = String(data.get('title') || '').trim();
    const value = Number(data.get('value'));
    const stage = String(data.get('stage') || 'Prospecting');
    const contactId = String(data.get('contactId') || '');
    const closeDate = String(data.get('closeDate') || '');

    const valid = title.length > 0 && Number.isFinite(value) && value >= 0;
    if (!valid) {
        toast('A deal needs a name and a value.');
        return;
    }

    const closedAt = stage === 'Won' || stage === 'Lost' ? (editingDealId
        ? (state.deals.find((d) => d.id === editingDealId) || {}).closedAt || todayISO()
        : todayISO()) : null;

    if (editingDealId) {
        const deal = state.deals.find((d) => d.id === editingDealId);
        Object.assign(deal, { title, value, stage, contactId, closeDate, closedAt });
        toast('Deal updated.');
    } else {
        state.deals.push({ id: uid(), title, value, stage, contactId, closeDate, closedAt });
        toast('Deal added.');
    }

    save();
    resetDealForm();
    renderAll();
});

document.getElementById('deal-cancel').addEventListener('click', resetDealForm);

document.getElementById('deals-body').addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (!row) return;
    const id = row.dataset.id;
    const action = event.target.dataset.action;
    const deal = state.deals.find((d) => d.id === id);
    if (!deal) return;

    if (action === 'delete') {
        if (!armedFor(id, event.target)) {
            toast('Tap again to delete this deal.');
            return;
        }
        state.deals = state.deals.filter((d) => d.id !== id);
        save();
        renderAll();
        toast('Deal deleted.');
    }

    if (action === 'edit') {
        editingDealId = id;
        document.getElementById('deal-title').value = deal.title;
        document.getElementById('deal-contact').value = deal.contactId || '';
        document.getElementById('deal-value').value = deal.value;
        document.getElementById('deal-stage').value = deal.stage;
        document.getElementById('deal-close').value = deal.closeDate || '';
        document.getElementById('deal-submit').textContent = 'Save deal';
        document.getElementById('deal-cancel').classList.remove('is-hidden');
        document.getElementById('deal-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});

document.getElementById('deals-body').addEventListener('change', (event) => {
    if (event.target.dataset.action !== 'stage') return;
    const row = event.target.closest('tr[data-id]');
    const deal = state.deals.find((d) => d.id === row.dataset.id);
    if (!deal) return;
    deal.stage = event.target.value;
    deal.closedAt = deal.stage === 'Won' || deal.stage === 'Lost'
        ? deal.closedAt || todayISO()
        : null;
    save();
    renderAll();
    toast(`Moved to ${deal.stage}.`);
});

/* ---------- Contact form ---------- */

let editingContactId = null;

function resetContactForm() {
    editingContactId = null;
    document.getElementById('contact-form').reset();
    document.getElementById('contact-submit').textContent = 'Add contact';
    document.getElementById('contact-cancel').classList.add('is-hidden');
}

document.getElementById('contact-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const company = String(data.get('company') || '').trim();

    if (!name || !email) {
        toast('A contact needs a name and an email.');
        return;
    }

    if (editingContactId) {
        const contact = state.contacts.find((c) => c.id === editingContactId);
        Object.assign(contact, { name, email, phone, company });
        toast('Contact updated.');
    } else {
        state.contacts.push({ id: uid(), name, email, phone, company });
        toast('Contact added.');
    }

    save();
    resetContactForm();
    renderAll();
});

document.getElementById('contact-cancel').addEventListener('click', resetContactForm);

document.getElementById('contacts-body').addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (!row) return;
    const id = row.dataset.id;
    const action = event.target.dataset.action;
    const contact = state.contacts.find((c) => c.id === id);
    if (!contact) return;

    if (action === 'delete') {
        const related = state.deals.filter((d) => d.contactId === id).length
            + state.activities.filter((a) => a.contactId === id).length;
        if (!armedFor(id, event.target)) {
            toast(related > 0
                ? `Tap again to delete — ${related} linked item(s) will lose the link.`
                : 'Tap again to delete this contact.');
            return;
        }
        state.contacts = state.contacts.filter((c) => c.id !== id);
        save();
        renderAll();
        toast('Contact deleted.');
    }

    if (action === 'edit') {
        editingContactId = id;
        document.getElementById('contact-name').value = contact.name;
        document.getElementById('contact-email').value = contact.email;
        document.getElementById('contact-phone').value = contact.phone || '';
        document.getElementById('contact-company').value = contact.company || '';
        document.getElementById('contact-submit').textContent = 'Save contact';
        document.getElementById('contact-cancel').classList.remove('is-hidden');
        document.getElementById('contact-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});

/* ---------- Activity form ---------- */

document.getElementById('activity-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    if (!title) {
        toast('Give the activity a name.');
        return;
    }
    state.activities.push({
        id: uid(),
        title,
        contactId: String(data.get('contactId') || ''),
        dueDate: String(data.get('dueDate') || '') || todayISO(),
        done: false,
    });
    save();
    form.reset();
    renderActivities();
    toast('Activity added.');
});

document.getElementById('activities-list').addEventListener('click', (event) => {
    const item = event.target.closest('li[data-id]');
    if (!item) return;
    const id = item.dataset.id;
    const action = event.target.dataset.action;
    const activity = state.activities.find((a) => a.id === id);
    if (!activity) return;

    if (action === 'toggle') {
        activity.done = event.target.checked;
        save();
        renderActivities();
    }

    if (action === 'delete') {
        if (!armedFor(id, event.target)) {
            toast('Tap again to remove this activity.');
            return;
        }
        state.activities = state.activities.filter((a) => a.id !== id);
        save();
        renderActivities();
        toast('Activity removed.');
    }
});

/* ---------- Footer ---------- */

document.getElementById('reset-data').addEventListener('click', (event) => {
    if (!armedFor('reset', event.target)) {
        toast('Tap again to replace everything with the demo data.');
        return;
    }
    state = seedState();
    save();
    renderAll();
    toast('Demo data restored.');
});

/* ---------- Boot ---------- */

document.getElementById('year').textContent = String(new Date().getFullYear());
renderAll();
