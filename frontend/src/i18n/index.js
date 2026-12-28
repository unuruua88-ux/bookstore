import en from './en';
import ja from './ja';
import mn from './mn';

export const LANGUAGES = { mn, en, ja };

const KEY = 'bookstore-language';

export function loadLanguage() {
  const saved = localStorage.getItem(KEY);
  return LANGUAGES[saved] ? saved : 'mn';
}

export function saveLanguage(language) {
  localStorage.setItem(KEY, language);
}
