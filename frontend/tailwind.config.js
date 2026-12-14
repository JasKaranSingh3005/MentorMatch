/** @type {import('tailwindcss').Config} */

// Pine green: the one brand color.
const pine = {
  50: '#eef4f0',
  100: '#d7e6dc',
  200: '#b0ccba',
  300: '#82ab93',
  400: '#56886d',
  500: '#3a6c53',
  600: '#1e4d3b',
  700: '#183f30',
  800: '#133226',
  900: '#0e261d',
  950: '#081812',
};

// Warm graphite neutrals replace the default cool slate everywhere.
const graphite = {
  50: '#f7f7f4',
  100: '#efeeea',
  200: '#e3e2dc',
  300: '#cecdc5',
  400: '#a3a29a',
  500: '#7a7972',
  600: '#5c5b55',
  700: '#43423e',
  800: '#2c2c29',
  900: '#1f201d',
  950: '#141513',
};

// Highlighter yellow: the single accent, used sparingly.
const marker = {
  50: '#fdf8e7',
  100: '#faefc4',
  200: '#f5e08f',
  300: '#efce5e',
  400: '#ebc04a',
  500: '#d9a92a',
  600: '#b5871d',
  700: '#8c661a',
  800: '#6b4f19',
  900: '#4f3b16',
  950: '#2d200a',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: pine,
        slate: graphite,
        gray: graphite,
        marker,
        // Older pages reference these; fold them into the palette so nothing looks off-brand.
        indigo: pine,
        violet: pine,
        purple: pine,
        fuchsia: marker,
        amber: marker,
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.625rem',
        '2xl': '0.75rem',
      },
    },
  },
  plugins: [],
};
