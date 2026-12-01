/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // User's Exact 3-Color Palette
        orchid: {
          50: '#FDF8FC',
          100: '#F8EEF6',
          200: '#F1DCED',
          300: '#E7B0DE', // Pastel Orchid Pink (Main Background & Soft Surfaces)
          400: '#DD92D1',
          500: '#CE70C0',
          600: '#B852A7',
        },
        eggplant: {
          50: '#FBF5FC',
          100: '#F3E5F5',
          200: '#E2C2E7',
          300: '#CA94D3',
          600: '#6E147D',
          700: '#560B63',
          800: '#400849', // Deep Eggplant Violet (Headings & Typography)
          900: '#2E0535',
          950: '#1D0322',
        },
        signal: {
          50: '#FFF5EE',
          100: '#FFE7D6',
          200: '#FFCAA8',
          300: '#FFA470',
          400: '#FF7B38',
          500: '#FF5A0A', // Signal Orange (Buttons & Highlights)
          600: '#E64800',
          700: '#C23800',
          800: '#992B00',
        },
        // Smart backward-compatible mappings to transition existing green/amber themes
        emerald: {
          50: '#F8EEF6',
          100: '#F1DCED',
          200: '#E7B0DE',
          300: '#DD92D1',
          400: '#CE70C0',
          500: '#FF5A0A', // Signal Orange primary action
          600: '#FF5A0A', // Signal Orange buttons
          700: '#400849', // Deep Eggplant Violet
          800: '#400849',
          900: '#2E0535',
          950: '#1D0322',
        },
        amber: {
          50: '#FFF5EE',
          100: '#FFE7D6',
          200: '#FFCAA8',
          300: '#FFA470',
          400: '#FF7B38',
          500: '#FF5A0A',
          600: '#E64800',
          700: '#C23800',
        }
      }
    },
  },
  plugins: [],
}
