// MathJax settings shared by every page. Load this BEFORE the MathJax script.
//
// In the page text:
//   LaTeX     goes between \( and \) (inline) or \[ and \] (on its own line)
//   AsciiMath goes between backticks, like `x^2 + 1`
window.MathJax = {
  loader: { load: ['input/asciimath'] },   // add AsciiMath to the LaTeX + MathML bundle
  asciimath: { delimiters: [['`', '`']] },
  startup: {
    typeset: false,                         // site.js typesets once the page is ready
    pageReady: function () {
      return MathJax.startup.defaultPageReady().then(function () {
        window.mathJaxReady = true;
        document.dispatchEvent(new Event('mathjax-ready'));
      });
    }
  }
};
