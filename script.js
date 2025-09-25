// E-Library Management System - script.js
// Demo mode with LocalStorage and minimal mock users

const DUMMY_USERS = [
    { username: "student1", role: "student" },
    { username: "librarian1", role: "librarian" },
    { username: "admin1", role: "admin" }
];

// Utility: show toast
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    toast.classList = `toast ${type}`;
    toast.innerText = message;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 2500);
}

// Section changer
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');
navLinks.forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        sections.forEach(section => section.classList.remove('active'));
        navLinks.forEach(l => l.classList.remove('active'));
        document.getElementById(link.dataset.section).classList.add('active');
        link.classList.add('active');
    });
});

document.querySelector('.nav-link[data-section="dashboard"]').classList.add('active');
document.getElementById('dashboard').classList.add('active');

// Role (demo mode): username changes with role
const roleSelector = document.getElementById('roleSelector');
const usernameSpan = document.getElementById('username');
roleSelector.addEventListener('change', () => {
    const user = DUMMY_USERS.find(u => u.role === roleSelector.value);
    usernameSpan.innerText = user ? user.username : 'Guest';
    updateMyBooks();
});

// Book data model in LocalStorage
function getBooks() {
    return JSON.parse(localStorage.getItem('books') || '[]');
}
function setBooks(books) {
    localStorage.setItem('books', JSON.stringify(books));
}

function getBorrowings() {
    return JSON.parse(localStorage.getItem('borrowings') || '[]');
}
function setBorrowings(borrows) {
    localStorage.setItem('borrowings', JSON.stringify(borrows));
}

function getNextBookId() {
    let id = Number(localStorage.getItem('nextBookId') || '1');
    localStorage.setItem('nextBookId', id + 1);
    return id;
}

// Populate dashboard stats
function updateDashboard() {
    const books = getBooks();
    const borrows = getBorrowings();
    document.getElementById('totalBooks').innerText = books.length;
    document.getElementById('borrowedBooks').innerText = borrows.length;
    document.getElementById('totalUsers').innerText = '3';
    // Mark overdue (books borrowed more than 14 days)
    const now = Date.now();
    const overdue = borrows.filter(b => now - new Date(b.borrowedAt).getTime() > 14*24*3600*1000 );
    document.getElementById('overdueBooks').innerText = overdue.length;
}

function pushActivity(msg) {
    const activityList = document.getElementById('activityList');
    const div = document.createElement('div');
    div.className = 'activity-item';
    div.innerHTML = `<i class='fas fa-bolt'></i><span>${msg}</span><small>now</small>`;
    activityList.prepend(div);
}

// Render Books Grid
function renderBooksGrid() {
    const books = getBooks();
    const borrows = getBorrowings();
    const search = document.getElementById('searchInput').value.trim().toLowerCase();
    const cat = document.getElementById('categoryFilter').value;
    const avail = document.getElementById('availabilityFilter').value;
    let filtered = books.filter(book => 
        (book.title.toLowerCase().includes(search) ||
         book.author.toLowerCase().includes(search) ||
         (book.category && book.category.toLowerCase().includes(search))) &&
        (!cat || book.category === cat)
    );
    if (avail === 'available') {
        filtered = filtered.filter(book => !borrows.find(b => b.bookId === book.id));
    }
    if (avail === 'borrowed') {
        filtered = filtered.filter(book => borrows.find(b => b.bookId === book.id));
    }
    const grid = document.getElementById('booksGrid');
    grid.innerHTML = '';
    filtered.forEach(book => {
        const borrowed = borrows.find(b => b.bookId === book.id);
        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
        <div class='book-cover'>${book.cover ? `<img src='${book.cover}' style='width:100%;height:100%;object-fit:cover;border-radius:10px;'>` : `<i class='fas fa-book'></i>`}</div>
        <div class='book-info'>
            <h3>${book.title}</h3>
            <p><b>Author:</b> ${book.author}</p>
            <p><b>Category:</b> ${book.category||''}</p>
            <span class='book-status ${borrowed ? 'status-borrowed' : 'status-available'}'>${borrowed ? 'Borrowed' : 'Available'}</span>
            <div class='book-actions'>
                <button class='btn btn-info' onclick='showBookModal(${book.id})'><i class="fas fa-info-circle"></i> Details</button>
                ${ !borrowed ? `<button class='btn btn-success' onclick='borrowBook(${book.id})'><i class="fas fa-book-reader"></i> Borrow</button>` : ''}
            </div>
        </div>`;
        grid.appendChild(card);
    });
}

// Book Modal
window.showBookModal = function(bookId) {
    const books = getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    const modal = document.getElementById('bookModal');
    modal.style.display = 'block';
    let infoHTML = `<h2>${book.title}</h2>`;
    if (book.cover) infoHTML += `<img src='${book.cover}' style='width:60%;margin:1rem auto;display:block;border-radius:15px;box-shadow:0 4px 15px #eee;'>`;
    infoHTML += `<p><b>Author:</b> ${book.author}</p>
        <p><b>Category:</b> ${book.category||''}</p>
        <p><b>ISBN:</b> ${book.isbn||'-'}</p>
        <p><b>Description:</b> ${book.description||'-'}</p>`;
    if (book.file) infoHTML += `<p><a href='${book.file}' target='_blank' class='btn btn-primary'><i class="fas fa-file-pdf"></i> Read PDF</a></p>`;
    const borrows = getBorrowings();
    const borrowed = borrows.find(b => b.bookId === book.id);
    if (!borrowed) {
        infoHTML += `<button class='btn btn-success' onclick='borrowBook(${book.id}); document.getElementById('bookModal').style.display='none';'><i class="fas fa-book-reader"></i> Borrow</button>`;
    } else {
        infoHTML += `<span class='book-status status-borrowed'>Borrowed</span>`;
    }
    document.getElementById('modalContent').innerHTML = infoHTML;
};
document.querySelector('.modal .close').onclick = ()=>{
    document.getElementById('bookModal').style.display = 'none';
};
window.onclick = function(event) {
    if(event.target === document.getElementById('bookModal')){
        document.getElementById('bookModal').style.display = 'none';
    }
}

// Upload Book
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const title = document.getElementById('bookTitle').value.trim();
        const author = document.getElementById('bookAuthor').value.trim();
        const category = document.getElementById('bookCategory').value;
        const isbn = document.getElementById('bookISBN').value.trim();
        const desc = document.getElementById('bookDescription').value.trim();
        const fileInput = document.getElementById('bookFile');
        const coverInput = document.getElementById('bookCover');
        if (!title || !author || !category) {
            showToast('Please fill all mandatory fields!', 'error');
            return;
        }
        const book = {
            id: getNextBookId(),
            title: title,
            author: author,
            category: category,
            isbn: isbn,
            description: desc,
            file: '', // Data URL for demo
            cover: ''
        };
        // Simulate upload (in-memory Data URL demo)
        const handleCover = coverInput.files && coverInput.files[0] ? 
            fileToBase64(coverInput.files[0]).then(res => { book.cover=res; }) : Promise.resolve();
        const handleFile = fileInput.files && fileInput.files[0] ?
            fileToBase64(fileInput.files[0]).then(res => { book.file=res; }) : Promise.resolve();
        Promise.all([handleCover,handleFile]).then(()=>{
            const books = getBooks();
            books.push(book);
            setBooks(books);
            showToast('Book uploaded successfully!','success');
            pushActivity(`Uploaded new book: ${title}`);
            uploadForm.reset();
            renderBooksGrid();
            updateDashboard();
        });
    });
}
function fileToBase64(file) {
    return new Promise((resolve,reject)=>{
        const reader = new FileReader();
        reader.onload = ()=>resolve(reader.result);
        reader.onerror = err=>reject(err);
        reader.readAsDataURL(file);
    });
}

// Borrow Book
window.borrowBook = function(bookId) {
    const user = DUMMY_USERS.find(u => u.role === roleSelector.value);
    if (!user) return showToast('Please login or select role!','error');
    // Disallow if already borrowed
    let borrows = getBorrowings();
    if (borrows.find(b => b.bookId === bookId && b.username === user.username)) {
        return showToast('You already borrowed this book!','warning');
    }
    borrows.push({
        bookId: bookId,
        username: user.username,
        borrowedAt: new Date().toISOString(),
        due: new Date(Date.now() + 14*24*3600*1000).toISOString()
    });
    setBorrowings(borrows);
    showToast('Book borrowed!','success');
    pushActivity(`${user.username} borrowed a book`);
    renderBooksGrid();
    updateMyBooks();
    updateDashboard();
}
// Return Book
window.returnBook = function(bookId) {
    const user = DUMMY_USERS.find(u => u.role === roleSelector.value);
    if (!user) return showToast('Please login or select role!','error');
    let borrows = getBorrowings();
    borrows = borrows.filter(b => !(b.bookId === bookId && b.username === user.username));
    setBorrowings(borrows);
    showToast('Returned successfully!','success');
    pushActivity(`${user.username} returned a book`);
    renderBooksGrid();
    updateMyBooks();
    updateDashboard();
}
// My Borrowed Books
function updateMyBooks(){
    const user = DUMMY_USERS.find(u => u.role === roleSelector.value);
    const borrows = getBorrowings().filter(b => b.username === (user ? user.username : 'student1'));
    const books = getBooks();
    const grid = document.getElementById('borrowedBooksGrid');
    grid.innerHTML = borrows.length===0 ? `<p>You have no borrowed books.</p>` : '';
    borrows.forEach(br => {
        const book = books.find(b => b.id === br.bookId);
        const overdue = (new Date() > new Date(br.due));
        if (book) {
            const card = document.createElement('div');
            card.className = 'borrowed-book-card';
            card.innerHTML = `
            <div class='book-cover' style='width:120px;height:160px;'>${book.cover ? `<img src='${book.cover}' style='width:100%;height:100%;object-fit:cover;border-radius:10px;'>` : `<i class='fas fa-book'></i>`}</div>
            <div class='borrowed-book-info'>
                <h3>${book.title}</h3>
                <p><b>Author:</b> ${book.author}</p>
                <p><span class='return-date'>Return by: ${br.due.slice(0,10)}</span> ${overdue?'<span class="overdue">(Overdue)</span>':''}</p>
                <button class='btn btn-danger' onclick='returnBook(${book.id})'><i class="fas fa-undo"></i> Return</button>
            </div>`;
            grid.appendChild(card);
        }
    });
}

// Filters and search events
if(document.getElementById('searchInput')){
    document.getElementById('searchInput').addEventListener('input', renderBooksGrid);
    document.getElementById('searchBtn').addEventListener('click', renderBooksGrid);
    document.getElementById('categoryFilter').addEventListener('change', renderBooksGrid);
    document.getElementById('availabilityFilter').addEventListener('change', renderBooksGrid);
}

// On first load: seed with demo data
function initialSeed(){
    if(!localStorage.getItem('seeded')){
        setBooks([
            {id:1,title:"The Great Gatsby",author:"F. Scott Fitzgerald",category:"Fiction",isbn:"9780743273565",description:"Classic American novel.",cover:'',file:''},
            {id:2,title:"A Brief History of Time",author:"Stephen Hawking",category:"Science",isbn:"9780553380163",description:"Bestseller about cosmology.",cover:'',file:''},
            {id:3,title:"Steve Jobs",author:"Walter Isaacson",category:"Biography",isbn:"9781451648546",description:"Life of Apple founder.",cover:'',file:''}
        ]);
        setBorrowings([]);
        localStorage.setItem('nextBookId','4');
        localStorage.setItem('seeded','1');
    }
}

document.addEventListener('DOMContentLoaded',()=>{
    initialSeed();
    updateDashboard();
    renderBooksGrid();
    updateMyBooks();
});
