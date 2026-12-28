import { useCallback, useEffect, useState } from 'react';
import '@fontsource-variable/literata';
import * as api from './api';
import BookForm from './BookForm';
import Cover from './Cover';
import CoverDialog from './CoverDialog';
import { LANGUAGES, loadLanguage, saveLanguage } from './i18n';
import './App.css';
import { Garland, Santa, Snow } from './festive/Festive';

const LOW_STOCK = 3;

const SORTS = {
  newest: (a, b) => b.id - a.id,
  title: (a, b, byName) => byName(a.title, b.title),
  price: (a, b) => a.price - b.price,
  stock: (a, b) => a.stock - b.stock,
};

const number = (value) => value.toLocaleString('en-US');
const money = (value) => `${number(value)}₮`;

const dateTime = (iso) => {
  const date = new Date(iso);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function App() {
  const [language, setLanguage] = useState(loadLanguage);
  const t = LANGUAGES[language];
  const name = (text) => t.names[text] || text; // мэдэгдэж буй ном, зохиогч, ангиллын орчуулга
  const byName = (a, b) => name(a).localeCompare(name(b), language);

  const [books, setBooks] = useState(null); // null: хараахан ачаалаагүй
  const [sales, setSales] = useState(null);
  const [form, setForm] = useState(null); // null: хаалттай, {}: шинэ ном, { book }: засаж буй ном
  const [zoomed, setZoomed] = useState(null); // хавтсыг нь томруулж буй ном
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { text: (t) => мэдэгдэл, error, saleId }

  const load = useCallback(async () => {
    const [bookList, saleData] = await Promise.all([api.getBooks(), api.getSales()]);
    setBooks(bookList);
    setSales(saleData);
  }, []);

  // Үйлдлийг гүйцэтгээд жагсаалтыг шинэчилж, үр дүнг хэрэглэгчид мэдэгдэнэ.
  const run = useCallback(async (action) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      await load();
      setNotice(result);
    } catch (error) {
      setNotice({ text: (t) => t.errors[error.code] || t.errors.unknown, error: true });
    } finally {
      setBusy(false);
    }
  }, [load]);

  useEffect(() => {
    run(async () => null);
  }, [run]);

  useEffect(() => {
    saveLanguage(language);
    document.documentElement.lang = language;
    document.title = t.title;
  }, [language, t]);

  const openForm = (book) => {
    setForm(book ? { book } : {});
    window.scrollTo(0, 0);
  };

  const save = (values) => run(async () => {
    await api.saveBook(values, form.book?.id);
    setForm(null);
    return { text: (t) => t.saved(values.title.trim()) };
  });

  const sell = (book) => run(async () => {
    const sale = await api.sellBook(book.id);
    return { text: (t) => t.sold(t.names[book.title] || book.title, money(book.price)), saleId: sale.id };
  });

  const cancelSale = (id) => run(async () => {
    await api.cancelSale(id);
    return { text: (t) => t.saleUndone };
  });

  const remove = (book) => {
    if (!window.confirm(t.confirmRemove(name(book.title)))) return;
    run(async () => {
      await api.deleteBook(book.id);
      if (form?.book?.id === book.id) setForm(null);
      return { text: (t) => t.removed(t.names[book.title] || book.title) };
    });
  };

  const allBooks = books || [];
  const categories = [...new Set(allBooks.map((book) => book.category).filter(Boolean))].sort(byName);
  // Сонгосон ангиллын сүүлийн ном устсан бол шүүлтийг үл тооно.
  const activeCategory = categories.includes(category) ? category : '';
  const search = query.trim().toLowerCase();
  const visible = allBooks
    .filter((book) => !activeCategory || book.category === activeCategory)
    .filter((book) => `${book.title} ${book.author} ${name(book.title)} ${name(book.author)}`.toLowerCase().includes(search))
    .sort((a, b) => SORTS[sort](a, b, byName));

  // Ангилал бүрийг тусдаа бүлэг болгоно. Ангилалгүй номууд хамгийн сүүлд орно.
  const groups = [...categories, '']
    .map((key) => ({ key, books: visible.filter((book) => book.category === key) }))
    .filter((group) => group.books.length > 0);

  const totalStock = allBooks.reduce((sum, book) => sum + book.stock, 0);
  const totalValue = allBooks.reduce((sum, book) => sum + book.stock * book.price, 0);

  return (
    <>
      <Snow />
      <header className="hero">
        <Santa />
        <div className="wrap">
          <div className="hero-top">
            <div>
              <h1>{t.title}</h1>
              <p>{t.greeting}</p>
            </div>
            <div className="languages" role="group" aria-label={t.language}>
              {Object.entries(LANGUAGES).map(([key, { label }]) => (
                <button key={key} lang={key} aria-pressed={language === key} onClick={() => setLanguage(key)}>{label}</button>
              ))}
            </div>
            {books && !form && <button className="add" onClick={() => openForm()}>{t.add}</button>}
          </div>
          {books && (
            <dl className="stats">
              <div><dt>{t.stats.revenue}</dt><dd>{money(sales.today.revenue)}</dd></div>
              <div><dt>{t.stats.sold}</dt><dd>{t.copies(number(sales.today.quantity))}</dd></div>
              <div><dt>{t.stats.stock}</dt><dd>{t.copies(number(totalStock))}</dd></div>
              <div><dt>{t.stats.value}</dt><dd>{money(totalValue)}</dd></div>
            </dl>
          )}
        </div>
      </header>

      <div className="wrap page">
        <div role="status" className="status">
          {notice && (
            <div className={notice.error ? 'notice error' : 'notice'}>
              <span>{notice.text(t)}</span>
              {notice.saleId && <button onClick={() => cancelSale(notice.saleId)} disabled={busy}>{t.undo}</button>}
            </div>
          )}
        </div>

        {!books && (busy
          ? <p className="empty">{t.loading}</p>
          : <p className="empty"><button onClick={() => run(async () => null)}>{t.retry}</button></p>)}

        {books && (
          <main>
            {form && (
              <BookForm t={t} key={form.book?.id || 'new'} book={form.book} categories={categories}
                busy={busy} onSave={save} onCancel={() => setForm(null)} />
            )}

            {books.length === 0 ? (
              <p className="empty">{t.empty}</p>
            ) : (
              <>
                <div className="tools">
                  <input type="search" aria-label={t.search} placeholder={t.searchHint}
                    value={query} onChange={(event) => setQuery(event.target.value)} />
                  <select aria-label={t.sort} value={sort} onChange={(event) => setSort(event.target.value)}>
                    {Object.keys(SORTS).map((key) => <option key={key} value={key}>{t.sorts[key]}</option>)}
                  </select>
                </div>
                {categories.length > 0 && (
                  <div className="chips" role="group" aria-label={t.category}>
                    {['', ...categories].map((key) => (
                      <button key={key} aria-pressed={activeCategory === key} onClick={() => setCategory(key)}>
                        {key ? name(key) : t.allBooks} <span>{key ? books.filter((book) => book.category === key).length : books.length}</span>
                      </button>
                    ))}
                  </div>
                )}

                {visible.length === 0 && <p className="empty">{t.noResults}</p>}
                {groups.map((group) => (
                  <section key={group.key} className="group">
                    <Garland />
                    <h2>{group.key ? name(group.key) : t.noCategory} <span>{t.books(number(group.books.length))}</span></h2>
                    <ul className="books">
                      {group.books.map((book) => (
                        <li key={book.id} className={book.stock === 0 ? 'book sold-out' : 'book'}>
                          {book.cover ? (
                            <button className="cover-button" onClick={() => setZoomed(book)} aria-label={`${t.zoom}: ${name(book.title)}`}>
                              <Cover src={api.coverUrl(book)} title={name(book.title)} />
                            </button>
                          ) : <Cover title={name(book.title)} />}
                          <div className="book-info">
                            <h3>{name(book.title)}</h3>
                            <p className="author">{name(book.author)}, {book.year}</p>
                            <p className="price">
                              <strong>{money(book.price)}</strong>
                              {book.stock === 0 ? <span className="stock out">{t.soldOut}</span>
                                : <span className={book.stock <= LOW_STOCK ? 'stock low' : 'stock'}>{t.copies(number(book.stock))}{book.stock <= LOW_STOCK && ` · ${t.few}`}</span>}
                            </p>
                            <div className="actions">
                              <button className="sell" onClick={() => sell(book)} disabled={busy || book.stock === 0} aria-label={`${t.sell}: ${name(book.title)}`}>{t.sell}</button>
                              <button className="quiet" onClick={() => openForm(book)} disabled={busy} aria-label={`${t.edit}: ${name(book.title)}`}>{t.edit}</button>
                              <button className="quiet danger" onClick={() => remove(book)} disabled={busy} aria-label={`${t.remove}: ${name(book.title)}`}>{t.remove}</button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </>
            )}

            {sales.recent.length > 0 && (
              <section className="panel recent" aria-labelledby="sales-title">
                <h2 id="sales-title">{t.recentSales}</h2>
                <ul className="sales">
                  {sales.recent.map((sale) => (
                    <li key={sale.id}>
                      <time dateTime={sale.sold_at}>{dateTime(sale.sold_at)}</time>
                      <span className="sale-title">{name(sale.title)}</span>
                      <span className="num">{t.copies(number(sale.quantity))} · {money(sale.price * sale.quantity)}</span>
                      <button onClick={() => cancelSale(sale.id)} disabled={busy} aria-label={`${t.undo}: ${name(sale.title)}`}>{t.undo}</button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {api.inBrowser && (
              <p className="storage-note">{t.storageNote}</p>
            )}
          </main>
        )}
      </div>

      {zoomed && <CoverDialog book={zoomed} title={name(zoomed.title)} t={t} onClose={() => setZoomed(null)} />}
    </>
  );
}

export default App;
