// Copies files that libraries fetch by name at run time, so nothing is loaded from another site.
import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = (p) => fileURLToPath(new URL(`./node_modules/${p}`, import.meta.url));
const FILES = [
  ...['cmaps', 'standard_fonts', 'wasm'].map((d) => [`pdfjs-dist/${d}`, `pdfjs/${d}`]),
  ['tesseract.js/dist/worker.min.js', 'ocr/worker.min.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'ocr/eng.traineddata.gz'],
  ...['tesseract-core-lstm', 'tesseract-core-simd-lstm', 'tesseract-core-relaxedsimd-lstm'].map((f) => [`tesseract.js-core/${f}.wasm.js`, `ocr/${f}.wasm.js`]),
  ...['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'].map((f) => [`onnxruntime-web/dist/${f}`, `ort/${f}`]),
];
export default () => ({
  name: 'vendor-files',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(new URL('./vendor/', dir));
      mkdirSync(out, { recursive: true });
      for (const [a, b] of FILES) cpSync(from(a), out + b, { recursive: true });
    },
  },
});
