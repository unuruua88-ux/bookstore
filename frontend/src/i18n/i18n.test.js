import { LANGUAGES } from '.';
import sampleBooks from '../sampleBooks.json';

const keys = (value, path = '') => Object.entries(value).flatMap(([key, item]) => (
  item && typeof item === 'object' ? keys(item, `${path}${key}.`) : [path + key]));

test.each(['en', 'ja'])('%s хэлэнд бүх бичвэр, жишээ номын орчуулга бүрэн байна', (language) => {
  const { names, ...messages } = LANGUAGES[language];
  const { names: ignored, ...original } = LANGUAGES.mn;
  expect(keys(messages)).toEqual(keys(original));
  const missing = sampleBooks.flatMap((book) => [book.title, book.author, book.category]).filter((name) => /[А-Яа-я]/.test(name) && !names[name]);
  expect(missing).toEqual([]);
});
