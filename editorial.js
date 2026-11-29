const theme = document.querySelector('[data-theme-toggle]');
if (theme) {
  theme.hidden = false;
  const sync = () => theme.setAttribute('aria-label', `Switch to ${document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'} theme`);
  sync();
  theme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('cm4-theme', next); } catch {}
    sync();
  });
}
const search = document.querySelector('#people-search');
if (search) {
  search.closest('.directory-search').hidden = false;
  const rows = [...document.querySelectorAll('.participant-directory-card, .participant-student-list > li')];
  const key = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const words = rows.map(row => key(row.textContent));
  const filter = () => {
    const terms = key(search.value).trim().split(/\s+/).filter(Boolean);
    rows.forEach((row, i) => { row.hidden = !terms.every(term => words[i].includes(term)); });
    document.querySelectorAll('.participant-group').forEach(group => { group.hidden = !group.querySelector('.participant-directory-card:not([hidden]), .participant-student-list > li:not([hidden])'); });
    document.querySelector('#people-results').textContent = terms.length ? (rows.some(row => !row.hidden) ? 'Showing matching participants.' : 'No matching participants.') : '';
  };
  search.addEventListener('input', filter);
  filter();
}

const programmeSearch = document.querySelector('[data-programme-search]');
if (programmeSearch) {
  const input = programmeSearch.querySelector('input');
  const status = programmeSearch.querySelector('[role="status"]');
  const scope = programmeSearch.closest('.page-section, main');
  const nav = scope.querySelector('.day-nav');
  const key = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const days = [...scope.querySelectorAll('.day')].map(day => {
    const date = day.querySelector('.day-name').textContent;
    const link = nav?.querySelector('a[href="#' + day.id + '"]');
    const entries = [...day.querySelectorAll('.schedule > li')].map(node => {
      const heading = node.querySelector('.session-heading, .single-lecture');
      const poster = node.querySelector('.poster-fold');
      const summary = poster ? [...poster.parentElement.children].filter(child => child !== poster).map(child => child.textContent).join(' ') : '';
      const header = poster ? node.querySelector('time').textContent + ' ' + summary : heading?.textContent ?? node.textContent;
      const selector = poster ? '.poster-list > li' : '.talks > li';
      const rows = [...node.querySelectorAll(selector)].map(row => ({ node: row, text: key(date + ' ' + row.textContent) }));
      return { node, poster, rows, text: key(date + ' ' + header) };
    });
    return { day, link, entries };
  });

  let previousOpen;
  const filter = () => {
    const words = key(input.value).trim().split(/\s+/).filter(Boolean);
    const active = words.length > 0;
    const matches = text => words.every(word => /^\d+$/.test(word) ? text.split(/\D+/).includes(word) : text.includes(word));
    if (active && !previousOpen) {
      previousOpen = new Map(days.flatMap(({entries}) => entries.filter(entry => entry.poster).map(({poster}) => [poster, poster.open])));
    }
    let found = false;
    for (const {day, link, entries} of days) {
      let dayMatches = false;
      for (const {node, poster, rows, text} of entries) {
        const headerMatches = matches(text);
        let rowMatches = false;
        for (const row of rows) {
          row.node.hidden = active && !headerMatches && !matches(row.text);
          rowMatches ||= !row.node.hidden;
        }
        node.hidden = active && !headerMatches && !rowMatches;
        dayMatches ||= !node.hidden;
        if (poster) {
          if (active) poster.open = !node.hidden;
          else if (previousOpen) poster.open = previousOpen.get(poster);
        }
      }
      day.hidden = !dayMatches;
      if (link) link.hidden = day.hidden;
      found ||= dayMatches;
    }
    if (nav) nav.hidden = !found;
    if (!active) previousOpen = undefined;
    status.textContent = active ? (found ? 'Showing matching programme entries.' : 'No matching programme entries.') : '';
  };
  programmeSearch.hidden = false;
  input.addEventListener('input', filter);
  filter();
}
