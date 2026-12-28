import AppError from './AppError';

// `npm start` үед сервер тусдаа 5000 порт дээр, бусад үед энэ хуудастай нэг хаяг дээр байна.
const BASE = process.env.NODE_ENV === 'development' ? 'http://localhost:5000/api' : '/api';

const ERROR_CODES = { 400: 'invalid', 404: 'notFound', 409: 'soldOut', 413: 'tooLarge' };

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new AppError('offline');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new AppError(ERROR_CODES[response.status] || 'unknown');
  return data;
}

export const getBooks = () => request('GET', '/books');
export const saveBook = (book, id) => (id ? request('PUT', `/books/${id}`, book) : request('POST', '/books', book));
export const deleteBook = (id) => request('DELETE', `/books/${id}`);
export const getSales = () => request('GET', '/sales');
export const sellBook = (bookId) => request('POST', '/sales', { bookId, quantity: 1 });
export const cancelSale = (id) => request('DELETE', `/sales/${id}`);
export const coverUrl = (book) => `${BASE}/books/${book.id}/cover?v=${book.cover}`;
