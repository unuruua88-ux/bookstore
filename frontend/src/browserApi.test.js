import * as api from './browserApi';
import sampleBooks from './sampleBooks.json';

const values = { title: ' Шинэ ном ', author: 'Зохиогч', category: '', year: 2026, price: 1000, stock: 1 };

beforeEach(() => localStorage.clear());

test('анх жишээ номуудтай нээгдэнэ', async () => {
  expect(await api.getBooks()).toHaveLength(sampleBooks.length);
});

test('нэмэх, засах, устгах өөрчлөлт хадгалагдана', async () => {
  const { id } = await api.saveBook({ ...values, cover: 'data:a' });
  await api.saveBook({ ...values, price: 2000, cover: undefined }, id);
  expect((await api.getBooks()).find((book) => book.id === id)).toMatchObject({ title: 'Шинэ ном', price: 2000, cover: 'data:a' });
  await api.saveBook({ ...values, cover: null }, id);
  expect((await api.getBooks()).find((book) => book.id === id).cover).toBeNull();
  await api.deleteBook(id);
  expect(await api.getBooks()).toHaveLength(sampleBooks.length);
  await expect(api.saveBook({ ...values, title: ' ' })).rejects.toThrow();
});

test('зарахад үлдэгдэл хасагдаж, буцаахад сэргэнэ', async () => {
  const { id } = await api.saveBook(values);
  const stock = async () => (await api.getBooks()).find((book) => book.id === id).stock;
  const sale = await api.sellBook(id);
  expect(await stock()).toBe(0);
  expect((await api.getSales()).today).toEqual({ revenue: 1000, quantity: 1 });
  await expect(api.sellBook(id)).rejects.toThrow('soldOut');
  await api.cancelSale(sale.id);
  expect(await stock()).toBe(1);
  expect((await api.getSales()).recent).toEqual([]);
});
