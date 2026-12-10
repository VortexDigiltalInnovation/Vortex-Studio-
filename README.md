# Vortex Study PWA — v42.9ae (Android flow)

Target principale: **telefono Android in modalità installata (standalone)**.

## Novità 42.9ae

- **Indietro Android**: se la tastiera è aperta, il primo Indietro **chiude la tastiera** (non la schermata / non perde il testo OCR).
- **Scanner a tutto schermo** su `data-device=phone` (sheet full-height, footer sticky + safe-area).
- **Scroll lock** del body con modale aperta su Android (meno scroll “sotto” la finestra).
- Area testo OCR più alta e font 16px (no zoom focus).
- Pulsanti scanner min 48px in standalone Android.

## Stack adattivo

- `data-device` + `data-os` + `vs-standalone` + `vs-keyboard` + `vs-scroll-lock`
- `gestures.js` (Indietro) + `android-adapt.js` (viewport/tastiera) + `navhide.js`

Cache SW: `vortex-study-v42.9ae-android-flow`
