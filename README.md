# StridePot

A demo banking and fitness app for your phone: reach your daily goal, and your own money moves into your savings. Made by Jacob Onyinyechi Joy.

![Three StridePot screens: the welcome screen, today's steps on a running track, and the goal reached screen](cover.jpg)

**[Try the live app](https://stridepot-demo.netlify.app)**

## What you can do

- **Set a rule.** For example, 8,000 steps a day saves ₦500. You choose the goal, the amount and the pot.
- **Walk to save.** Start a workout and watch the steps count up. When you reach the goal, a coin drops into the pot and the balance changes to match.
- **Handle the money.** Send money, add to a pot, take money out, or pause saving at any time.
- **Miss a day.** Nothing happens to your money. There are no fines.

## How it is made

- **Plain HTML, CSS and JavaScript.** No framework and nothing to install. I set the direction and built it with AI tools.
- **The money rules are kept apart from the screens.** That way they can be tested on their own. A goal pays once a day, and never more than the balance.
- **The money always adds up.** The tests check that saving and taking out only move money, and never create or lose any.
- **Checked in a phone-sized browser.** 97 checks cover wrong amounts, double taps, small screens and readable text.
- **Also in Figma.** The ten main screens are a clickable Figma prototype.

## Things to know

- Every name, amount and step is made up. No real bank, payment or step counter is connected.
- In a workout, one second counts as one minute, so you can see the goal reached quickly.
- Changes are saved only in your own browser.
- The checks used a phone-sized browser window, not a range of real phones.

![Three more screens: the week of activity, the savings pots and the goal settings](screens.jpg)

## Files

| File | What it does |
|---|---|
| `index.html` | Opens the app. Double-click it, nothing to install |
| `state.js` | Money and fitness rules |
| `screens.js` | What each screen looks like |
| `app.js` | Buttons, forms and saving |
| `styles.css` | Colours, type, layout and motion |
| `board.html` | The main screens side by side |
| `tests/` | `node --test tests/state.test.js` and `node tests/browser.mjs` (needs Google Chrome) |

Lettering: Work Sans (SIL Open Font License).
