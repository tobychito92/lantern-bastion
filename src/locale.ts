import english from './content.en.json';
export type GameLanguage = 'zh-Hant' | 'en';
const key = 'lantern_bastion_language';
let language: GameLanguage = 'zh-Hant';
const listeners = new Set<() => void>();
const original = new WeakMap<HTMLElement, string>();

export function tr(chinese: string, translated: string): string {
  return language === 'en' ? translated : chinese;
}
export function localize(value: string): string {
  return language === 'en' ? (english as Record<string, string>)[value] ?? value : value;
}
export function onLocaleChange(fn: () => void): void { listeners.add(fn); }

function applyLanguage(): void {
  document.documentElement.lang = language;
  document.title = tr('風雪燈城 · Lantern Bastion', 'Lantern Bastion');
  for (const node of document.querySelectorAll<HTMLElement>('[data-en]')) {
    if (!original.has(node)) original.set(node, node.textContent ?? '');
    node.textContent = tr(original.get(node)!, node.dataset.en!);
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-en-aria]')) {
    const initial = node.dataset.zhAria ?? node.getAttribute('aria-label') ?? '';
    node.dataset.zhAria = initial;
    node.setAttribute('aria-label', tr(initial, node.dataset.enAria!));
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-language-toggle]')) {
    button.textContent = tr('English', '繁體中文');
    button.lang = tr('en', 'zh-Hant');
    button.setAttribute('aria-label', tr('Switch to English', '切換至繁體中文'));
  }
  for (const callback of listeners) callback();
}

export function initLocale(): void {
  const configured = document.documentElement.dataset.defaultLang === 'en' ? 'en' : 'zh-Hant';
  let selected: string | null = null;
  try { selected = localStorage.getItem(key); } catch { /* sandbox */ }
  language = selected === 'en' || selected === 'zh-Hant' ? selected : configured;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-language-toggle]')) {
    button.addEventListener('click', () => {
      language = language === 'en' ? 'zh-Hant' : 'en';
      try { localStorage.setItem(key, language); } catch { /* in-memory preference still works */ }
      applyLanguage();
    });
  }
  applyLanguage();
}
