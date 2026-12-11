import { bookStorage } from './storage.js';

// აპლიკაციის მდგომარეობა (State)
const state = {
  books: [],
  isLoading: false
};

// DOM ელემენტები
const form = document.getElementById('book-form');
const titleInput = document.getElementById('title-input');
const authorInput = document.getElementById('author-input');
const readInput = document.getElementById('read-input');
const bookList = document.getElementById('book-list');

// წიგნის ობიექტის შექმნა
function createBook({ title, author, isRead }) {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    author: author.trim(),
    isRead: Boolean(isRead),
    createdAt: new Date().toISOString()
  };
}

// სტატუსის შეტყობინების ჩვენება ცხრილში
function renderMessage(message) {
  bookList.innerHTML = '';
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  cell.colSpan = 5;
  cell.className = 'empty-msg';
  cell.textContent = message;
  row.appendChild(cell);
  bookList.appendChild(row);
}

// ცხრილის რენდერი
function renderBooks() {
  if (state.isLoading) {
    renderMessage('იტვირთება...');
    return;
  }

  bookList.innerHTML = '';

  if (state.books.length === 0) {
    renderMessage('სია ცარიელია');
    return;
  }

  state.books.forEach((book, index) => {
    const { id, title, author, isRead } = book;

    const tr = document.createElement('tr');
    tr.dataset.id = id;
    if (isRead) tr.classList.add('read-row');

    // 1. დინამიკური ნომერი (წაშლისას ავტომატურად იწევს)
    const numTd = document.createElement('td');
    numTd.textContent = index + 1;

    // 2. დასახელება
    const titleTd = document.createElement('td');
    titleTd.textContent = title;

    // 3. ავტორი
    const authorTd = document.createElement('td');
    authorTd.textContent = author;

    // 4. წაკითხულის სტატუსი
    const statusTd = document.createElement('td');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = isRead;
    checkbox.dataset.action = 'toggle';
    statusTd.appendChild(checkbox);

    // 5. წაშლის ღილაკი
    const actionTd = document.createElement('td');
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = 'წაშლა';
    deleteBtn.dataset.action = 'delete';
    actionTd.appendChild(deleteBtn);

    tr.append(numTd, titleTd, authorTd, statusTd, actionTd);
    bookList.appendChild(tr);
  });
}

// საწყისი მონაცემების წამოღება ბაზიდან
async function loadBooks() {
  state.isLoading = true;
  renderBooks();

  try {
    state.books = await bookStorage.getAll();
  } catch (error) {
    console.error(error);
    renderMessage('სერვერთან დაკავშირება ვერ მოხერხდა (შეამოწმე Backend)');
    return;
  } finally {
    state.isLoading = false;
  }

  renderBooks();
}

// ახალი წიგნის დამატება
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const draftBook = createBook({
    title: titleInput.value,
    author: authorInput.value,
    isRead: readInput.checked
  });

  try {
    const savedBook = await bookStorage.create(draftBook);
    state.books = [...state.books, savedBook];
    renderBooks();

    form.reset();
    titleInput.focus();
  } catch (error) {
    console.error(error);
    alert('წიგნი ვერ შეინახა ბაზაში');
  }
});

// Event Delegation: წაშლა და სტატუსის განახლება id-ით
bookList.addEventListener('click', async (e) => {
  const action = e.target.dataset.action;
  if (!action) return;

  const row = e.target.closest('tr');
  const bookId = row?.dataset.id;
  if (!bookId) return;

  if (action === 'delete') {
    try {
      await bookStorage.remove(bookId);
      state.books = state.books.filter((book) => book.id !== bookId);
      renderBooks();
    } catch (error) {
      console.error(error);
      alert('წიგნი ვერ წაიშალა');
    }
  }

  if (action === 'toggle') {
    const targetBook = state.books.find((book) => book.id === bookId);
    if (!targetBook) return;

    const nextIsRead = !targetBook.isRead;

    try {
      const updatedBook = await bookStorage.update(bookId, { isRead: nextIsRead });
      state.books = state.books.map((book) =>
        book.id === bookId ? updatedBook : book
      );
      renderBooks();
    } catch (error) {
      console.error(error);
      alert('სტატუსი ვერ განახლდა');
      renderBooks(); // checkbox-ის ძველ მდგომარეობაზე დაბრუნება
    }
  }
});

// გვერდის ჩატვირთვისას წიგნების ჩამოტვირთვა
loadBooks();