import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// სტატიკური ფაილების მიწოდება (შეცვალე 'public', თუ სხვა საქაღალდეში გაქვს)
app.use(express.static(path.join(__dirname, 'public')));

// MySQL კავშირის პული (.env ცვლადებიდან)
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10
});

// ბაზის ჩანაწერის გადაყვანა ფრონტის ობიექტის ფორმატში
function mapRowToBook(row) {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at
  };
}

// 1. ყველა წიგნის წამოღება
app.get('/api/books', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM books ORDER BY created_at ASC');
    res.json(rows.map(mapRowToBook));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ბაზის წაკითხვის შეცდომა' });
  }
});

// 2. ახალი წიგნის დამატება
app.post('/api/books', async (req, res) => {
  try {
    const { id, title, author, isRead, createdAt } = req.body;

    if (!id || !title || !author) {
      return res.status(400).json({ error: 'id, title და author სავალდებულოა' });
    }

    await db.query(
      'INSERT INTO books (id, title, author, is_read, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, title.trim(), author.trim(), isRead ? 1 : 0, new Date(createdAt || Date.now())]
    );

    const [rows] = await db.query('SELECT * FROM books WHERE id = ?', [id]);
    res.status(201).json(mapRowToBook(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ჩანაწერის დამატების შეცდომა' });
  }
});

// 3. სტატუსის შეცვლა (წაკითხულია / არ არის წაკითხული)
app.patch('/api/books/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { isRead } = req.body;

    await db.query(
      'UPDATE books SET is_read = ? WHERE id = ?',
      [isRead ? 1 : 0, id]
    );

    const [rows] = await db.query('SELECT * FROM books WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'წიგნი ვერ მოიძებნა' });
    }

    res.json(mapRowToBook(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'განახლების შეცდომა' });
  }
});

// 4. წიგნის წაშლა
app.delete('/api/books/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM books WHERE id = ?', [id]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'წაშლის შეცდომა' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});