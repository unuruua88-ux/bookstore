const fs = require('node:fs');
const path = require('node:path');
const { exec } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');
const cors = require('cors');

const PORT = Number(process.env.PORT) || 5000;
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'bookstore.db');
const BUILD_DIR = path.join(__dirname, '..', 'frontend', 'build');

// ---------- Өгөгдлийн сан ----------

function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS books (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      title    TEXT    NOT NULL,
      author   TEXT    NOT NULL,
      year     INTEGER NOT NULL,
      category TEXT    NOT NULL DEFAULT '',
      price    INTEGER NOT NULL CHECK (price >= 0),
      stock    INTEGER NOT NULL CHECK (stock >= 0)
    );
    -- Номын хавтасны зураг (JPEG). version өөрчлөгдөхөд хөтөч шинэ зургийг татна.
    CREATE TABLE IF NOT EXISTS covers (
      book_id INTEGER PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      image   BLOB    NOT NULL
    );
    -- Ном устсан ч борлуулалтын түүх үлдэхийн тулд нэр, үнийг хуулж хадгална.
    CREATE TABLE IF NOT EXISTS sales (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id  INTEGER REFERENCES books(id) ON DELETE SET NULL,
      title    TEXT    NOT NULL,
      price    INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      sold_at  TEXT    NOT NULL
    );
  `);
  return db;
}

// ---------- Шалгалт ----------

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readText(value, label, max, required = true) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) throw new HttpError(400, `${label} оруулна уу.`);
  if (text.length > max) throw new HttpError(400, `${label} ${max} тэмдэгтээс хэтрэхгүй байх ёстой.`);
  return text;
}

function readInteger(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `${label} ${min}–${max} хооронд бүхэл тоо байх ёстой.`);
  }
  return value;
}

function readBook(body) {
  const input = body || {};
  return [
    readText(input.title, 'Номын нэр', 200),
    readText(input.author, 'Зохиогчийн нэр', 200),
    readInteger(input.year, 'Хэвлэгдсэн он', 1000, new Date().getFullYear() + 1),
    readText(input.category, 'Ангилал', 100, false),
    readInteger(input.price, 'Үнэ', 0, 1_000_000_000),
    readInteger(input.stock, 'Үлдэгдэл', 0, 1_000_000),
  ];
}

// undefined: зургийг хэвээр үлдээх, null: устгах, Buffer: шинэ зураг
function readCover(body) {
  const cover = body?.cover;
  if (cover === undefined || cover === null) return cover;
  const prefix = 'data:image/jpeg;base64,';
  const image = typeof cover === 'string' && cover.startsWith(prefix) ? Buffer.from(cover.slice(prefix.length), 'base64') : null;
  // JPEG файл үргэлж FF D8 FF гэсэн байтаар эхэлдэг.
  if (!image || image.subarray(0, 3).toString('hex') !== 'ffd8ff') throw new HttpError(400, 'Зураг буруу форматтай байна.');
  return image;
}

// ---------- API ----------

function createApp(db) {
  const app = express();
  const SELECT_BOOKS = 'SELECT books.*, covers.version AS cover FROM books LEFT JOIN covers ON covers.book_id = books.id';
  const getBook = (id) => db.prepare(`${SELECT_BOOKS} WHERE books.id = ?`).get(id);

  const saveCover = (bookId, image) => {
    if (image === null) db.prepare('DELETE FROM covers WHERE book_id = ?').run(bookId);
    if (image) db.prepare('INSERT OR REPLACE INTO covers (book_id, version, image) VALUES (?, ?, ?)').run(bookId, Date.now(), image);
  };

  const inTransaction = (work) => {
    db.exec('BEGIN');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };

  // Зөвхөн хөгжүүлэлтийн хуудсанд (npm start) зөвшөөрнө.
  app.use(cors({ origin: 'http://localhost:3000' }));
  app.use(express.json({ limit: '3mb' }));

  app.get('/api/books', (req, res) => {
    res.json(db.prepare(`${SELECT_BOOKS} ORDER BY books.id DESC`).all());
  });

  app.post('/api/books', (req, res) => {
    const values = readBook(req.body);
    const cover = readCover(req.body);
    const book = inTransaction(() => {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO books (title, author, year, category, price, stock) VALUES (?, ?, ?, ?, ?, ?)')
        .run(...values);
      saveCover(lastInsertRowid, cover);
      return getBook(lastInsertRowid);
    });
    res.status(201).json(book);
  });

  app.put('/api/books/:id', (req, res) => {
    const { id } = req.params;
    const values = readBook(req.body);
    const cover = readCover(req.body);
    const book = inTransaction(() => {
      const { changes } = db
        .prepare('UPDATE books SET title = ?, author = ?, year = ?, category = ?, price = ?, stock = ? WHERE id = ?')
        .run(...values, id);
      if (!changes) throw new HttpError(404, 'Ном олдсонгүй.');
      saveCover(id, cover);
      return getBook(id);
    });
    res.json(book);
  });

  app.get('/api/books/:id/cover', (req, res) => {
    const cover = db.prepare('SELECT image FROM covers WHERE book_id = ?').get(req.params.id);
    if (!cover) throw new HttpError(404, 'Зураг олдсонгүй.');
    res.set('Cache-Control', 'private, max-age=31536000').type('image/jpeg').send(Buffer.from(cover.image));
  });

  app.delete('/api/books/:id', (req, res) => {
    const { changes } = db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
    if (!changes) throw new HttpError(404, 'Ном олдсонгүй.');
    res.status(204).end();
  });

  app.get('/api/sales', (req, res) => {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const today = db
      .prepare(`SELECT COALESCE(SUM(price * quantity), 0) AS revenue, COALESCE(SUM(quantity), 0) AS quantity
                FROM sales WHERE sold_at >= ?`)
      .get(midnight.toISOString());
    const recent = db.prepare('SELECT * FROM sales ORDER BY id DESC LIMIT 20').all();
    res.json({ today, recent });
  });

  app.post('/api/sales', (req, res) => {
    const { bookId, quantity } = req.body || {};
    readInteger(bookId, 'Номын дугаар', 1, Number.MAX_SAFE_INTEGER);
    readInteger(quantity, 'Тоо ширхэг', 1, 1_000_000);

    const sale = inTransaction(() => {
      const book = getBook(bookId);
      if (!book) throw new HttpError(404, 'Ном олдсонгүй.');
      if (book.stock < quantity) throw new HttpError(409, `«${book.title}» номын үлдэгдэл хүрэлцэхгүй байна.`);
      db.prepare('UPDATE books SET stock = stock - ? WHERE id = ?').run(quantity, bookId);
      const { lastInsertRowid } = db
        .prepare('INSERT INTO sales (book_id, title, price, quantity, sold_at) VALUES (?, ?, ?, ?, ?)')
        .run(bookId, book.title, book.price, quantity, new Date().toISOString());
      return db.prepare('SELECT * FROM sales WHERE id = ?').get(lastInsertRowid);
    });
    res.status(201).json(sale);
  });

  // Борлуулалтыг буцаахад номын үлдэгдэл эргэж нэмэгдэнэ.
  app.delete('/api/sales/:id', (req, res) => {
    inTransaction(() => {
      const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
      if (!sale) throw new HttpError(404, 'Борлуулалт олдсонгүй.');
      db.prepare('UPDATE books SET stock = stock + ? WHERE id = ?').run(sale.quantity, sale.book_id);
      db.prepare('DELETE FROM sales WHERE id = ?').run(sale.id);
    });
    res.status(204).end();
  });

  app.use('/api', () => {
    throw new HttpError(404, 'Ийм хаяг алга.');
  });
  app.use(express.static(BUILD_DIR));

  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    let message = error.message;
    if (status >= 500) message = 'Сервер дээр алдаа гарлаа.';
    else if (status === 413) message = 'Зураг хэт том байна.';
    else if (!(error instanceof HttpError)) message = 'Хүсэлт буруу байна.';
    res.status(status).json({ error: message });
  });

  return app;
}

// ---------- Асаах ----------

if (require.main === module) {
  const url = `http://localhost:${PORT}`;
  const openBrowser = () => {
    if (process.argv.includes('--open') && process.platform === 'win32') exec(`start "" ${url}`);
  };

  const app = createApp(openDatabase(DB_FILE));
  // localhost: зөвхөн энэ компьютероос хандана.
  const server = app.listen(PORT, 'localhost');
  server.on('listening', () => {
    console.log(`Номын дэлгүүр ажиллаж байна: ${url}`);
    console.log(`Өгөгдөл хадгалах файл: ${DB_FILE}`);
    console.log('Зогсоохын тулд энэ цонхыг хаана уу.');
    openBrowser();
  });
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`${PORT} порт завгүй байна. Номын дэлгүүр аль хэдийн асаалттай байж магадгүй: ${url}`);
    } else {
      console.error(error);
    }
    process.exitCode = 1;
  });
}

module.exports = { createApp, openDatabase };
