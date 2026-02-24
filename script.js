document.addEventListener('DOMContentLoaded', function () {
    const loginForm = document.getElementById('loginForm');
    const registrationForm = document.getElementById('registrationForm');
    const eventsGrid = document.getElementById('eventsGrid');
    const eventSelect = document.getElementById('event');

    // Robust API URL detection
    const API_URL = window.location.origin.includes('localhost:3000') || window.location.protocol === 'http:'
        ? '/api'
        : 'http://localhost:3000/api';

    console.log('Using API URL:', API_URL);

    // Navigation and Session Protection
    const user = JSON.parse(sessionStorage.getItem('user'));
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    if (user) {
        if (currentPage === 'index.html') {
            window.location.href = 'events.html';
        }
    } else {
        if (currentPage !== 'index.html' && currentPage !== '') {
            // Allow viewing success page without login, but not events/register
            if (currentPage === 'events.html' || currentPage === 'register.html') {
                alert('Please login first');
                window.location.href = 'index.html';
            }
        }
    }

    // Login Handler
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const submitBtn = loginForm.querySelector('button');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';

            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;

            try {
                const response = await fetch(`${API_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email })
                });

                const data = await response.json();

                if (response.ok) {
                    sessionStorage.setItem('user', JSON.stringify(data.user));
                    window.location.href = 'events.html';
                } else {
                    alert(data.error || 'Login failed');
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Connection error: Make sure the backend server is running on port 3000');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Login';
            }
        });
    }

    // Load Events (for events.html)
    if (eventsGrid) {
        fetchEvents();

        // Add Logout Button to UI dynamically if not present
        if (!document.getElementById('logoutBtn')) {
            const logoutContainer = document.createElement('div');
            logoutContainer.style.textAlign = 'right';
            logoutContainer.style.marginBottom = '20px';
            logoutContainer.innerHTML = `<button id="logoutBtn" style="padding: 8px 16px; background: rgba(255,255,255,0.2); color: white; border: 1px solid white; border-radius: 4px; cursor: pointer;">Logout (${user ? user.name : ''})</button>`;
            eventsGrid.parentElement.insertBefore(logoutContainer, eventsGrid);

            document.getElementById('logoutBtn').addEventListener('click', () => {
                sessionStorage.removeItem('user');
                window.location.href = 'index.html';
            });
        }
    }

    // Load Events (for registration dropdown)
    if (eventSelect) {
        populateEventSelect();
    }

    // Registration Handler
    if (registrationForm) {
        // Pre-fill name if logged in
        if (user && document.getElementById('name')) {
            document.getElementById('name').value = user.name;
        }

        registrationForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const submitBtn = registrationForm.querySelector('button');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Processing...';

            const name = document.getElementById('name').value;
            const registerNumber = document.getElementById('registerNumber').value;
            const event = document.getElementById('event').value;

            try {
                const response = await fetch(`${API_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, registerNumber, event })
                });

                const data = await response.json();

                if (response.ok) {
                    const params = new URLSearchParams({
                        name: data.registration.name,
                        event: data.registration.event,
                        id: data.registration.id
                    });
                    window.location.href = `success.html?${params.toString()}`;
                } else {
                    alert(data.error || 'Registration failed');
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Connection error: Make sure the backend server is running');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit';
            }
        });
    }

    async function fetchEvents() {
        try {
            const response = await fetch(`${API_URL}/events`);
            if (!response.ok) throw new Error('Failed to fetch');

            const events = await response.json();
            eventsGrid.innerHTML = '';

            if (events.length === 0) {
                eventsGrid.innerHTML = '<p style="color: white; text-align: center;">No events found.</p>';
                return;
            }

            events.forEach(event => {
                const card = document.createElement('div');
                card.className = 'event-card';

                const remaining = event.capacity - (event.registeredCount || 0);
                const isFull = remaining <= 0;

                card.innerHTML = `
                    <h2 class="event-name">${event.name}</h2>
                    <p class="event-date">📅 ${event.date}</p>
                    <p class="event-seats">🪑 Seats Available: <strong>${remaining} / ${event.capacity}</strong></p>
                    <button class="register-button"
                        onclick="window.location.href='register.html?event=${encodeURIComponent(event.name)}'"
                        ${isFull ? 'disabled style="background: #ccc; cursor: not-allowed; transform: none;"' : ''}>
                        ${isFull ? 'Full' : 'Register'}
                    </button>
                    ${isFull ? '<p style="color: #e74c3c; font-size: 0.8rem; margin-top: 10px; text-align: center;">Event is fully booked</p>' : ''}
                `;
                eventsGrid.appendChild(card);
            });
        } catch (error) {
            console.error('Error fetching events:', error);
            eventsGrid.innerHTML = '<p style="color: white; text-align: center; background: rgba(255,0,0,0.1); padding: 20px; border-radius: 8px;">Failed to load events. Make sure the backend server is running.</p>';
        }
    }

    async function populateEventSelect() {
        try {
            const response = await fetch(`${API_URL}/events`);
            const events = await response.json();

            eventSelect.innerHTML = '<option value="">Select an event</option>';

            events.forEach(event => {
                const remaining = event.capacity - (event.registeredCount || 0);
                const isFull = remaining <= 0;

                const option = document.createElement('option');
                option.value = event.name;
                option.textContent = `${event.name} (${isFull ? 'Sold Out' : (remaining + ' seats left')})`;
                if (isFull) option.disabled = true;
                eventSelect.appendChild(option);
            });

            const urlParams = new URLSearchParams(window.location.search);
            const selectedEvent = urlParams.get('event');
            if (selectedEvent) {
                eventSelect.value = selectedEvent;
            }
        } catch (error) {
            console.error('Error fetching events for dropdown:', error);
        }
    }
});

