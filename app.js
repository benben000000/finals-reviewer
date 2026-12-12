(function () {
  'use strict';

  var SESSION_SIZE = 25;
  var LETTERS = ['A', 'B', 'C', 'D'];

  var AFFIRMATIONS = [
    'Well done, my love - I am so proud of you. I love you, and good luck on the next one.',
    'Well done, wifey - you did amazing. I love you so much, and good luck, you have got this.',
    'Great work and well done, sweetheart. I love you, and good luck - wishing you all the best.',
    'Well done, my wifey. I love you - good luck, keep going, I am rooting for you.',
    'Another session done, and well done. I love you, and good luck with whatever comes next.',
    'You crushed it, love - well done. I love you, and good luck, I believe in you.',
    'So proud of you, wifey. Well done. I love you, and good luck, always.',
    'Nice job and well done, my love. I love you, and good luck - you are getting closer every day.',
    'Well done, beautiful. I love you, and good luck - take it one question at a time.',
    'Session complete - well done. I love you, and good luck on the rest of your review.'
  ];

  function randomAffirmation() {
    return AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];
  }

  var SUBJECTS = {
    TFN: {
      label: 'TFN',
      description: 'Theoretical Foundations in Nursing',
      bank: window.TFN_BANK || []
    },
    ANAPHY: {
      label: 'ANAPHY',
      description: 'Anatomy and Physiology',
      bank: window.ANAPHY_BANK || []
    }
  };

  var app = document.getElementById('app');
  var state = null;

  // ---------- storage ----------

  function usedKey(subject) {
    return 'quiz-used-' + subject;
  }

  function getUsed(subject) {
    try {
      var raw = localStorage.getItem(usedKey(subject));
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveUsed(subject, ids) {
    try {
      localStorage.setItem(usedKey(subject), JSON.stringify(ids));
    } catch (e) {
      // storage unavailable: session still works, just no memory between visits
    }
  }

  // ---------- helpers ----------

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // ---------- session building ----------

  function buildSession(subject) {
    var bank = SUBJECTS[subject].bank;
    var used = {};
    getUsed(subject).forEach(function (id) { used[id] = true; });

    var session = [];
    var inSession = {};

    while (session.length < SESSION_SIZE) {
      var avail = bank.filter(function (q) {
        return !used[q.id] && !inSession[q.id];
      });
      if (avail.length === 0) {
        if (session.length >= bank.length) break;
        used = {}; // every question has been asked: start a new round
        continue;
      }
      shuffle(avail);
      for (var i = 0; i < avail.length && session.length < SESSION_SIZE; i++) {
        session.push(avail[i]);
        inSession[avail[i].id] = true;
        used[avail[i].id] = true;
      }
    }
    saveUsed(subject, Object.keys(used));
    return session;
  }

  // ---------- screens ----------

  function renderHome() {
    state = null;
    app.textContent = '';

    app.appendChild(el('h2', null, 'Choose a subject'));

    var row = el('div', 'subject-buttons');
    Object.keys(SUBJECTS).forEach(function (key) {
      var s = SUBJECTS[key];
      var btn = el('button', 'subject-btn');
      btn.type = 'button';
      btn.appendChild(el('strong', null, s.label));
      btn.appendChild(el('span', null, s.description + ' - ' + s.bank.length + ' questions'));
      btn.addEventListener('click', function () { startQuiz(key); });
      row.appendChild(btn);
    });
    app.appendChild(row);

    app.appendChild(el('p', 'muted', 'Each session has 25 questions. Questions already asked in earlier sessions are set aside until all questions for the subject have been asked.'));
  }

  function startQuiz(subject) {
    var session = buildSession(subject);
    if (session.length === 0) {
      renderHome();
      return;
    }
    state = {
      subject: subject,
      questions: session,
      answers: session.map(function () { return null; }),
      index: 0
    };
    renderQuestion();
  }

  function renderQuestion() {
    var q = state.questions[state.index];

    app.textContent = '';

    var meta = el('div', 'question-meta');
    meta.appendChild(el('span', null, SUBJECTS[state.subject].label));
    meta.appendChild(el('span', null, 'Question ' + (state.index + 1) + ' of ' + state.questions.length));
    app.appendChild(meta);

    var bar = el('div', 'progress-bar');
    var fill = el('div', 'progress-fill');
    fill.style.width = Math.round(((state.index) / state.questions.length) * 100) + '%';
    bar.appendChild(fill);
    app.appendChild(bar);

    if (q.topic) app.appendChild(el('div', 'topic-label', q.topic));
    app.appendChild(el('p', 'question-text', q.q));

    var options = el('div', 'options');
    q.options.forEach(function (text, i) {
      var btn = el('button', 'option');
      btn.type = 'button';
      btn.appendChild(el('span', 'option-letter', LETTERS[i] + '.'));
      btn.appendChild(document.createTextNode(text));
      if (state.answers[state.index] === i) btn.classList.add('selected');
      btn.addEventListener('click', function () { selectOption(i); });
      options.appendChild(btn);
    });
    app.appendChild(options);

    var nav = el('div', 'nav-row');
    var next = el('button', 'btn', state.index === state.questions.length - 1 ? 'Finish' : 'Next');
    next.type = 'button';
    next.disabled = state.answers[state.index] === null;
    next.addEventListener('click', nextQuestion);
    nav.appendChild(next);
    app.appendChild(nav);
  }

  function selectOption(i) {
    state.answers[state.index] = i;
    var buttons = app.querySelectorAll('.option');
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].classList.toggle('selected', b === i);
    }
    app.querySelector('.nav-row .btn').disabled = false;
  }

  function nextQuestion() {
    if (state.answers[state.index] === null) return;
    if (state.index < state.questions.length - 1) {
      state.index += 1;
      renderQuestion();
    } else {
      renderResults();
    }
  }

  function renderResults() {
    var total = state.questions.length;
    var score = 0;
    state.answers.forEach(function (a, i) {
      if (a === state.questions[i].answer) score += 1;
    });

    app.textContent = '';
    app.appendChild(el('h2', null, 'Answer key'));

    var summary = el('div', 'result-summary');
    summary.appendChild(el('div', null, 'Subject: ' + SUBJECTS[state.subject].label));
    summary.appendChild(el('div', 'score', 'Score: ' + score + ' / ' + total));
    app.appendChild(summary);

    app.appendChild(el('p', 'affirmation', randomAffirmation()));

    state.questions.forEach(function (q, i) {
      var chosen = state.answers[i];
      var item = el('div', 'answer-item');

      item.appendChild(el('div', 'answer-q', (i + 1) + '. ' + q.q));

      var yours = el('div', 'answer-line ' + (chosen === q.answer ? 'correct' : 'wrong'));
      yours.textContent = 'Your answer: ' + (chosen === null ? 'No answer' : LETTERS[chosen] + '. ' + q.options[chosen]);
      item.appendChild(yours);

      item.appendChild(el('div', 'answer-line', 'Correct answer: ' + LETTERS[q.answer] + '. ' + q.options[q.answer]));

      if (q.rationale) item.appendChild(el('div', 'rationale', q.rationale));

      app.appendChild(item);
    });

    var actions = el('div', 'result-actions');
    var again = el('button', 'btn', 'New session');
    again.type = 'button';
    again.addEventListener('click', function () { startQuiz(state.subject); });
    var home = el('button', 'btn btn-secondary', 'Choose subject');
    home.type = 'button';
    home.addEventListener('click', renderHome);
    actions.appendChild(again);
    actions.appendChild(home);
    app.appendChild(actions);
  }

  document.addEventListener('DOMContentLoaded', renderHome);
  if (document.readyState !== 'loading') renderHome();
})();
