import { useCallback, useEffect, useState } from 'react';
import '@fontsource-variable/literata';
import * as api from './api';
import BookForm from './BookForm';
import Cover from './Cover';
import CoverDialog from './CoverDialog';
import './App.css';
import { Garland, Santa, Snow } from './festive/Festive';

const LOW_STOCK = 3;

const SORTS = {
  newest: { label: 'Сүүлд нэмсэн', compare: (a, b) => b.id - a.id },
  title: { label: 'Нэрээр', compare: (a, b) => a.title.localeCompare(b.title, 'mn') },
  price: { label: 'Үнэ: багаас их', compare: (a, b) => a.price - b.price },
  stock: { label: 'Үлдэгдэл: багаас их', compare: (a, b) => a.stock - b.stock },
};

const number = (value) => value.toLocaleString('en-US');
const money = (value) => `${number(value)}₮`;

const dateTime = (iso) => {
  const date = new Date(iso);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function App() {
  const [books, setBooks] = useState(null); // null: хараахан ачаалаагүй
  const [sales, setSales] = useState(null);
  const [form, setForm] = useState(null); // null: хаалттай, {}: шинэ ном, { book }: засаж буй ном
  const [zoomed, setZoomed] = useState(null); // хавтсыг нь томруулж буй ном
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { text, error, saleId }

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
      setNotice({ text: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }, [load]);

  useEffect(() => {
    run(async () => null);
  }, [run]);

  const openForm = (book) => {
    setForm(book ? { book } : {});
    window.scrollTo(0, 0);
  };

  const save = (values) => run(async () => {
    await api.saveBook(values, form.book?.id);
    setForm(null);
    return { text: `«${values.title.trim()}» хадгалагдлаа.` };
  });

  const sell = (book) => run(async () => {
    const sale = await api.sellBook(book.id);
    return { text: `«${book.title}» 1 ширхэг зарагдлаа: ${money(book.price)}.`, saleId: sale.id };
  });

  const cancelSale = (id) => run(async () => {
    await api.cancelSale(id);
    return { text: 'Борлуулалтыг буцаалаа.' };
  });

  const remove = (book) => {
    if (!window.confirm(`«${book.title}» номыг бүртгэлээс устгах уу?`)) return;
    run(async () => {
      await api.deleteBook(book.id);
      if (form?.book?.id === book.id) setForm(null);
      return { text: `«${book.title}» устгагдлаа.` };
    });
  };

  const allBooks = books || [];
  const categories = [...new Set(allBooks.map((book) => book.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'mn'));
  // Сонгосон ангиллын сүүлийн ном устсан бол шүүлтийг үл тооно.
  const activeCategory = categories.includes(category) ? category : '';
  const search = query.trim().toLowerCase();
  const visible = allBooks
    .filter((book) => !activeCategory || book.category === activeCategory)
    .filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(search))
    .sort(SORTS[sort].compare);

  // Ангилал бүрийг тусдаа бүлэг болгоно. Ангилалгүй номууд хамгийн сүүлд орно.
  const groups = [...categories, '']
    .map((name) => ({ name: name || 'Ангилалгүй', books: visible.filter((book) => book.category === name) }))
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
              <h1>Номын дэлгүүр</h1>
              <p>Шинэ жилийн мэнд хүргэе!</p>
            </div>
            {books && !form && <button className="add" onClick={() => openForm()}>Ном нэмэх</button>}
          </div>
          {books && (
            <dl className="stats">
              <div><dt>Өнөөдрийн орлого</dt><dd>{money(sales.today.revenue)}</dd></div>
              <div><dt>Өнөөдөр зарсан</dt><dd>{number(sales.today.quantity)} ш</dd></div>
              <div><dt>Нийт үлдэгдэл</dt><dd>{number(totalStock)} ш</dd></div>
              <div><dt>Үлдэгдлийн үнэ</dt><dd>{money(totalValue)}</dd></div>
            </dl>
          )}
        </div>
      </header>

      <div className="wrap page">
        <div role="status" className="status">
          {notice && (
            <div className={notice.error ? 'notice error' : 'notice'}>
              <span>{notice.text}</span>
              {notice.saleId && <button onClick={() => cancelSale(notice.saleId)} disabled={busy}>Буцаах</button>}
            </div>
          )}
        </div>

        {!books && (busy
          ? <p className="empty">Ачаалж байна…</p>
          : <p className="empty"><button onClick={() => run(async () => null)}>Дахин оролдох</button></p>)}

        {books && (
          <main>
            {form && (
              <BookForm key={form.book?.id || 'new'} book={form.book} categories={categories}
                busy={busy} onSave={save} onCancel={() => setForm(null)} />
            )}

            {books.length === 0 ? (
              <p className="empty">Бүртгэлд ном алга. «Ном нэмэх» товчоор эхний номоо бүртгэнэ үү.</p>
            ) : (
              <>
                <div className="tools">
                  <input type="search" aria-label="Хайх" placeholder="Номын нэр эсвэл зохиогчоор хайх"
                    value={query} onChange={(event) => setQuery(event.target.value)} />
                  <select aria-label="Эрэмбэ" value={sort} onChange={(event) => setSort(event.target.value)}>
                    {Object.entries(SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </div>
                {categories.length > 0 && (
                  <div className="chips" role="group" aria-label="Ангилал">
                    {['', ...categories].map((name) => (
                      <button key={name} aria-pressed={activeCategory === name} onClick={() => setCategory(name)}>
                        {name || 'Бүх ном'} <span>{name ? books.filter((book) => book.category === name).length : books.length}</span>
                      </button>
                    ))}
                  </div>
                )}

                {visible.length === 0 && <p className="empty">Хайлтад тохирох ном олдсонгүй.</p>}
                {groups.map((group) => (
                  <section key={group.name} className="group">
                    <Garland />
                    <h2>{group.name} <span>{group.books.length} ном</span></h2>
                    <ul className="books">
                      {group.books.map((book) => (
                        <li key={book.id} className={book.stock === 0 ? 'book sold-out' : 'book'}>
                          {book.cover ? (
                            <button className="cover-button" onClick={() => setZoomed(book)} aria-label={`Зургийг томруулах: ${book.title}`}>
                              <Cover src={api.coverUrl(book)} title={book.title} />
                            </button>
                          ) : <Cover title={book.title} />}
                          <div className="book-info">
                            <h3>{book.title}</h3>
                            <p className="author">{book.author}, {book.year}</p>
                            <p className="price">
                              <strong>{money(book.price)}</strong>
                              {book.stock === 0 ? <span className="stock out">Дууссан</span>
                                : <span className={book.stock <= LOW_STOCK ? 'stock low' : 'stock'}>{number(book.stock)} ш{book.stock <= LOW_STOCK && ' · цөөн'}</span>}
                            </p>
                            <div className="actions">
                              <button className="sell" onClick={() => sell(book)} disabled={busy || book.stock === 0} aria-label={`Зарах: ${book.title}`}>Зарах</button>
                              <button className="quiet" onClick={() => openForm(book)} disabled={busy} aria-label={`Засах: ${book.title}`}>Засах</button>
                              <button className="quiet danger" onClick={() => remove(book)} disabled={busy} aria-label={`Устгах: ${book.title}`}>Устгах</button>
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
                <h2 id="sales-title">Сүүлийн борлуулалт</h2>
                <ul className="sales">
                  {sales.recent.map((sale) => (
                    <li key={sale.id}>
                      <time dateTime={sale.sold_at}>{dateTime(sale.sold_at)}</time>
                      <span className="sale-title">{sale.title}</span>
                      <span className="num">{sale.quantity} ш · {money(sale.price * sale.quantity)}</span>
                      <button onClick={() => cancelSale(sale.id)} disabled={busy} aria-label={`Буцаах: ${sale.title}`}>Буцаах</button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {api.inBrowser && (
              <p className="storage-note">Энэ бол туршилтын веб хувилбар. Таны хийсэн өөрчлөлт зөвхөн энэ хөтөч дээр хадгалагдана.</p>
            )}
          </main>
        )}
      </div>

      {zoomed && <CoverDialog book={zoomed} onClose={() => setZoomed(null)} />}
    </>
  );
}

export default App;
