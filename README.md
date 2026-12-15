<img src="public/icons/128.png" alt="Woodpecker logo" width="96">

# Poodwecker extension

A browser extension for training chess tactics with the Woodpecker Method: solve a set of puzzles, then solve the same set again and again, faster each time.

Train with the built-in sets, or save the Lichess puzzles you failed and drill those.

![A puzzle on the training board](docs/puzzle.png)

## What you need

- Chrome, Brave, Edge or another Chromium browser. It does not work in Firefox.
- [Node.js](https://nodejs.org) 22.12 or newer, to build the extension once.

## Install

### 1. Download the code

```
git clone https://github.com/Rishabh-Verma619/poodwecker-extension.git
cd poodwecker-extension
```

No git? Click **Code → Download ZIP** at the top of this page, unzip it, and open a terminal in that folder.

### 2. Build it

```
npm install
npm run build
```

This creates a `dist` folder, which is the extension itself.

### 3. Load it in your browser

1. Open `chrome://extensions` (`brave://extensions` in Brave, `edge://extensions` in Edge).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.

![The Developer mode switch and the Load unpacked button](docs/extensions-page.png)

The extension now appears in the list, under the name **Woodpecker**:

![Woodpecker in the list of extensions](docs/installed.png)

Keep the `dist` folder where it is, because the browser loads the extension from there.

### 4. Pin it

Click the puzzle-piece icon in the browser toolbar, then the pin next to **Woodpecker**, so its icon is always visible.

## Start training

Click the Woodpecker icon on any page outside Lichess. Choose how many days the first cycle should take, then press **Start** next to a set.

![The Start button next to the Easy set](docs/start-a-set.png)

Press **Start review** and drag a piece to make your move. Each new cycle repeats the same puzzles in about half the time. Only one set runs at a time.

| Key | What it does |
| --- | --- |
| ← → | Step back and forward through the moves |
| Enter | Next puzzle, once this one is finished |

## Save your own Lichess puzzles

1. Open a puzzle on [Lichess](https://lichess.org/training).
2. Click the Woodpecker icon. A green message says the puzzle is saved.
3. Click the icon again to open Woodpecker. Your puzzles are under **Saved puzzles**, ready to start as a set.

You can also paste puzzle links under **Add by URL**.

## Update

```
git pull
npm install
npm run build
```

Then click the reload icon on Woodpecker in `chrome://extensions`. Don't remove the extension: your saved puzzles and progress are stored in the browser, and removing it deletes them.

---

Enjoy your interactable poodwecker puzzles!
