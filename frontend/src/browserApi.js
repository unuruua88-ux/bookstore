import sampleBooks from './sampleBooks.json';

// serverApi.js-тэй ижил үйлдлүүд, гэхдээ бүртгэлийг энэ хөтчийн localStorage-д хадгална.
const KEY = 'bookstore';

function read() {
  const saved = localStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : { books: sampleBooks, sales: [], nextId: sampleBooks.length + 1 };
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error('Хөтчийн санах ой дүүрсэн тул хадгалж чадсангүй. Зарим номын зургийг арилгана уу.');
  }
}

function findBook(data, id) {
  const book = data.books.find((item) => item.id === id);
  if (!book) throw new Error('Ном олдсонгүй.');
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
  if (!book.title || !book.author) throw new Error('Номын нэр, зохиогчийг оруулна уу.');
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
  if (book.stock < 1) throw new Error(`«${book.title}» номын үлдэгдэл хүрэлцэхгүй байна.`);
  book.stock -= 1;
  const sale = { id: data.nextId++, book_id: book.id, title: book.title, price: book.price, quantity: 1, sold_at: new Date().toISOString() };
  data.sales.push(sale);
  write(data);
  return sale;
}

export async function cancelSale(id) {
  const data = read();
  const sale = data.sales.find((item) => item.id === id);
  if (!sale) throw new Error('Борлуулалт олдсонгүй.');
  const book = data.books.find((item) => item.id === sale.book_id);
  if (book) book.stock += sale.quantity;
  write({ ...data, sales: data.sales.filter((item) => item.id !== id) });
}

export const coverUrl = (book) => book.cover;
