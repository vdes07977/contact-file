document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const contactForm = document.getElementById('contact-form');
    const contactsList = document.getElementById('contacts-list');
    const searchInput = document.getElementById('search-input');
    const emptyState = document.getElementById('empty-state');
    const toastContainer = document.getElementById('toast-container');
    const themeToggle = document.getElementById('theme-toggle');
    const submitBtn = document.getElementById('submit-btn');
    const submitBtnText = submitBtn.querySelector('.btn-text');

    // State
    let contacts = JSON.parse(localStorage.getItem('contacts')) || [];
    let isEditing = false;
    let currentEditId = null;

    // Icons (SVG strings for reusability)
    const icons = {
        email: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>',
        phone: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>',
        edit: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
        trash: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'
    };

    // --- Core Functions ---

    function saveContacts() {
        localStorage.setItem('contacts', JSON.stringify(contacts));
    }

    function renderContacts(filterText = '') {
        contactsList.innerHTML = '';

        const filteredContacts = contacts.filter(contact =>
            contact.name.toLowerCase().includes(filterText.toLowerCase()) ||
            contact.email.toLowerCase().includes(filterText.toLowerCase())
        );

        if (filteredContacts.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            filteredContacts.forEach(contact => {
                const card = createContactCard(contact);
                contactsList.appendChild(card);
            });
        }
    }

    function createContactCard(contact) {
        const div = document.createElement('div');
        div.className = 'contact-card';
        div.draggable = true;
        div.dataset.id = contact.id;

        // Initials for avatar
        const initials = contact.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

        div.innerHTML = `
            <div class="contact-header">
                <div class="contact-avatar">${initials}</div>
                <div class="contact-actions">
                    <button class="action-btn edit-btn" title="Edit">
                        ${icons.edit}
                    </button>
                    <button class="action-btn delete-btn" title="Delete">
                        ${icons.trash}
                    </button>
                </div>
            </div>
            <div class="contact-info">
                <h3>${escapeHtml(contact.name)}</h3>
                <div class="contact-details">
                    <div class="detail-item">
                        ${icons.email}
                        <span>${escapeHtml(contact.email)}</span>
                    </div>
                    <div class="detail-item">
                        ${icons.phone}
                        <span>${escapeHtml(contact.phone)}</span>
                    </div>
                </div>
            </div>
        `;

        // Function binding for buttons is handled via global window functions or event delegation. 
        // Using delegation below instead of onclick attributes would be cleaner, but attributes are simple for this scope.
        // However, since modules aren't used, I need to make functions global or use delegation. 
        // I will use Event Delegation on the list container to avoid global scope pollution.

        addDragEvents(div);
        return div;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        toastContainer.appendChild(toast);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // --- Actions ---

    window.addContact = (e) => {
        e.preventDefault();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const phone = document.getElementById('phone').value.trim();

        if (isEditing) {
            updateContact(currentEditId, name, email, phone);
        } else {
            const newContact = {
                id: Date.now().toString(),
                name,
                email,
                phone
            };

            contacts.push(newContact);
            saveContacts();
            renderContacts(searchInput.value);
            showToast('Contact added successfully!');
        }

        contactForm.reset();
        resetFormState();
    };

    window.updateContact = (id, name, email, phone) => {
        const index = contacts.findIndex(c => c.id === id);
        if (index !== -1) {
            contacts[index] = { ...contacts[index], name, email, phone };
            saveContacts();
            renderContacts(searchInput.value);
            showToast('Contact updated successfully!');
        }
    };

    // Global scope wrappers for inline onclicks (or use delegation)
    // I will use delegation to keep it clean and avoid window pollution issues if strict.

    contactsList.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-btn');
        const deleteBtn = e.target.closest('.delete-btn');
        const card = e.target.closest('.contact-card');

        if (editBtn) {
            const id = card.dataset.id;
            const contact = contacts.find(c => c.id === id);
            if (contact) {
                document.getElementById('name').value = contact.name;
                document.getElementById('email').value = contact.email;
                document.getElementById('phone').value = contact.phone;

                isEditing = true;
                currentEditId = id;
                submitBtnText.textContent = 'Update Contact';
                submitBtn.classList.add('editing');

                // Scroll to form
                document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
            }
        }

        if (deleteBtn) {
            const id = card.dataset.id;
            if (confirm('Are you sure you want to delete this contact?')) {
                contacts = contacts.filter(c => c.id !== id);
                saveContacts();
                renderContacts(searchInput.value);
                showToast('Contact deleted.', 'error');
            }
        }
    });

    function resetFormState() {
        isEditing = false;
        currentEditId = null;
        submitBtnText.textContent = 'Add Contact';
        submitBtn.classList.remove('editing');
    }

    // --- Drag and Drop ---

    let draggedItem = null;

    function addDragEvents(item) {
        item.addEventListener('dragstart', function () {
            draggedItem = item;
            setTimeout(() => item.classList.add('dragging'), 0);
        });

        item.addEventListener('dragend', function () {
            setTimeout(() => {
                draggedItem = null;
                item.classList.remove('dragging');
                saveNewOrder();
            }, 0);
        });
    }

    contactsList.addEventListener('dragover', (e) => {
        e.preventDefault();
        const afterElement = getDragAfterElement(contactsList, e.clientY);
        const draggable = document.querySelector('.dragging');
        if (afterElement == null) {
            contactsList.appendChild(draggable);
        } else {
            contactsList.insertBefore(draggable, afterElement);
        }
    });

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.contact-card:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    function saveNewOrder() {
        const newOrderIds = [...contactsList.querySelectorAll('.contact-card')].map(card => card.dataset.id);

        // Reorder functionality
        const reorderedContacts = [];
        newOrderIds.forEach(id => {
            const contact = contacts.find(c => c.id === id);
            if (contact) reorderedContacts.push(contact);
        });

        contacts = reorderedContacts;
        saveContacts();
    }

    // --- Event Listeners ---

    contactForm.addEventListener('submit', window.addContact);

    searchInput.addEventListener('input', (e) => {
        renderContacts(e.target.value);
    });

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-mode');
        // Optional persistence for theme
        const isLight = document.body.classList.contains('light-mode');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
    });

    // Initialize Theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
    }

    // Initial Render
    renderContacts();
});
