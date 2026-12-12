/** @type {import('tailwindcss').Config} */
// Palet biru: kanvas biru muda, tinta navy, aksen biru; amber untuk sorotan
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F8FC',
        card: '#FFFFFF',
        soft: '#EDF3FA',
        line: '#DCE5F0',
        line2: '#C3D1E3',
        ink: '#0F1F38',
        sub: '#51627B',
        pri: '#2563EB',
        prid: '#1E40AF',
        pril: '#E4EDFD',
        steel: '#0F766E',
        steell: '#DDF2EF',
        gold: '#B8914F',
        goldd: '#7E5F2C',
        goldl: '#F6ECD9',
        pam: '#64748B',
        paml: '#E9EDF2',
        ga: '#2563EB',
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
