import { fileURLToPath } from 'node:url';
const here = (p) => fileURLToPath(new URL(p, import.meta.url)).split('\\').join('/');
export default {
  content: [here('./index.html'), here('./src') + '/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: { navy: '#0F1E3D', page: '#F7F8FA', line: '#E5E7EB', ped: '#0E7C86', men: '#3B6FD8', evt: '#E0A526', up: '#16A34A', down: '#DC2626', ink: '#111827', mute: '#4B5563' },
      borderRadius: { card: '12px' },
    },
  },
  plugins: [],
};
