(() => {
  const form = document.getElementById('registrationForm');
  const instrumentSelect = document.getElementById('instrument');
  const instrumentOtherGroup = document.getElementById('instrumentOtherGroup');
  const instrumentOtherInput = document.getElementById('instrumentOther');
  const completionYearSelect = document.getElementById('completionYear');
  const personalInstrumentDetailsGroup = document.getElementById('personalInstrumentDetailsGroup');
  const submissionsTableBody = document.querySelector('#submissionsTable tbody');
  const exportCsvBtn = document.getElementById('exportCsv');
  const clearAllBtn = document.getElementById('clearAll');
  const yearCopy = document.getElementById('yearCopy');

  const STORAGE_KEY = 'regimental-band-registrations';

  function setCurrentYear() {
    const now = new Date();
    if (yearCopy) yearCopy.textContent = String(now.getFullYear());
  }

  function populateCompletionYears() {
    const nowYear = new Date().getFullYear();
    const startYear = nowYear - 10; // Allow recent past
    const endYear = nowYear + 6; // and near future cohorts
    for (let year = endYear; year >= startYear; year -= 1) {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      completionYearSelect.appendChild(option);
    }
  }

  function readSubmissions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to parse storage', e);
      return [];
    }
  }

  function writeSubmissions(submissions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
  }

  function clearErrors() {
    document.querySelectorAll('.error').forEach((el) => { el.textContent = ''; });
  }

  function showError(id, message) {
    const p = document.getElementById(`error-${id}`);
    if (p) p.textContent = message;
  }

  function validate() {
    clearErrors();
    const data = new FormData(form);
    const fullName = (data.get('fullName') || '').toString().trim();
    const email = (data.get('email') || '').toString().trim();
    const whatsapp = (data.get('whatsapp') || '').toString().trim();
    const callLine = (data.get('callLine') || '').toString().trim();
    const hallHostel = (data.get('hallHostel') || '').toString().trim();
    const instrument = (data.get('instrument') || '').toString().trim();
    const instrumentOther = (data.get('instrumentOther') || '').toString().trim();
    const program = (data.get('program') || '').toString().trim();
    const completionYear = (data.get('completionYear') || '').toString().trim();
    const hasPersonalInstrument = (data.get('hasPersonalInstrument') || '').toString().trim();
    const personalInstrumentDetails = (data.get('personalInstrumentDetails') || '').toString().trim();

    let valid = true;

    if (!fullName) { showError('fullName', 'Full name is required'); valid = false; }

    if (!email) {
      showError('email', 'Email is required'); valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('email', 'Provide a valid email'); valid = false;
    }

    if (!whatsapp) {
      showError('whatsapp', 'WhatsApp number is required'); valid = false;
    } else if (!/^\+?\d[\d\s-]{6,}$/.test(whatsapp)) {
      showError('whatsapp', 'Provide a valid number with country code'); valid = false;
    }

    if (callLine && !/^\+?\d[\d\s-]{6,}$/.test(callLine)) {
      showError('callLine', 'Provide a valid phone number'); valid = false;
    }

    if (!hallHostel) { showError('hallHostel', 'Hall/Hostel is required'); valid = false; }

    if (!instrument) { showError('instrument', 'Instrument is required'); valid = false; }
    if (instrument === 'Other' && !instrumentOther) {
      showError('instrumentOther', 'Please specify the instrument'); valid = false;
    }

    if (!program) { showError('program', 'Program of study is required'); valid = false; }

    if (!completionYear) { showError('completionYear', 'Select a year'); valid = false; }

    if (!hasPersonalInstrument) { showError('hasPersonalInstrument', 'Please select an option'); valid = false; }
    if (hasPersonalInstrument === 'Yes' && !personalInstrumentDetails) {
      // optional but recommended; do not block submission
    }

    return valid ? {
      id: `${Date.now()}`,
      fullName,
      email,
      whatsapp,
      callLine,
      hallHostel,
      instrument: instrument === 'Other' ? instrumentOther : instrument,
      program,
      completionYear,
      hasPersonalInstrument,
      personalInstrumentDetails,
      createdAt: new Date().toISOString(),
    } : null;
  }

  function resetForm() {
    form.reset();
    instrumentOtherGroup.classList.add('hidden');
    personalInstrumentDetailsGroup.classList.add('hidden');
    clearErrors();
  }

  function renderTable() {
    const submissions = readSubmissions();
    submissionsTableBody.innerHTML = '';
    if (submissions.length === 0) {
      const row = document.createElement('tr');
      row.className = 'placeholder';
      const cell = document.createElement('td');
      cell.colSpan = 10;
      cell.textContent = 'No submissions yet.';
      row.appendChild(cell);
      submissionsTableBody.appendChild(row);
      return;
    }
    for (const s of submissions) {
      const row = document.createElement('tr');
      row.innerHTML = [
        s.fullName,
        s.email,
        s.whatsapp,
        s.callLine || '—',
        s.hallHostel,
        s.instrument,
        s.program,
        s.completionYear,
        s.hasPersonalInstrument,
        s.personalInstrumentDetails || '—',
      ].map((v) => `<td>${escapeHtml(v)}</td>`).join('');
      submissionsTableBody.appendChild(row);
    }
  }

  function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, (m) => map[m]);
  }

  function toCsv(submissions) {
    const headers = [
      'Name','Email','WhatsApp','Call Line','Hall/Hostel','Instrument','Program','Completion Year','Has Instrument','Details','Created At'
    ];
    const rows = submissions.map((s) => [
      s.fullName, s.email, s.whatsapp, s.callLine, s.hallHostel, s.instrument, s.program, s.completionYear, s.hasPersonalInstrument, s.personalInstrumentDetails, s.createdAt
    ]);
    const lines = [headers, ...rows].map((r) => r.map(csvEscape).join(','));
    return lines.join('\n');
  }

  function csvEscape(value) {
    const str = value == null ? '' : String(value);
    if (/[",\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function bindEvents() {
    instrumentSelect.addEventListener('change', () => {
      if (instrumentSelect.value === 'Other') {
        instrumentOtherGroup.classList.remove('hidden');
        instrumentOtherInput.focus();
      } else {
        instrumentOtherGroup.classList.add('hidden');
        instrumentOtherInput.value = '';
      }
    });

    form.addEventListener('change', (e) => {
      if (e.target && e.target.name === 'hasPersonalInstrument') {
        const value = e.target.value;
        if (value === 'Yes') {
          personalInstrumentDetailsGroup.classList.remove('hidden');
        } else {
          personalInstrumentDetailsGroup.classList.add('hidden');
          const input = document.getElementById('personalInstrumentDetails');
          if (input) input.value = '';
        }
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submission = validate();
      if (!submission) return;
      const submissions = readSubmissions();
      submissions.unshift(submission);
      writeSubmissions(submissions);
      renderTable();
      resetForm();
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    });

    form.addEventListener('reset', () => {
      setTimeout(() => resetForm(), 0);
    });

    exportCsvBtn.addEventListener('click', () => {
      const submissions = readSubmissions();
      if (submissions.length === 0) return;
      const csv = toCsv(submissions);
      download(`band-registrations-${new Date().toISOString().slice(0,10)}.csv`, csv);
    });

    clearAllBtn.addEventListener('click', () => {
      const confirmed = confirm('Clear all submissions? This cannot be undone.');
      if (!confirmed) return;
      writeSubmissions([]);
      renderTable();
    });
  }

  function init() {
    setCurrentYear();
    populateCompletionYears();
    bindEvents();
    renderTable();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

