import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from './api';
import App from './App';

jest.mock('./api');

const books = [
  { id: 1, title: 'Тунгалаг Тамир', author: 'Ч.Лодойдамба', year: 1962, category: 'Роман', price: 35000, stock: 5 },
  { id: 2, title: 'Гарри Поттер', author: 'Ж.К.Роулинг', year: 1997, category: 'Уран зөгнөл', price: 42000, stock: 0 },
];

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = jest.fn();
  api.getBooks.mockResolvedValue(books);
  api.getSales.mockResolvedValue({ today: { revenue: 0, quantity: 0 }, recent: [] });
});

test('ном хайхад тохирох ном л үлдэнэ', async () => {
  render(<App />);
  await screen.findByText('Тунгалаг Тамир');
  userEvent.type(screen.getByLabelText('Хайх'), 'роулинг');
  expect(screen.getByText('Гарри Поттер')).toBeInTheDocument();
  expect(screen.queryByText('Тунгалаг Тамир')).not.toBeInTheDocument();
});

test('дууссан номыг зарах боломжгүй', async () => {
  render(<App />);
  expect(await screen.findByLabelText('Зарах: Гарри Поттер')).toBeDisabled();
});

test('шинэ номын тоон утгыг тоо болгож илгээнэ', async () => {
  api.saveBook.mockResolvedValue({});
  render(<App />);
  userEvent.click(await screen.findByText('Ном нэмэх'));
  userEvent.type(screen.getByLabelText('Номын нэр'), 'Шинэ ном');
  userEvent.type(screen.getByLabelText('Зохиогч'), 'Зохиогч');
  userEvent.type(screen.getByLabelText('Хэвлэгдсэн он'), '2026');
  userEvent.type(screen.getByLabelText('Үнэ (₮)'), '20000');
  userEvent.click(screen.getByText('Хадгалах'));
  await screen.findByText('«Шинэ ном» хадгалагдлаа.');
  expect(api.saveBook).toHaveBeenCalledWith(
    { title: 'Шинэ ном', author: 'Зохиогч', category: '', year: 2026, price: 20000, stock: 1, cover: undefined }, undefined);
});

test('сервер унтраалттай бол хоосон жагсаалт биш, алдаа харуулна', async () => {
  api.getBooks.mockRejectedValue(Object.assign(new Error(), { code: 'offline' }));
  render(<App />);
  expect(await screen.findByText(/^Сервертэй холбогдож чадсангүй/)).toBeInTheDocument();
  expect(screen.getByText('Дахин оролдох')).toBeInTheDocument();
});

test('номуудыг ангиллаар бүлэглэж, ангилалгүйг сүүлд харуулна', async () => {
  api.getBooks.mockResolvedValue([{ ...books[0], id: 3, title: 'Ангилалгүй ном', category: '' }, ...books]);
  render(<App />);
  await screen.findByText('Тунгалаг Тамир');
  const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
  expect(headings).toEqual(['Роман 1 ном', 'Уран зөгнөл 1 ном', 'Ангилалгүй 1 ном']);
});

test('хэл солиход хуудас, номын нэр орчуулагдаж, сонголт хадгалагдана', async () => {
  const { unmount } = render(<App />);
  await screen.findByText('Гарри Поттер');
  userEvent.click(screen.getByText('日本語'));
  expect(screen.getByText('清きタミル川')).toBeInTheDocument();
  expect(screen.getByText('本を追加')).toBeInTheDocument();
  expect(document.documentElement.lang).toBe('ja');
  userEvent.click(screen.getByText('English'));
  expect(screen.getByText('The Clear Tamir River')).toBeInTheDocument();
  expect(screen.getByText('Гарри Поттер')).toBeInTheDocument(); // орчуулгагүй нэр хэвээрээ
  unmount();
  render(<App />);
  expect(await screen.findByText('Add book')).toBeInTheDocument();
});
