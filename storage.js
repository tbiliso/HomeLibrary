// const API_URL = 'http://localhost:3000/api/books';
const API_URL = '/api/books'

export const bookStorage = {
  async getAll() {
    const res = await fetch(API_URL);
    if (!res.ok) {
      throw new Error('წიგნების ჩატვირთვა ვერ მოხერხდა');
    }
    return await res.json();
  },

  async create(book) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(book)
    });
    if (!res.ok) {
      throw new Error('წიგნის დამატება ვერ მოხერხდა');
    }
    return await res.json();
  },

  async update(id, updates) {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!res.ok) {
      throw new Error('წიგნის განახლება ვერ მოხერხდა');
    }
    return await res.json();
  },

  async remove(id) {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      throw new Error('წიგნის წაშლა ვერ მოხერხდა');
    }
  }
};