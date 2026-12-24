/* Math Pad: the small bit of JavaScript shared by every page. */
(function () {
  'use strict';

  // ---------- MathJax jobs: wait until it has loaded, then run one at a time ----------

  var queue = new Promise(function (resolve) {
    if (window.mathJaxReady) resolve();
    else document.addEventListener('mathjax-ready', resolve, { once: true });
  });

  function withMathJax(job) {
    queue = queue.then(job).catch(function (err) { console.error(err); });
    return queue;
  }

  // Turn one piece of LaTeX or AsciiMath into typeset math inside `output`.
  function renderInto(output, src, mode) {
    return withMathJax(function () {
      if (!src.trim()) {
        output.innerHTML = '<span class="placeholder">Your math will appear here.</span>';
        return;
      }
      if (mode === 'tex') MathJax.texReset();
      var convert = mode === 'tex' ? MathJax.tex2chtmlPromise : MathJax.asciimath2chtmlPromise;
      return convert(src, MathJax.getMetricsFor(output, true)).then(function (node) {
        output.replaceChildren(node);
        MathJax.startup.document.clear();
        MathJax.startup.document.updateDocument();
      }).catch(function (err) {
        output.textContent = 'Could not read that: ' + err.message;
      });
    });
  }

  // Re-render shortly after each keystroke.
  function livePreview(input, output, mode, onChange) {
    var timer;
    function update() {
      renderInto(output, input.value, mode);
      if (onChange) onChange(input.value);
    }
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(update, 150);
    });
    update();
  }

  // ---------- Small helpers ----------

  function padLink(page, src) {
    return page + '?q=' + encodeURIComponent(src);
  }

  function insertAtCursor(input, text) {
    var start = input.selectionStart, end = input.selectionEnd;
    if (start === 0 && end === 0) start = end = input.value.length;   // never clicked: add to the end
    if (start > 0 && !/\s/.test(input.value[start - 1])) text = ' ' + text;
    input.focus();
    input.setRangeText(text, start, end, 'end');
    input.dispatchEvent(new Event('input'));
  }

  function copyText(text, button) {
    var label = button.dataset.label || (button.dataset.label = button.textContent);
    function done() {
      button.textContent = 'Copied!';
      setTimeout(function () { button.textContent = label; }, 1200);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done);
    } else {
      var temp = document.createElement('textarea');
      temp.value = text;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
      done();
    }
  }

  // ---------- Home page: formula gallery ----------
  // Each <article class="formula" data-tex="..." data-am="..."> gets its math and two links.

  document.querySelectorAll('.formula[data-tex]').forEach(function (card) {
    var math = document.createElement('div');
    math.className = 'formula-math';
    math.textContent = '\\[' + card.dataset.tex + '\\]';
    card.prepend(math);

    var links = document.createElement('p');
    links.className = 'formula-links';
    links.innerHTML = 'Open in <a></a> &middot; <a></a>';
    var a = links.querySelectorAll('a');
    a[0].href = padLink('TEX.html', card.dataset.tex);
    a[0].textContent = 'LaTeX Pad';
    a[1].href = padLink('PAGE.htm', card.dataset.am);
    a[1].textContent = 'AsciiMath Pad';
    card.append(links);
  });

  // Typeset all the math written into the page itself.
  withMathJax(function () { return MathJax.typesetPromise([document.body]); });

  // ---------- Home page: "try it" box ----------

  var tryInput = document.getElementById('try-input');
  if (tryInput) {
    var tryLink = document.getElementById('try-link');
    livePreview(tryInput, document.getElementById('try-output'), 'asciimath', function (src) {
      tryLink.href = padLink('PAGE.htm', src);
    });
  }

  // ---------- Pad pages (TEX.html and PAGE.htm) ----------

  var source = document.getElementById('source');
  if (source) {
    var mode = document.body.dataset.pad;           // "tex" or "asciimath"
    var q = new URLSearchParams(location.search).get('q');
    if (q !== null) source.value = q;

    livePreview(source, document.getElementById('preview'), mode, function (src) {
      // Keep the address bar in step, so the page link can be shared.
      var url = src && src !== source.defaultValue ? '?q=' + encodeURIComponent(src) : location.pathname;
      try { history.replaceState(null, '', url); } catch (e) { /* not allowed for local files */ }
    });

    function load(text) {
      source.value = text;
      source.dispatchEvent(new Event('input'));
      source.focus();
    }

    document.getElementById('copy').addEventListener('click', function () { copyText(source.value, this); });
    document.getElementById('clear').addEventListener('click', function () { load(''); });

    document.querySelectorAll('[data-example]').forEach(function (button) {
      button.addEventListener('click', function () { load(button.dataset.example); });
    });

    document.querySelectorAll('.insert').forEach(function (button) {
      button.addEventListener('click', function () { insertAtCursor(source, button.textContent); });
    });
  }
})();
