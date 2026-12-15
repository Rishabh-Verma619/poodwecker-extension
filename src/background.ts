import { fetchPuzzle, parsePuzzleId } from './lichess';
import { loadState, updateState } from './storage';
import { addPuzzle, isSaved } from './woodpecker';

// This function and showToast run inside the Lichess page, so they can't use anything from this file.
// While you train, the address bar only shows /training/mix. The puzzle's own link is in the side panel.
function readPuzzleLink(): string | undefined {
  return document.querySelector<HTMLAnchorElement>('.infos.puzzle a[href*="/training/"]')?.href;
}

function showToast(text: string) {
  document.getElementById('woodpecker-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'woodpecker-toast';
  toast.textContent = text;
  toast.style.cssText =
    'position:fixed;top:72px;right:24px;z-index:9999;padding:14px 20px;border-radius:8px;' +
    'background:#4f7a26;color:#fff;font:600 16px system-ui;box-shadow:0 4px 16px rgba(0,0,0,.5)';
  document.body.append(toast);
  setTimeout(() => toast.remove(), 4000);
}

function openApp() {
  chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
}

// Saves the puzzle on the current tab. Anywhere else, or on a saved puzzle, opens the app.
chrome.action.onClicked.addListener(async tab => {
  if (!tab.id || !tab.url?.startsWith('https://lichess.org/')) {
    openApp();
    return;
  }

  const target = { tabId: tab.id };
  const toast = (text: string) =>
    chrome.scripting.executeScript({ target, func: showToast, args: [text] });

  const [{ result: link }] = await chrome.scripting.executeScript({ target, func: readPuzzleLink });
  const id = link ? parsePuzzleId(link) : null;

  if (!id && tab.url.includes('/training')) {
    toast('Woodpecker: no puzzle found on this page');
    return;
  }
  if (!id || isSaved(await loadState(), id)) {
    openApp();
    return;
  }

  try {
    const puzzle = await fetchPuzzle(id);
    await updateState(state => addPuzzle(state, puzzle));
    toast(`Puzzle #${id} saved. Click again to open Woodpecker.`);
  } catch {
    toast(`Woodpecker: could not save puzzle #${id}. Try again.`);
  }
});
