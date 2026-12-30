import type { Metadata } from 'next';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nocturne — Chiaroscuro Motion Study',
  description:
    'Interactive scroll-driven monochrome cinematography study powered by GSAP ScrollTrigger with zero-lag frame scrubbing.',
  openGraph: {
    title: 'Nocturne — Chiaroscuro Motion Study',
    description:
      'Interactive scroll-driven monochrome cinematography study powered by GSAP ScrollTrigger with zero-lag frame scrubbing.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nocturne — Chiaroscuro Motion Study',
    description:
      'Interactive scroll-driven monochrome cinematography study powered by GSAP ScrollTrigger with zero-lag frame scrubbing.',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('nocturne-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;document.documentElement.classList.toggle('dark',t==='dark');}else{document.documentElement.dataset.theme='dark';document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[var(--bg)] text-[var(--fg)] font-sans antialiased transition-colors duration-300 selection:bg-[#C9A46B]/30 selection:text-[var(--fg)]"
      >
        {children}
      </body>
    </html>
  );
}
