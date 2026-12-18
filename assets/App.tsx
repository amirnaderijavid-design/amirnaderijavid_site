/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { FloatingTelegram } from './components/FloatingTelegram';
import { Footer } from './components/Footer';
import { HomeSectionId, Navbar, RouteView } from './components/Navbar';
import { JOURNAL_ARTICLES } from './data/journalData';
import { ArticlePage } from './pages/ArticlePage';
import { BlogPage } from './pages/BlogPage';
import { HomePage } from './pages/HomePage';

function parseHashRoute(): {
  view: RouteView;
  slug: string;
  section?: HomeSectionId;
} {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'blog') {
    return { view: 'blog', slug: JOURNAL_ARTICLES[0].slug };
  }
  if (hash.startsWith('article/')) {
    const slug = hash.slice('article/'.length);
    const exists = JOURNAL_ARTICLES.some((a) => a.slug === slug);
    return {
      view: 'article',
      slug: exists ? slug : JOURNAL_ARTICLES[0].slug,
    };
  }
  const sections: HomeSectionId[] = ['top', 'about', 'education', 'interests', 'journey', 'contact'];
  const matchedSection = sections.find((s) => s === hash);
  return {
    view: 'home',
    slug: JOURNAL_ARTICLES[0].slug,
    section: matchedSection || 'top',
  };
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [currentView, setCurrentView] = useState<RouteView>(initialRoute.view);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialRoute.slug);
  const [activeSection, setActiveSection] = useState<HomeSectionId>(initialRoute.section || 'top');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });
  const [readingProgress, setReadingProgress] = useState<number>(0);

  const toggleTheme = useCallback(() => {
    document.documentElement.classList.toggle('dark');
    const nextDark = document.documentElement.classList.contains('dark');
    setIsDark(nextDark);
    try {
      localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const scrollToHomeSection = useCallback((sectionId: HomeSectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (!el) return;
    const headerOffset = 72;
    const topPos = el.getBoundingClientRect().top + window.pageYOffset - headerOffset;
    window.scrollTo({ top: topPos, behavior: 'smooth' });
  }, []);

  const navigateHome = useCallback(
    (section: HomeSectionId = 'top') => {
      if (currentView !== 'home') {
        setCurrentView('home');
        window.location.hash = section === 'top' ? '' : `#${section}`;
        requestAnimationFrame(() => {
          setTimeout(() => scrollToHomeSection(section), 40);
        });
      } else {
        window.history.replaceState(null, '', section === 'top' ? '#' : `#${section}`);
        scrollToHomeSection(section);
      }
    },
    [currentView, scrollToHomeSection],
  );

  const navigateBlog = useCallback(() => {
    setCurrentView('blog');
    window.location.hash = '#blog';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateArticle = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setCurrentView('article');
    setReadingProgress(0);
    window.location.hash = `#article/${slug}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Sync with browser hash changes (Back/Forward)
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setCurrentView(next.view);
      setSelectedSlug(next.slug);
      if (next.view === 'home' && next.section) {
        setTimeout(() => scrollToHomeSection(next.section!), 40);
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scrollToHomeSection]);

  // Update document title dynamically per screen
  useEffect(() => {
    if (currentView === 'blog') {
      document.title = 'Blog — Amirreza Naderijavid';
    } else if (currentView === 'article') {
      const article =
        JOURNAL_ARTICLES.find((a) => a.slug === selectedSlug) || JOURNAL_ARTICLES[0];
      document.title = `${article.title} — Amirreza Naderijavid`;
    } else {
      document.title = 'Amirreza Naderijavid — Computer Engineering Student & Personal Journal';
    }
  }, [currentView, selectedSlug]);

  // Track reading progress on article view
  useEffect(() => {
    if (currentView !== 'article') {
      setReadingProgress(0);
      return;
    }
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0;
      setReadingProgress(pct);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, [currentView, selectedSlug]);

  // Scroll-spy active section on home view
  useEffect(() => {
    if (currentView !== 'home') return;
    const sectionIds: HomeSectionId[] = [
      'top',
      'about',
      'education',
      'interests',
      'journey',
      'contact',
    ];
    const handleScrollSpy = () => {
      const scrollY = window.scrollY;
      if (scrollY < 160) {
        setActiveSection('top');
        return;
      }
      let current: HomeSectionId = 'top';
      for (const id of sectionIds) {
        if (id === 'top') continue;
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 140) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, [currentView]);

  const currentArticle =
    JOURNAL_ARTICLES.find((article) => article.slug === selectedSlug) || JOURNAL_ARTICLES[0];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentView={currentView}
        activeSection={activeSection}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onNavigateHome={navigateHome}
        onNavigateBlog={navigateBlog}
        readingProgress={currentView === 'article' ? readingProgress : undefined}
      />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomePage
            onOpenBlog={navigateBlog}
            onOpenArticle={navigateArticle}
            onScrollToSection={(sectionId) => navigateHome(sectionId)}
          />
        )}
        {currentView === 'blog' && <BlogPage onOpenArticle={navigateArticle} />}
        {currentView === 'article' && (
          <ArticlePage
            article={currentArticle}
            onBackToBlog={navigateBlog}
            onOpenArticle={navigateArticle}
          />
        )}
      </main>

      <Footer />
      <FloatingTelegram />
    </div>
  );
}
