import type { Config } from "tailwindcss"

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        // Default Tailwind breakpoints (already included by default but shown for clarity)
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1536px',
        
        // Custom orientation-based breakpoints
        'landscape-md': { 'raw': '(min-width: 768px) and (orientation: landscape)' },
        'landscape-lg': { 'raw': '(min-width: 1024px) and (orientation: landscape)' },
        'portrait-sm': { 'raw': '(max-width: 639px) and (orientation: portrait)' },
        
        // Additional custom breakpoints for specific devices
        'tablet': '768px',
        'desktop': '1024px',
        'wide': '1440px',
        'ultra-wide': '1920px',
      },
    },
  },
  plugins: [],
} satisfies Config