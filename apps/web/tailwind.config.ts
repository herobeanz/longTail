import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0E14',
        surface: '#151A23',
        borderSubtle: '#1F2633',
        accent: '#10B981',
        accentSoft: '#2DD4BF',
        danger: '#EF4444',
        info: '#3B82F6',
      },
    },
  },
  plugins: [],
};

export default config;
