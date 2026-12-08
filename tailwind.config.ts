import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        appBg: '#F2F2F4',
        cardBg: '#FFFFFF',
        cardBorder: '#ECECEE',
        heroBg: '#111111',
        heroMuted: '#9A9A9A',
        textPrimary: '#111111',
        textSecondary: '#8A8A8E',
        textTertiary: '#B5B5BA',
        accent: '#F05A1A',
        accentTint: '#FFF1EA',
        chipBg: '#F4F4F6',
        barMuted: '#D9D9DD',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        tile: '16px',
        chip: '8px',
        pill: '999px',
        nav: '28px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
