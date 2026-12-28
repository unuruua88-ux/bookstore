import AppError from './AppError';
import sampleBooks from './sampleBooks.json';

// serverApi.js-тэй ижил үйлдлүүд, гэхдээ бүртгэлийг энэ хөтчийн localStorage-д хадгална.
const KEY = 'bookstore';

// Зочны сүүлд үзсэнээс хойш нэмэгдсэн жишээ номуудыг түүний бүртгэлд оруулна.
// Устгасан хуучин жишээ ном нь буцаж ирэхгүй.
function addNewSamples(data) {
  // Хуучин хувилбар тоог хадгалдаггүй байсан: анхных нь 16, дараагийнх нь 26 жишээтэй.
  const seen = data.samples ?? (data.books.some((book) => /^\/covers\/(1[7-9]|2[0-6])\.jpg$/.test(book.cover)) ? 26 : 16);
  sampleBooks.slice(seen).forEach((book) => data.books.push({ ...book, id: data.nextId++ }));
  data.samples = sampleBooks.length;
  return data;
}

function read() {
  // Үргэлж шинэ хуулбар буцаана. Эс бөгөөс жишээ номын жагсаалт өөрөө өөрчлөгдөнө.
  const initial = { books: sampleBooks, sales: [], nextId: sampleBooks.length + 1, samples: sampleBooks.length };
  return addNewSamples(JSON.parse(localStorage.getItem(KEY) || JSON.stringify(initial)));
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new AppError('storageFull');
  }
}

function findBook(data, id) {
  const book = data.books.find((item) => item.id === id);
  if (!book) throw new AppError('notFound');
  return book;
}

export async function getBooks() {
  return read().books;
}

export async function saveBook({ cover, ...values }, id) {
  const data = read();
  const book = id ? findBook(data, id) : { id: data.nextId++, cover: null };
  Object.assign(book, values, {
    title: values.title.trim(),
    author: values.author.trim(),
    category: values.category.trim(),
  });
  if (!book.title || !book.author) throw new AppError('invalid');
  if (cover !== undefined) book.cover = cover;
  if (!id) data.books.push(book);
  write(data);
  return book;
}

export async function deleteBook(id) {
  const data = read();
  findBook(data, id);
  write({ ...data, books: data.books.filter((book) => book.id !== id) });
}

export async function getSales() {
  const { sales } = read();
  const midnight = new Date().setHours(0, 0, 0, 0);
  const today = sales.filter((sale) => new Date(sale.sold_at) >= midnight);
  return {
    today: {
      revenue: today.reduce((sum, sale) => sum + sale.price * sale.quantity, 0),
      quantity: today.reduce((sum, sale) => sum + sale.quantity, 0),
    },
    recent: sales.slice(-20).reverse(),
  };
}

export async function sellBook(bookId) {
  const data = read();
  const book = findBook(data, bookId);
  if (book.stock < 1) throw new AppError('soldOut');
  book.stock -= 1;
  const sale = { id: data.nextId++, book_id: book.id, title: book.title, price: book.price, quantity: 1, sold_at: new Date().toISOString() };
  data.sales.push(sale);
  write(data);
  return sale;
}

export async function cancelSale(id) {
  const data = read();
  const sale = data.sales.find((item) => item.id === id);
  if (!sale) throw new AppError('notFound');
  const book = data.books.find((item) => item.id === sale.book_id);
  if (book) book.stock += sale.quantity;
  write({ ...data, sales: data.sales.filter((item) => item.id !== id) });
}

export const coverUrl = (book) => book.cover;
