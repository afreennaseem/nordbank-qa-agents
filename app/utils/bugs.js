let enabledBugs = new Set();

function initBugs(bugsEnv) {
  enabledBugs.clear();

  if (!bugsEnv || bugsEnv === 'none') {
    return;
  }

  if (bugsEnv === 'all') {
    enabledBugs = new Set(['B1', 'B2', 'B3', 'B4', 'B5', 'B6']);
    return;
  }

  const bugList = bugsEnv.split(',').map(b => b.trim().toUpperCase());
  bugList.forEach(bug => {
    if (/^B[1-6]$/.test(bug)) {
      enabledBugs.add(bug);
    }
  });
}

function bugOn(bugId) {
  return enabledBugs.has(bugId.toUpperCase());
}

function getEnabledBugs() {
  return Array.from(enabledBugs).sort();
}

module.exports = { initBugs, bugOn, getEnabledBugs };
