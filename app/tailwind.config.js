/** @type {import('tailwindcss').Config} */
// Palet "Editorial Akademik Hangat" sesuai PRD bab 7.1
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FBF7F0',
        card: '#FFFDF9',
        soft: '#F5EFE6',
        line: '#E8DFD2',
        line2: '#D9CDBB',
        ink: '#22302F',
        sub: '#5C6A6B',
        pri: '#2F6F6A',
        prid: '#1F4F4B',
        pril: '#E2EEEB',
        steel: '#4F7194',
        steell: '#E4EBF2',
        gold: '#B8914F',
        goldd: '#7E5F2C',
        goldl: '#F6ECD9',
        pam: '#64748B',
        paml: '#E9EDF2',
        ga: '#2F6F6A',
        sa: '#B85038',
        sal: '#F6E3DD',
        ok: '#2F7D4F',
        okl: '#E3F0E7',
        bad: '#A3352B',
        badl: '#F6E1DE',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        page: '1280px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
