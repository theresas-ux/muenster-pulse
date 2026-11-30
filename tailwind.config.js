import { fileURLToPath } from 'node:url';
import animate from 'tailwindcss-animate';
const here = (p) => fileURLToPath(new URL(p, import.meta.url)).replaceAll(String.fromCharCode(92), '/');
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: [here('./index.html'), here('./src') + '/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        navy: '#0F1E3D', ped: '#0E7C86', men: '#3B6FD8', evt: '#E0A526', up: '#16A34A', down: '#DC2626',
        page: v('page'), card: v('card'), line: v('line'), ink: v('ink'), mute: v('mute'), soft: v('soft'), side: v('side'),
      },
      borderRadius: { card: '12px' },
      boxShadow: { lift: '0 6px 16px -6px rgb(15 30 61 / 0.18)', tip: '0 4px 12px -2px rgb(15 30 61 / 0.12)' },
      fontSize: { kpi: ['30px', { lineHeight: '36px', fontWeight: '600' }] },
    },
  },
  plugins: [animate],
};
