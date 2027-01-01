(() => {
  'use strict';
  const doc = document.documentElement;
  const nav = document.querySelector('#navigation');
  const menu = document.querySelector('.menu');
  const language = document.querySelector('.language');
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  const zh = () => doc.lang === 'zh-CN';
  const themeButton = document.querySelector('.theme-toggle');
  const preference = window.matchMedia?.('(prefers-color-scheme: dark)');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let selectedTheme;
  try { selectedTheme = localStorage.getItem('zh-homepage-theme'); } catch {}
  const updateThemeLabel = () => {
    const dark = doc.dataset.theme === 'dark';
    const label = zh() ? (dark ? '切换至日间模式' : '切换至夜间模式') :
                         (dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
  };
  function setTheme(value) {
    doc.dataset.theme = value;
    themeColor.content = value === 'dark' ? '#101824' : '#ffffff';
    updateThemeLabel();
  }
  themeButton.addEventListener('click', () => {
    selectedTheme = doc.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(selectedTheme);
    try { localStorage.setItem('zh-homepage-theme', selectedTheme); } catch {}
  });
  preference?.addEventListener?.('change', e => {
    if (!selectedTheme) setTheme(e.matches ? 'dark' : 'light');
  });
  window.addEventListener('storage', e => {
    if (e.key !== 'zh-homepage-theme') return;
    selectedTheme = e.newValue;
    setTheme(selectedTheme || (preference?.matches ? 'dark' : 'light'));
  });

  // Each group of three positions is a batch. Keep the particle labels fixed
  // in the full graph and uniformly permute them in the batch graph.
  const shuffleButton = document.querySelector('.reshuffle');
  const batchGraph = document.getElementById('batch-graph');
  const nodes = Array.from(batchGraph.querySelectorAll('g.node'));
  const positions = nodes.map(node => node.getAttribute('transform').match(/[0-9.]+/g).map(Number));
  const labels = nodes.map(node => node.querySelector('text'));
  const membership = batchGraph.querySelector('.membership');
  const describeBatches = () => {
    const groups = [];
    for (let i=0; i<labels.length; i+=3) {
      groups.push(labels.slice(i,i+3).map(tag => tag.textContent).join(', '));
    }
    membership.textContent = (zh() ? '当前四组分别为 ' : 'Current batches are ') + groups.join(' / ');
  };
  shuffleButton.addEventListener('click', () => {
    const old = labels.map(tag => tag.textContent);
    const next = old.slice();
    for (let i=next.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [next[i],next[j]] = [next[j],next[i]];
    }
    nodes.forEach((node,i) => {
      labels[i].textContent = next[i];
      if (reduceMotion?.matches || !node.animate) return;
      const [x0,y0] = positions[old.indexOf(next[i])];
      const [x1,y1] = positions[i];
      node.getAnimations?.().forEach(animation => animation.cancel());
      node.animate([{transform:'translate('+x0+'px,'+y0+'px)'},{transform:'translate('+x1+'px,'+y1+'px)'}],
                   {duration:390, easing:'cubic-bezier(.25,.72,.32,1)'});
    });
    describeBatches();
  });

  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('header')) setMenu(false);
  });

  let scheduled = false;
  function updateSection() {
    scheduled = false;
    const edge = document.querySelector('header').offsetHeight + 30;
    const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 3;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= edge) current = i;
    });
    if (atBottom && window.scrollY > 0) {
      const selected = links.findIndex(link => link.hash === location.hash);
      current = selected !== -1 && sections[selected].getBoundingClientRect().top >= edge - 36
        ? selected : sections.length - 1;
    }
    links.forEach((link,i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function requestUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateSection);
    }
  }
  window.addEventListener('scroll', requestUpdate, {passive: true});
  window.addEventListener('hashchange', requestUpdate);
  window.addEventListener('resize', requestUpdate);

  function setLanguage(chinese) {
    doc.lang = chinese ? 'zh-CN' : 'en';
    updateThemeLabel();
    describeBatches();
    nav.setAttribute('aria-label', chinese ? '主导航' : 'Main');
    language.hreflang = chinese ? 'en' : 'zh-CN';
    language.href = (chinese ? '?lang=en' : '?lang=zh') + location.hash;
    document.title = chinese ? '黄镇宇 · Zhenyu Huang | 数学' : 'Zhenyu Huang · 黄镇宇 | Mathematics';
    requestUpdate();
  }
  setLanguage(new URLSearchParams(location.search).get('lang') === 'zh');
  language.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const current = links.find(a => a.hasAttribute('aria-current'));
    const section = current && document.querySelector(current.hash);
    const offset = section?.getBoundingClientRect().top;
    const url = new URL(location.href);
    if (zh()) url.searchParams.delete('lang');
    else url.searchParams.set('lang','zh');
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      try { history.replaceState(null, '', url.href); } catch {}
    }
    setLanguage(!zh());
    if (section && section.id !== 'about') {
      window.scrollBy({top: section.getBoundingClientRect().top - offset, behavior: 'instant'});
    }
  });
  window.addEventListener('popstate', () => {
    if (/^https?:$/.test(location.protocol)) setLanguage(new URLSearchParams(location.search).get('lang') === 'zh');
  });

  document.querySelectorAll('.actions button').forEach(button => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') === 'false';
      button.parentElement.querySelectorAll('button').forEach(other => {
        const show = open && other === button;
        other.setAttribute('aria-expanded', String(show));
        document.getElementById(other.getAttribute('aria-controls')).hidden = !show;
      });
      requestUpdate();
    });
  });
  document.querySelectorAll('.copy').forEach(button => {
    const label = button.querySelector('[aria-live]');
    const initial = label.innerHTML;
    let reset;
    button.addEventListener('click', async () => {
      const code = button.parentElement.querySelector('code');
      let copied = false;
      try {
        await navigator.clipboard.writeText(code.textContent);
        copied = true;
      } catch {
        const sel = window.getSelection();
        sel.selectAllChildren(code);
        try { copied = document.execCommand('copy'); } catch {}
        if (copied) sel.removeAllRanges();
      }
      label.textContent = copied ? (zh() ? '已复制' : 'Copied') : (zh() ? '已选中，请手动复制' : 'Selected for manual copy');
      clearTimeout(reset);
      reset = setTimeout(() => { label.innerHTML = initial; }, 2400);
    });
  });
  // Open the full portrait without loading a second copy of the file.
  const portrait = document.querySelector('.portrait');
  const dialog = document.querySelector('.lightbox');
  portrait.addEventListener('click', () => {
    const img = dialog.querySelector('img');
    if (!img.hasAttribute('src')) img.src = portrait.querySelector('img').src;
    dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
