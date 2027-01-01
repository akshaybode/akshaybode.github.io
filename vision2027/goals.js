const groups = [
  {
    title: 'Health & fitness',
    icon: 'M20 12 12 20 4 12C-2 5 7-1 12 6c5-7 14-1 8 6ZM3 12h5l2-4 3 8 2-4h6',
    goals: [
      { id: 'bike', title: 'Buy my dream bicycle' },
      { id: 'ride', title: 'Cycle 2,027 km', target: 2027, unit: 'km', step: 0.01 },
      { id: 'race', title: 'Finish a marathon' },
      { id: 'fitness', title: 'Build an athletic physique' }
    ]
  },
  {
    title: 'Career & finances',
    icon: 'M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3',
    goals: [
      { id: 'job', title: 'Land my dream data engineering job' },
      { id: 'income', title: 'Double my income' },
      { id: 'savings', title: 'Save six months of living expenses' },
      { id: 'side', title: 'Build a second income stream' }
    ]
  },
  {
    title: 'Content creation',
    icon: 'M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    goals: [
      { id: 'reels', title: 'Publish 100 reels', target: 100, unit: 'reels' },
      { id: 'followers', title: 'Reach 5,000 Instagram followers', target: 5000, unit: 'followers', totalOnly: true }
    ]
  },
  {
    title: 'Travel & adventure',
    icon: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7z',
    goals: [
      { id: 'abroad', title: 'Travel internationally' },
      { id: 'trek', title: 'Trek in the Himalayas' },
      { id: 'family', title: 'Take my parents on vacation' },
      { id: 'places', title: 'Explore 12 new places', target: 12, unit: 'places' }
    ]
  },
  {
    title: 'Personal growth',
    icon: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
    goals: [
      { id: 'books', title: 'Read 12 books', target: 12, unit: 'books' },
      { id: 'speak', title: 'Speak confidently in front of an audience' }
    ]
  }
];

const $ = selector => document.querySelector(selector);
const goals = groups.flatMap(group => group.goals);
const format = value => value.toLocaleString('en-US');
const storageKey = 'akshay.vision2027.v1';
const warning = 'Browser storage is unavailable. Changes may be lost when you leave this page.';

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    $('#save-status').textContent = warning;
    return {};
  }
}

let state = loadProgress();
const amountFor = goal => state[goal.id]?.amount || 0;
const completed = goal => state[goal.id]?.checked || amountFor(goal) >= goal.target;
const displayed = goal => state[goal.id]?.checked ? goal.target : amountFor(goal);

function save(goal, value) {
  state[goal.id] = value;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    $('#save-status').textContent = warning;
  }
  refresh();
}

function refresh() {
  const count = goals.filter(completed).length;
  $('progress').max = goals.length;
  $('progress').value = count;
  $('#summary').innerHTML = `<b>${count} of ${goals.length}</b> goals completed`;
  $('#percent').textContent = Math.round(count / goals.length * 100) + '%';
  for (const goal of goals) {
    goal.checkbox.checked = completed(goal);
    if (!goal.target) continue;
    const text = `${format(displayed(goal))} / ${format(goal.target)}${goal.id === 'ride' ? ' km' : ''}`;
    goal.counter.querySelector('span').textContent = text;
    goal.counter.setAttribute('aria-label', `Update progress for ${goal.title}, ${text}`);
  }
}

const editor = $('#editor');
const form = $('#update');
const input = $('#amount');
let editing;

function setMode() {
  const adding = form.elements.mode.value === 'add';
  $('#prompt').textContent = (adding ? 'Add ' : 'Total ') + editing.unit;
  input.min = adding ? input.step : 0;
  input.value = adding ? '' : displayed(editing);
}

function openEditor(goal) {
  editing = goal;
  $('#edit-title').textContent = goal.title;
  $('#current').textContent = `${format(displayed(goal))} of ${format(goal.target)} ${goal.unit}`;
  $('#modes').hidden = Boolean(goal.totalOnly);
  form.elements.mode.value = goal.totalOnly || completed(goal) ? 'set' : 'add';
  input.step = goal.step || 1;
  input.inputMode = goal.step ? 'decimal' : 'numeric';
  setMode();
  editor.showModal();
  input.focus();
  input.select();
}

$('#modes').onchange = setMode;
$('#cancel').onclick = () => editor.close();
form.onsubmit = event => {
  event.preventDefault();
  const base = form.elements.mode.value === 'add' ? displayed(editing) : 0;
  save(editing, { amount: Math.round((base + input.valueAsNumber) * 100) / 100 });
  editor.close();
};

for (const group of groups) {
  const section = document.createElement('section');
  section.className = 'group';
  section.innerHTML = `<h2><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${group.icon}"/></svg>${group.title}</h2>`;
  for (const goal of group.goals) {
    const row = document.createElement('div');
    row.className = 'goal';
    row.innerHTML = `<label><input type="checkbox"><span>${goal.title}</span></label>`;
    goal.checkbox = row.querySelector('input');
    goal.checkbox.onchange = () => {
      // Preserve a logged total when undoing a manual check.
      if (!goal.checkbox.checked && amountFor(goal) >= goal.target) {
        goal.checkbox.checked = true;
        openEditor(goal);
        return;
      }
      save(goal, { amount: amountFor(goal), checked: goal.checkbox.checked });
    };
    if (goal.target) {
      goal.counter = document.createElement('button');
      goal.counter.className = 'counter';
      goal.counter.setAttribute('aria-haspopup', 'dialog');
      goal.counter.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 21 5-1L21 7l-4-4L4 16zM14 6l4 4"/></svg>';
      goal.counter.onclick = () => openEditor(goal);
      row.append(goal.counter);
    }
    section.append(row);
  }
  $('#list').append(section);
}

refresh();
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    state = loadProgress();
    refresh();
  }
});
$('#expand').onclick = () => $('#viewer').showModal();
$('#viewer').onclick = event => {
  if (event.target === $('#viewer')) $('#viewer').close();
};
