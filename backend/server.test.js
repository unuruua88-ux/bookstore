const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, openDatabase } = require('./server');

let server;
const book = { title: ' Тунгалаг Тамир ', author: 'Ч.Лодойдамба', year: 1962, category: 'Роман', price: 35000, stock: 2 };

const call = async (method, url, body) => {
  const response = await fetch(`http://localhost:${server.address().port}/api${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
};

before(() => new Promise((resolve) => {
  server = createApp(openDatabase(':memory:')).listen(0, 'localhost', resolve);
}));
after(() => server.close());

test('ном нэмэх, засах, устгах', async () => {
  const created = await call('POST', '/books', book);
  assert.equal(created.status, 201);
  assert.equal(created.data.title, 'Тунгалаг Тамир');
  const { id } = created.data;

  const updated = await call('PUT', `/books/${id}`, { ...book, price: 40000 });
  assert.equal(updated.data.price, 40000);

  assert.equal((await call('DELETE', `/books/${id}`)).status, 204);
  assert.equal((await call('DELETE', `/books/${id}`)).status, 404);
  assert.equal((await call('PUT', `/books/${id}`, book)).status, 404);
});

test('буруу мэдээллийг хүлээж авахгүй', async () => {
  const wrong = [{ title: '  ' }, { year: 99 }, { price: -1 }, { stock: 1.5 }, { price: '100' }];
  for (const change of wrong) {
    assert.equal((await call('POST', '/books', { ...book, ...change })).status, 400);
  }
  assert.equal((await call('POST', '/books')).status, 400);
});

test('зарахад үлдэгдэл хасагдаж, буцаахад нэмэгдэнэ', async () => {
  const { id } = (await call('POST', '/books', book)).data;
  const stock = async () => (await call('GET', '/books')).data.find((item) => item.id === id).stock;

  const sale = await call('POST', '/sales', { bookId: id, quantity: 2 });
  assert.equal(sale.status, 201);
  assert.equal(await stock(), 0);
  assert.deepEqual((await call('GET', '/sales')).data.today, { revenue: 70000, quantity: 2 });

  assert.equal((await call('POST', '/sales', { bookId: id, quantity: 1 })).status, 409);
  assert.equal((await call('POST', '/sales', { bookId: id, quantity: -1 })).status, 400);

  assert.equal((await call('DELETE', `/sales/${sale.data.id}`)).status, 204);
  assert.equal(await stock(), 2);
  assert.equal((await call('GET', '/sales')).data.today.revenue, 0);
});

test('ном устсан ч борлуулалтын түүх үлдэнэ', async () => {
  const { id } = (await call('POST', '/books', book)).data;
  const sale = (await call('POST', '/sales', { bookId: id, quantity: 1 })).data;
  await call('DELETE', `/books/${id}`);
  const { recent } = (await call('GET', '/sales')).data;
  assert.equal(recent[0].title, 'Тунгалаг Тамир');
  assert.equal(recent[0].book_id, null);
  assert.equal((await call('DELETE', `/sales/${sale.id}`)).status, 204);
});

test('номын зураг нэмэх, хэвээр үлдээх, устгах', async () => {
  const cover = `data:image/jpeg;base64,${Buffer.from('ffd8ffe000', 'hex').toString('base64')}`;
  const created = (await call('POST', '/books', { ...book, cover })).data;
  assert.ok(created.cover);
  const image = () => fetch(`http://localhost:${server.address().port}/api/books/${created.id}/cover`);
  const response = await image();
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.equal(Buffer.from(await response.arrayBuffer()).toString('hex'), 'ffd8ffe000');

  assert.equal((await call('PUT', `/books/${created.id}`, book)).data.cover, created.cover);
  assert.equal((await call('PUT', `/books/${created.id}`, { ...book, cover: 'data:image/jpeg;base64,AAAA' })).status, 400);
  assert.equal((await call('PUT', `/books/${created.id}`, { ...book, cover: null })).data.cover, null);
  assert.equal((await image()).status, 404);

  // Зурагтай ном устгахад зураг нь хамт устна.
  await call('PUT', `/books/${created.id}`, { ...book, cover });
  assert.equal((await call('DELETE', `/books/${created.id}`)).status, 204);
  assert.equal((await image()).status, 404);
});
