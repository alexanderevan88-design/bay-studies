const { JSDOM } = require("jsdom");

function loadDom(html) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`, {
    url: "https://www.surveymonkey.com/r/test",
    pretendToBeVisual: true,
  });
  const { window } = dom;
  global.window = window;
  global.document = window.document;
  global.HTMLElement = window.HTMLElement;
  global.HTMLInputElement = window.HTMLInputElement;
  global.HTMLTextAreaElement = window.HTMLTextAreaElement;
  global.HTMLSelectElement = window.HTMLSelectElement;
  global.Event = window.Event;
  global.InputEvent = window.InputEvent;
  global.CSS = window.CSS;
  global.Node = window.Node;
  return dom;
}

function loadEngine() {
  // Re-require after DOM globals exist so instanceof checks work.
  for (const rel of ["../src/safety.js", "../src/match.js", "../src/profile.js", "../src/fill.js"]) {
    delete require.cache[require.resolve(rel)];
  }
  require("../src/safety.js");
  require("../src/match.js");
  require("../src/profile.js");
  require("../src/fill.js");
  return {
    Profile: global.BayStudiesProfile,
    Safety: global.BayStudiesSafety,
    Match: global.BayStudiesMatch,
    Fill: global.BayStudiesFill,
  };
}

module.exports = { loadDom, loadEngine };
