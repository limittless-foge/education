// API Endpoints Configuration
const API_BASE = 'http://127.0.0.1:8000';
const ENDPOINTS = {
    login: `${API_BASE}/login/`,
    registerManual: `${API_BASE}/register/manual/`,
    registerGoogle: `${API_BASE}/register/google/`
};

// State Variables
let currentMode = 'login'; // 'login' or 'register'

// Elements
const tabsContainer = document.getElementById('tabsContainer');
const loginFormContainer = document.getElementById('loginFormContainer');
const registerFormContainer = document.getElementById('registerFormContainer');
const socialDivider = document.getElementById('socialDivider');
const socialContainer = document.getElementById('socialContainer');
const dashboardContainer = document.getElementById('dashboardContainer');
const appHeader = document.getElementById('appHeader');

const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');

const googleModal = document.getElementById('googleModal');
const googleOnboardingFields = document.getElementById('googleOnboardingFields');

// Toast notifications utility
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.className = `toast show ${type}`;
    toast.innerHTML = `<i class="fa-solid ${
        type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-triangle-exclamation' : 'fa-circle-info'
    }"></i> <span>${message}</span>`;
    
    setTimeout(() => {
        toast.className = 'toast hidden';
    }, 4000);
}

// Check session on load
window.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('auth_token');
    const userString = localStorage.getItem('user_profile');
    
    if (token && userString) {
        try {
            const user = JSON.parse(userString);
            showDashboard(token, user);
        } catch (e) {
            localStorage.clear();
        }
    }
});

// Switch tabs: login vs registration
function switchMode(mode) {
    currentMode = mode;
    if (mode === 'login') {
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        loginFormContainer.classList.remove('hidden');
        registerFormContainer.classList.add('hidden');
    } else {
        tabLogin.classList.remove('active');
        tabRegister.classList.add('active');
        loginFormContainer.classList.add('hidden');
        registerFormContainer.classList.remove('hidden');
    }
}

// Handle manual registration form submission
async function handleRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById('regUsername').value.trim();
    const name = document.getElementById('regName').value.trim();
    const age = parseInt(document.getElementById('regAge').value);
    const school = document.getElementById('regSchool').value.trim();
    const password = document.getElementById('regPassword').value;
    
    const submitBtn = document.getElementById('registerSubmitBtn');
    const originalBtnHTML = submitBtn.innerHTML;
    
    try {
        setLoading(submitBtn, true);
        const response = await fetch(ENDPOINTS.registerManual, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, name, age, school, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_profile', JSON.stringify(data.user));
            showToast('Registration successful! Welcome.', 'success');
            showDashboard(data.token, data.user);
        } else {
            // DRF validation messages can be nested
            let errorMsg = 'Registration failed.';
            if (data.error) {
                errorMsg = data.error;
            } else {
                errorMsg = Object.entries(data)
                    .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
                    .join(' | ');
            }
            showToast(errorMsg, 'error');
        }
    } catch (error) {
        showToast('Unable to connect to the backend server. Please make sure the Django server is running.', 'error');
        console.error('Registration error:', error);
    } finally {
        setLoading(submitBtn, false, originalBtnHTML);
    }
}

// Handle standard login
async function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    const submitBtn = document.getElementById('loginSubmitBtn');
    const originalBtnHTML = submitBtn.innerHTML;
    
    try {
        setLoading(submitBtn, true);
        const response = await fetch(ENDPOINTS.login, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_profile', JSON.stringify(data.user));
            showToast('Successfully signed in!', 'success');
            showDashboard(data.token, data.user);
        } else {
            const errorMsg = data.error || 'Login failed. Please check credentials.';
            showToast(errorMsg, 'error');
        }
    } catch (error) {
        showToast('Unable to connect to the backend server. Please check your network connection.', 'error');
        console.error('Login error:', error);
    } finally {
        setLoading(submitBtn, false, originalBtnHTML);
    }
}

// Google Sign-In Simulation Controls
function openGoogleMock() {
    googleModal.classList.remove('hidden');
    // Pre-populate some inputs to simulate google autofill
    document.getElementById('googleEmail').focus();
}

function closeGoogleMock() {
    googleModal.classList.add('hidden');
}

// Submit simulated Google Auth payload to backend
async function submitGoogleMock() {
    const email = document.getElementById('googleEmail').value.trim();
    if (!email) {
        showToast('Please enter a Google email to simulate login.', 'info');
        return;
    }
    
    const name = document.getElementById('googleName').value.trim();
    const ageVal = document.getElementById('googleAge').value;
    const age = ageVal ? parseInt(ageVal) : null;
    const school = document.getElementById('googleSchool').value.trim();
    
    try {
        const response = await fetch(ENDPOINTS.registerGoogle, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                google_token: 'mock-google-token-xyz-12345',
                email: email,
                name: name,
                age: age,
                school: school
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_profile', JSON.stringify(data.user));
            showToast(`Authorized with Google as ${data.user.email}`, 'success');
            closeGoogleMock();
            showDashboard(data.token, data.user);
        } else {
            showToast(data.error || 'Google auth simulation failed.', 'error');
        }
    } catch (error) {
        showToast('Could not reach backend to complete Google login.', 'error');
        console.error('Google registration error:', error);
    }
}

// Toggle button loading states
function setLoading(button, isLoading, originalHTML = '') {
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
    } else {
        button.disabled = false;
        button.innerHTML = originalHTML;
    }
}

// Display Authenticated Dashboard view
function showDashboard(token, user) {
    // Hide standard onboarding items
    tabsContainer.classList.add('hidden');
    loginFormContainer.classList.add('hidden');
    registerFormContainer.classList.add('hidden');
    if (socialDivider) socialDivider.classList.add('hidden');
    if (socialContainer) socialContainer.classList.add('hidden');
    
    // Show dashboard
    dashboardContainer.classList.remove('hidden');
    
    // Set user profile info
    document.getElementById('profileName').textContent = user.name || 'Not Provided';
    document.getElementById('profileUsername').textContent = user.username;
    document.getElementById('profileAge').textContent = user.age || 'Not Provided';
    document.getElementById('profileSchool').textContent = user.school || 'Not Provided';
    document.getElementById('profileAuth').innerHTML = user.is_google_auth 
        ? '<i class="fa-brands fa-google" style="color:#4285f4"></i> Google Auth' 
        : '<i class="fa-solid fa-key" style="color:#6366f1"></i> Credentials';
        
    document.getElementById('profileToken').textContent = token;
}

// Log Out Handler
function handleLogout() {
    localStorage.clear();
    
    // Show onboarding views again
    tabsContainer.classList.remove('hidden');
    switchMode('login');
    if (socialDivider) socialDivider.classList.remove('hidden');
    if (socialContainer) socialContainer.classList.remove('hidden');
    
    // Hide dashboard
    dashboardContainer.classList.add('hidden');
    
    showToast('Successfully logged out.', 'info');
}

// Copy Auth token
function copyToken() {
    const tokenText = document.getElementById('profileToken').textContent;
    navigator.clipboard.writeText(tokenText).then(() => {
        showToast('Token copied to clipboard!', 'success');
    }).catch(err => {
        showToast('Failed to copy token.', 'error');
    });
}

// Proceed to next module
function goToNextModule() {
    showToast('Redirecting to next e-learning module...', 'success');
    // Implement redirect / next step loading logic
    setTimeout(() => {
        alert('Simulation Complete: Token verified. You have successfully onboarded!');
    }, 1000);
}
