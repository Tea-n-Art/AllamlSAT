const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// 1. Add questionId and isExplainRequest to context object
h = h.replace(
  "var context = {\n    questionText: q.text, passage: q.passage || '', choices: q.choices || {},\n\n    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,\n    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num\n  };",
  "var context = {\n    questionText: q.text, passage: q.passage || '', choices: q.choices || {},\n    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,\n    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,\n    questionId: q.id, isExplainRequest: true\n  };"
);

// 2. Before the fetch call, check for cached explanation and short-circuit
const oldFetch = "  fetch('/chat', {";
const newFetch = `  // Use cached explanation if available — no tokens needed
  if (q.explanation) {
    var cachedHtml = renderMarkdown(q.explanation);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = cachedHtml; document.body.style.overflow = ''; }
    } else if (w && !w.closed) {
      var contentEl = w.document.getElementById('content');
      if (contentEl) contentEl.innerHTML = cachedHtml;
    }
    return;
  }

  fetch('/chat', {`;

h = h.replace(oldFetch, newFetch);

fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
