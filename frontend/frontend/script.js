const API_BASE = 'http://localhost:5000';

// Enhanced notification system with auto-dismiss
function showNotification(message, type = 'info', duration = 4000) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;

    const iconMap = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };

    notification.innerHTML = `
        <i class="fas fa-${iconMap[type] || 'info-circle'}"></i>
        <span>${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()" aria-label="Close notification">
            <i class="fas fa-times"></i>
        </button>
    `;

    document.body.appendChild(notification);

    // Trigger animation
    setTimeout(() => notification.classList.add('show'), 100);

    // Auto-dismiss
    if (duration > 0) {
        setTimeout(() => {
            if (notification.parentElement) {
                notification.classList.remove('show');
                setTimeout(() => {
                    if (notification.parentElement) {
                        notification.parentElement.removeChild(notification);
                    }
                }, 300);
            }
        }, duration);
    }

    return notification;
}

// Navigation function
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Remove active class from all nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show the selected section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Add active class to the corresponding nav button
    const targetNavBtn = document.getElementById('nav-' + sectionId);
    if (targetNavBtn) {
        targetNavBtn.classList.add('active');
    }

    // Load data for the section if needed
    if (sectionId === 'ideas') {
        loadIdeas();
    } else if (sectionId === 'summary') {
        loadSummary();
    }
}

document.getElementById('ideaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('.submit-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    submitBtn.disabled = true;

    const text = document.getElementById('ideaText').value;
    const tags = document.getElementById('tags').value.split(',').map(t => t.trim());

    try {
        const response = await fetch(`${API_BASE}/ideas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, tags })
        });
        if (response.ok) {
            showNotification('Idea submitted successfully!', 'success');
            document.getElementById('ideaForm').reset();
            showSection('ideas');
        } else {
            showNotification('Error submitting idea', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('Error submitting idea', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

async function loadIdeas() {
    const ideasList = document.getElementById('ideasList');
    ideasList.innerHTML = createSkeletonLoader(3);

    try {
        const response = await fetch(`${API_BASE}/ideas`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const ideas = await response.json();
        ideasList.innerHTML = ideas.map(idea => createIdeaCard(idea)).join('');

        // Add stagger animation
        const cards = ideasList.querySelectorAll('.card-item');
        cards.forEach((card, index) => {
            card.style.animationDelay = `${index * 0.1}s`;
        });

    } catch (error) {
        console.error('Error loading ideas:', error);
        ideasList.innerHTML = createErrorState('Failed to load ideas. Please try again.');
        showNotification('Failed to load ideas', 'error');
    }
}

function createIdeaCard(idea) {
    return `
        <div class="card-item" data-id="${idea.id}">
            <div class="idea-content">
                <h3>${escapeHtml(idea.text)}</h3>
                <p class="tags">
                    <i class="fas fa-tags"></i>
                    ${idea.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
                </p>
                <div class="votes">
                    <span class="vote-info">
                        <span class="vote-count">${idea.votes}</span>
                        <i class="fas fa-thumbs-up"></i>
                        <span class="vote-text">votes</span>
                    </span>
                    <div class="vote-actions">
                        <button class="vote-btn" onclick="vote(${idea.id})" aria-label="Vote for this idea">
                            <i class="fas fa-arrow-up"></i>
                            <span>Vote</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function createSkeletonLoader(count) {
    return Array(count).fill().map(() => `
        <div class="card-item skeleton">
            <div class="idea-content">
                <div class="skeleton-line skeleton-title"></div>
                <div class="skeleton-line skeleton-tags"></div>
                <div class="skeleton-line skeleton-votes"></div>
            </div>
        </div>
    `).join('');
}

function createErrorState(message) {
    return `
        <div class="error-state">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Oops!</h3>
            <p>${message}</p>
            <button class="retry-btn" onclick="loadIdeas()">
                <i class="fas fa-redo"></i>
                Try Again
            </button>
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function vote(id) {
    const card = document.querySelector(`.card-item[data-id="${id}"]`);
    const voteBtn = card.querySelector('.vote-btn');
    const voteCount = card.querySelector('.vote-count');

    // Prevent double-clicking
    if (voteBtn.disabled) return;

    const originalText = voteBtn.innerHTML;
    const originalCount = parseInt(voteCount.textContent);

    // Optimistic update
    voteCount.textContent = originalCount + 1;
    voteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Voting...</span>';
    voteBtn.disabled = true;
    voteBtn.style.background = 'var(--warning-gradient)';

    try {
        const response = await fetch(`${API_BASE}/vote/${id}`, { method: 'POST' });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        // Success - keep the optimistic update
        voteBtn.innerHTML = '<i class="fas fa-check"></i> <span>Voted!</span>';
        voteBtn.style.background = 'var(--success-gradient)';
        showNotification('Vote recorded successfully!', 'success', 2000);

        // Reset button after success
        setTimeout(() => {
            voteBtn.innerHTML = originalText;
            voteBtn.disabled = false;
            voteBtn.style.background = '';
        }, 2000);

    } catch (error) {
        console.error('Error voting:', error);

        // Revert optimistic update
        voteCount.textContent = originalCount;
        voteBtn.innerHTML = originalText;
        voteBtn.disabled = false;
        voteBtn.style.background = '';

        showNotification('Failed to vote. Please try again.', 'error');
    }
}

async function loadSummary() {
    const summaryList = document.getElementById('summaryList');
    summaryList.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Generating summary...</div>';

    try {
        const response = await fetch(`${API_BASE}/summary`);
        const summaries = await response.json();
        summaryList.innerHTML = summaries.map(item => `
            <div class="summary-item card-item">
                <h3><i class="fas fa-lightbulb"></i> ${item.theme}</h3>
                <p>${item.summary}</p>
                <div class="meta">
                    <span><i class="fas fa-hashtag"></i> ${item.count} ideas</span>
                    <span><i class="fas fa-key"></i> ${item.keywords.join(', ')}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading summary:', error);
        summaryList.innerHTML = '<div class="error">Error loading summary. Please try again.</div>';
    }
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${message}`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

// Theme management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    showNotification(`Switched to ${newTheme} mode`, 'info', 1500);
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    // Theme toggle with Ctrl/Cmd + Shift + T
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        toggleTheme();
    }

    // Navigation with number keys
    if (e.key >= '1' && e.key <= '3') {
        const sections = ['submit', 'ideas', 'summary'];
        const index = parseInt(e.key) - 1;
        if (sections[index]) {
            showSection(sections[index]);
        }
    }

    // Refresh current section with R key
    if (e.key === 'r' || e.key === 'R') {
        const activeSection = document.querySelector('.section.active');
        if (activeSection) {
            const sectionId = activeSection.id;
            if (sectionId === 'ideas') loadIdeas();
            if (sectionId === 'summary') loadSummary();
            showNotification('Refreshed!', 'info', 1000);
        }
    }
});

// Performance optimization - lazy load images and defer non-critical tasks
document.addEventListener('DOMContentLoaded', () => {
    // Ensure all required elements exist before initializing
    const requiredElements = ['ideaForm', 'ideaText', 'tags', 'ideasList', 'summaryList'];
    const missingElements = requiredElements.filter(id => !document.getElementById(id));

    if (missingElements.length > 0) {
        console.error('Missing required elements:', missingElements);
        showNotification('Application initialization failed. Please refresh the page.', 'error');
        return;
    }

    try {
        initTheme();

        // Add theme toggle button to header
        const header = document.querySelector('header');
        if (header) {
            const themeBtn = document.createElement('button');
            themeBtn.className = 'theme-toggle';
            themeBtn.innerHTML = '<i class="fas fa-moon"></i>';
            themeBtn.setAttribute('aria-label', 'Toggle theme');
            themeBtn.onclick = toggleTheme;
            header.appendChild(themeBtn);

            // Update theme button icon based on current theme
            const updateThemeIcon = () => {
                const currentTheme = document.documentElement.getAttribute('data-theme');
                themeBtn.innerHTML = currentTheme === 'dark'
                    ? '<i class="fas fa-sun"></i>'
                    : '<i class="fas fa-moon"></i>';
            };

            updateThemeIcon();

            // Listen for theme changes
            const observer = new MutationObserver(updateThemeIcon);
            observer.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['data-theme']
            });
        }

        // Add loading states to navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Remove active class from all buttons
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                this.classList.add('active');
            });
        });

        // Add keyboard shortcuts hint
        const shortcuts = document.createElement('div');
        shortcuts.className = 'keyboard-shortcuts';
        shortcuts.innerHTML = `
            <div class="shortcuts-content">
                <h4><i class="fas fa-keyboard"></i> Keyboard Shortcuts</h4>
                <div class="shortcut">
                    <kbd>1-3</kbd> <span>Navigate sections</span>
                </div>
                <div class="shortcut">
                    <kbd>R</kbd> <span>Refresh current section</span>
                </div>
                <div class="shortcut">
                    <kbd>Ctrl+Shift+T</kbd> <span>Toggle theme</span>
                </div>
            </div>
        `;
        document.body.appendChild(shortcuts);

        // Show shortcuts on first visit
        if (!localStorage.getItem('shortcuts-shown')) {
            setTimeout(() => {
                shortcuts.classList.add('show');
                setTimeout(() => shortcuts.classList.remove('show'), 5000);
            }, 2000);
            localStorage.setItem('shortcuts-shown', 'true');
        }

        // Initialize the application
        showSection('submit');

        console.log('Idea Collector application initialized successfully');

    } catch (error) {
        console.error('Error initializing application:', error);
        showNotification('Application initialization failed. Please refresh the page.', 'error');
    }
});