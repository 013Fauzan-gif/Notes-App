// State management
let notes = [];
let currentEditId = null;
let searchQuery = '';

// DOM Elements
const addNoteBtn = document.getElementById('addNoteBtn');
const noteModal = document.getElementById('noteModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const noteTitleInput = document.getElementById('noteTitleInput');
const noteContentInput = document.getElementById('noteContentInput');
const notesList = document.getElementById('notesList');
const emptyState = document.getElementById('emptyState');
const totalNotesEl = document.getElementById('totalNotes');
const searchInput = document.getElementById('searchInput');
const modalTitle = document.getElementById('modalTitle');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadNotes();
    renderNotes();
    updateStats();
});

// Event Listeners
addNoteBtn.addEventListener('click', openAddModal);
closeModal.addEventListener('click', closeNoteModal);
cancelBtn.addEventListener('click', closeNoteModal);
saveNoteBtn.addEventListener('click', saveNote);

// Search functionality
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderNotes();
});

// Close modal when clicking outside
noteModal.addEventListener('click', (e) => {
    if (e.target === noteModal) {
        closeNoteModal();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Escape key to close modal
    if (e.key === 'Escape' && noteModal.classList.contains('show')) {
        closeNoteModal();
    }
    
    // Ctrl/Cmd + S to save note when modal is open
    if ((e.ctrlKey || e.metaKey) && e.key === 's' && noteModal.classList.contains('show')) {
        e.preventDefault();
        saveNote();
    }
});

// Open modal for adding new note
function openAddModal() {
    currentEditId = null;
    modalTitle.textContent = 'Tambah Catatan Baru';
    noteTitleInput.value = '';
    noteContentInput.value = '';
    noteModal.classList.add('show');
    noteTitleInput.focus();
}

// Open modal for editing existing note
function openEditModal(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;

    currentEditId = id;
    modalTitle.textContent = 'Edit Catatan';
    noteTitleInput.value = note.title;
    noteContentInput.value = note.content;
    noteModal.classList.add('show');
    noteTitleInput.focus();
}

// Close modal
function closeNoteModal() {
    noteModal.classList.remove('show');
    currentEditId = null;
    noteTitleInput.value = '';
    noteContentInput.value = '';
}

// Save note (add or update)
function saveNote() {
    const title = noteTitleInput.value.trim();
    const content = noteContentInput.value.trim();

    if (title === '' && content === '') {
        alert('Mohon isi judul atau isi catatan!');
        noteTitleInput.focus();
        return;
    }

    if (currentEditId) {
        // Update existing note
        const note = notes.find(n => n.id === currentEditId);
        if (note) {
            note.title = title || 'Tanpa Judul';
            note.content = content;
            note.updatedAt = new Date().toISOString();
        }
    } else {
        // Add new note
        const newNote = {
            id: Date.now(),
            title: title || 'Tanpa Judul',
            content: content,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        notes.unshift(newNote);
    }

    saveToLocalStorage();
    renderNotes();
    updateStats();
    closeNoteModal();
    
    // Show success feedback with confetti
    createConfetti();
    showNotification(currentEditId ? 'Catatan berhasil diupdate!' : 'Catatan berhasil ditambahkan!');
}

// Delete note
function deleteNote(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;

    const confirmDelete = confirm(`Hapus catatan "${note.title}"?\nTindakan ini tidak dapat dibatalkan!`);
    if (!confirmDelete) return;

    const noteCard = document.querySelector(`[data-id="${id}"]`);
    if (noteCard) {
        noteCard.classList.add('deleting');
        setTimeout(() => {
            notes = notes.filter(n => n.id !== id);
            saveToLocalStorage();
            renderNotes();
            updateStats();
            showNotification('Catatan berhasil dihapus!');
        }, 300);
    }
}

// Render notes
function renderNotes() {
    const filteredNotes = getFilteredNotes();
    
    if (notes.length === 0) {
        notesList.style.display = 'none';
        emptyState.classList.add('show');
        emptyState.innerHTML = `
            <div class="empty-icon">📝</div>
            <p>Belum ada catatan. Klik tombol di atas untuk membuat catatan pertama!</p>
        `;
        return;
    }

    if (filteredNotes.length === 0) {
        notesList.style.display = 'none';
        emptyState.classList.add('show');
        emptyState.innerHTML = `
            <div class="no-results">
                <div class="no-results-icon">🔍</div>
                <p>Tidak ada catatan yang cocok dengan pencarian "${escapeHtml(searchQuery)}"</p>
            </div>
        `;
        return;
    }

    notesList.style.display = 'grid';
    emptyState.classList.remove('show');
    
    notesList.innerHTML = filteredNotes.map((note, index) => {
        const highlightedTitle = highlightText(note.title, searchQuery);
        const highlightedContent = highlightText(note.content, searchQuery);
        
        // Assign random color theme to each card
        const theme = getCardTheme(note.id);
        
        return `
            <div class="note-card" data-id="${note.id}" data-theme="${theme}" style="animation-delay: ${index * 0.1}s">
                <div class="note-header">
                    <div style="flex: 1;">
                        <h3 class="note-title">${highlightedTitle}</h3>
                    </div>
                    <div class="note-actions">
                        <button class="note-btn edit-btn" onclick="openEditModal(${note.id})" title="Edit">
                            ✏️
                        </button>
                        <button class="note-btn delete-btn" onclick="deleteNote(${note.id})" title="Hapus">
                            🗑️
                        </button>
                    </div>
                </div>
                <div class="note-content">${highlightedContent || '<em style="color: #aaa;">Tidak ada isi catatan</em>'}</div>
                <div class="note-date">
                    📅 ${formatDate(note.updatedAt)}
                </div>
            </div>
        `;
    }).join('');
    
    // Add staggered animation
    addCardAnimations();
}

// Get color theme for card based on note ID (consistent)
function getCardTheme(noteId) {
    const themes = ['purple', 'pink', 'orange', 'green', 'blue', 'sunset', 'ocean', 'candy'];
    // Use note ID to consistently assign the same theme to the same note
    const index = noteId % themes.length;
    return themes[index];
}

// Add staggered animation to cards
function addCardAnimations() {
    const cards = document.querySelectorAll('.note-card');
    cards.forEach((card, index) => {
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0) scale(1)';
        }, index * 50);
    });
}

// Get filtered notes based on search
function getFilteredNotes() {
    if (!searchQuery) {
        return notes;
    }

    return notes.filter(note => {
        const titleMatch = note.title.toLowerCase().includes(searchQuery);
        const contentMatch = note.content.toLowerCase().includes(searchQuery);
        return titleMatch || contentMatch;
    });
}

// Highlight matching text
function highlightText(text, query) {
    if (!query) return escapeHtml(text);
    
    const escapedText = escapeHtml(text);
    const escapedQuery = escapeHtml(query);
    
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    return escapedText.replace(regex, '<span class="highlight">$1</span>');
}

// Update statistics
function updateStats() {
    totalNotesEl.textContent = notes.length;
}

// Save to localStorage
function saveToLocalStorage() {
    localStorage.setItem('notesApp', JSON.stringify(notes));
}

// Load from localStorage
function loadNotes() {
    const savedNotes = localStorage.getItem('notesApp');
    if (savedNotes) {
        notes = JSON.parse(savedNotes);
    }
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours === 0) {
            const minutes = Math.floor(diff / (1000 * 60));
            return minutes === 0 ? 'Baru saja' : `${minutes} menit lalu`;
        }
        return `${hours} jam lalu`;
    } else if (days === 1) {
        return 'Kemarin';
    } else if (days < 7) {
        return `${days} hari lalu`;
    } else if (days < 30) {
        const weeks = Math.floor(days / 7);
        return `${weeks} minggu lalu`;
    } else if (days < 365) {
        const months = Math.floor(days / 30);
        return `${months} bulan lalu`;
    } else {
        return date.toLocaleDateString('id-ID', { 
            day: 'numeric', 
            month: 'short',
            year: 'numeric'
        });
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show notification (simple toast)
function showNotification(message) {
    // Remove existing notification if any
    const existingNotif = document.querySelector('.notification');
    if (existingNotif) {
        existingNotif.remove();
    }

    // Create notification
    const notification = document.createElement('div');
    notification.className = 'notification';
    
    // Add icon based on message
    const icon = message.includes('hapus') ? '🗑️' : 
                 message.includes('update') ? '✏️' : '✨';
    
    notification.innerHTML = `<span style="font-size: 1.3rem; margin-right: 10px;">${icon}</span>${message}`;
    
    // Add styles
    Object.assign(notification.style, {
        position: 'fixed',
        bottom: '30px',
        right: '30px',
        background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 50%, #56ab2f 100%)',
        backgroundSize: '200% 200%',
        color: 'white',
        padding: '18px 30px',
        borderRadius: '15px',
        boxShadow: '0 10px 40px rgba(17, 153, 142, 0.6), 0 5px 15px rgba(56, 239, 125, 0.4)',
        zIndex: '10000',
        animation: 'slideInRight 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), gradient-shift 2s ease infinite',
        fontWeight: '700',
        fontSize: '1rem',
        display: 'flex',
        alignItems: 'center',
        border: '2px solid rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(10px)'
    });

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        setTimeout(() => notification.remove(), 400);
    }, 3000);
}

// Add confetti effect when adding/updating notes
function createConfetti() {
    const colors = ['#11998e', '#38ef7d', '#56ab2f', '#a8e063', '#02aab0', '#00cdac'];
    const confettiCount = 30;
    
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: fixed;
            width: 10px;
            height: 10px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            top: 50%;
            left: 50%;
            border-radius: 50%;
            pointer-events: none;
            z-index: 9999;
            animation: confetti-fall ${1 + Math.random()}s ease-out forwards;
            transform: translate(-50%, -50%);
        `;
        
        const angle = (Math.PI * 2 * i) / confettiCount;
        const velocity = 100 + Math.random() * 100;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        
        confetti.style.setProperty('--tx', `${tx}px`);
        confetti.style.setProperty('--ty', `${ty}px`);
        
        document.body.appendChild(confetti);
        
        setTimeout(() => confetti.remove(), 1000);
    }
}

// Add notification animations and confetti
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100px) scale(0.8);
        }
        to {
            opacity: 1;
            transform: translateX(0) scale(1);
        }
    }
    
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0) scale(1);
        }
        to {
            opacity: 0;
            transform: translateX(100px) scale(0.8);
        }
    }
    
    @keyframes confetti-fall {
        to {
            transform: translate(var(--tx), var(--ty)) rotate(360deg);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

