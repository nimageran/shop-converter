# Bench Converter

**Open the tool: https://nimageran.github.io/shop-converter/**

Unit converter and calculator for the shop floor. Plain HTML, no build step.

- `index.html` – the whole tool
- `sw.js` – keeps a copy on the phone so the tool opens with no signal
- `manifest.json`, `calculator-icon.png` – home screen icon and name
- `tests/engine.test.js` – checks the numbers; run it after any change to units or the calculator:

```bash
node tests/engine.test.js
```
