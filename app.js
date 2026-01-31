// ===== APPLICATION STATE =====
const AppState = {
    user: null,
    isAuthenticated: false,
    currentPage: 'home',
    foodItems: foodItems,
    restaurants: restaurants,
    filteredItems: [],
    currentCategory: 'all',
    searchQuery: '',
    activeFilters: {
        allergens: [],
        diets: [],
        priceRange: [0, 50]
    },
    surveyAnswers: {},
    currentSurveyQuestion: 0
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    checkAuthentication();
    setupEventListeners();
    setupNavigation();
    loadFoodItems();
    loadRestaurants();
    applyTheme();
}

// ===== AUTHENTICATION =====
function checkAuthentication() {
    const storedUser = localStorage.getItem('freshfood_user');
    if (storedUser) {
        AppState.user = JSON.parse(storedUser);
        AppState.isAuthenticated = true;
        updateUIForAuthenticatedUser();
    }
}

function updateUIForAuthenticatedUser() {
    document.getElementById('login-btn').style.display = 'none';
    document.getElementById('signup-btn').style.display = 'none';
    document.getElementById('user-menu').style.display = 'block';
    
    // Update dashboard
    if (document.getElementById('dashboard-username')) {
        document.getElementById('dashboard-username').textContent = AppState.user.name;
    }
    
    // Load user stats
    loadUserStats();
}

function login(email, password) {
    // Simulate login - in real app, this would call an API
    const users = JSON.parse(localStorage.getItem('freshfood_users') || '[]');
    const user = users.find(u => u.email === email);
    
    if (user && user.password === password) {
        AppState.user = user;
        AppState.isAuthenticated = true;
        localStorage.setItem('freshfood_user', JSON.stringify(user));
        updateUIForAuthenticatedUser();
        closeModal('auth-modal');
        showNotification('Welcome back!');
        navigateToPage('dashboard');
        return true;
    }
    return false;
}

function signup(name, email, password) {
    const users = JSON.parse(localStorage.getItem('freshfood_users') || '[]');
    
    if (users.find(u => u.email === email)) {
        return { success: false, message: 'Email already exists' };
    }
    
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        createdAt: new Date().toISOString(),
        stats: {
            mealsTracked: 0,
            wasteSaved: 0,
            ecoScore: 0,
            moneySaved: 0
        },
        preferences: {},
        surveyCompleted: false
    };
    
    users.push(newUser);
    localStorage.setItem('freshfood_users', JSON.stringify(users));
    
    AppState.user = newUser;
    AppState.isAuthenticated = true;
    localStorage.setItem('freshfood_user', JSON.stringify(newUser));
    
    updateUIForAuthenticatedUser();
    closeModal('auth-modal');
    showNotification('Account created successfully!');
    
    // Prompt for health survey
    setTimeout(() => {
        openModal('survey-modal');
    }, 500);
    
    return { success: true };
}

function logout() {
    AppState.user = null;
    AppState.isAuthenticated = false;
    localStorage.removeItem('freshfood_user');
    
    document.getElementById('login-btn').style.display = 'inline-flex';
    document.getElementById('signup-btn').style.display = 'inline-flex';
    document.getElementById('user-menu').style.display = 'none';
    
    showNotification('Logged out successfully');
    navigateToPage('home');
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Auth buttons
    document.getElementById('login-btn').addEventListener('click', () => {
        openModal('auth-modal');
        showAuthForm('login');
    });
    
    document.getElementById('signup-btn').addEventListener('click', () => {
        openModal('auth-modal');
        showAuthForm('signup');
    });
    
    document.getElementById('hero-signup').addEventListener('click', () => {
        openModal('auth-modal');
        showAuthForm('signup');
    });
    
    document.getElementById('hero-explore').addEventListener('click', () => {
        navigateToPage('explore');
    });
    
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    // Auth forms
    document.getElementById('show-signup').addEventListener('click', (e) => {
        e.preventDefault();
        showAuthForm('signup');
    });
    
    document.getElementById('show-login').addEventListener('click', (e) => {
        e.preventDefault();
        showAuthForm('login');
    });
    
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('signup-form').addEventListener('submit', handleSignup);
    
    // Password strength
    document.getElementById('signup-password').addEventListener('input', checkPasswordStrength);
    
    // Search
    document.getElementById('food-search').addEventListener('input', handleSearch);
    
    // Filter
    document.getElementById('filter-btn').addEventListener('click', () => openModal('filter-modal'));
    document.getElementById('apply-filters').addEventListener('click', applyFilters);
    document.getElementById('clear-filters').addEventListener('click', clearFilters);
    
    // Category chips
    document.querySelectorAll('.category-chip').forEach(chip => {
        chip.addEventListener('click', () => handleCategoryChange(chip.dataset.category));
    });
    
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    
    // Modal close
    document.getElementById('modal-close').addEventListener('click', () => closeModal('auth-modal'));
    document.getElementById('filter-close').addEventListener('click', () => closeModal('filter-modal'));
    document.getElementById('food-detail-close').addEventListener('click', () => closeModal('food-detail-modal'));
    document.getElementById('restaurant-detail-close').addEventListener('click', () => closeModal('restaurant-detail-modal'));
    
    // Survey
    document.getElementById('start-survey-btn')?.addEventListener('click', startSurvey);
    document.getElementById('survey-prev').addEventListener('click', previousSurveyQuestion);
    document.getElementById('survey-next').addEventListener('click', nextSurveyQuestion);
    
    // Profile
    document.getElementById('profile-form')?.addEventListener('submit', updateProfile);
    
    // Nav toggle for mobile
    document.getElementById('nav-toggle').addEventListener('click', toggleMobileNav);
    
    // Price range
    document.getElementById('price-min').addEventListener('input', updatePriceLabels);
    document.getElementById('price-max').addEventListener('input', updatePriceLabels);
}

function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateToPage(page);
        });
    });
    
    document.querySelectorAll('.user-dropdown a[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateToPage(page);
        });
    });
}

function navigateToPage(page) {
    // Check authentication for protected pages
    const protectedPages = ['dashboard', 'profile', 'settings'];
    if (protectedPages.includes(page) && !AppState.isAuthenticated) {
        openModal('auth-modal');
        showAuthForm('login');
        return;
    }
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    // Show selected page
    const pageElement = document.getElementById(`${page}-page`);
    if (pageElement) {
        pageElement.classList.add('active');
    }
    
    // Update nav active state
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === page) {
            link.classList.add('active');
        }
    });
    
    AppState.currentPage = page;
    
    // Load page-specific data
    if (page === 'dashboard') {
        loadDashboard();
    } else if (page === 'profile') {
        loadProfile();
    }
    
    // Close mobile nav
    document.getElementById('nav-menu').classList.remove('active');
}

// ===== AUTHENTICATION HANDLERS =====
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    if (login(email, password)) {
        e.target.reset();
    } else {
        showFormError('login-password', 'Invalid email or password');
    }
}

function handleSignup(e) {
    e.preventDefault();
    
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    
    // Validation
    if (password !== confirm) {
        showFormError('signup-confirm', 'Passwords do not match');
        return;
    }
    
    if (password.length < 6) {
        showFormError('signup-password', 'Password must be at least 6 characters');
        return;
    }
    
    const result = signup(name, email, password);
    if (result.success) {
        e.target.reset();
    } else {
        showFormError('signup-email', result.message);
    }
}

function showAuthForm(type) {
    if (type === 'login') {
        document.getElementById('login-form-container').style.display = 'block';
        document.getElementById('signup-form-container').style.display = 'none';
    } else {
        document.getElementById('login-form-container').style.display = 'none';
        document.getElementById('signup-form-container').style.display = 'block';
    }
}

function showFormError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const formGroup = field.closest('.form-group');
    const errorMsg = formGroup.querySelector('.error-message');
    
    formGroup.classList.add('error');
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
    
    field.addEventListener('input', () => {
        formGroup.classList.remove('error');
        errorMsg.style.display = 'none';
    }, { once: true });
}

function checkPasswordStrength(e) {
    const password = e.target.value;
    const strengthBar = document.getElementById('strength-bar');
    const strengthText = document.getElementById('strength-text');
    
    let strength = 0;
    if (password.length >= 6) strength += 25;
    if (password.length >= 10) strength += 25;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength += 25;
    if (/\d/.test(password) && /[!@#$%^&*]/.test(password)) strength += 25;
    
    strengthBar.style.width = `${strength}%`;
    
    if (strength <= 25) {
        strengthBar.style.background = '#dc3545';
        strengthText.textContent = 'Weak';
        strengthText.style.color = '#dc3545';
    } else if (strength <= 50) {
        strengthBar.style.background = '#ffc107';
        strengthText.textContent = 'Fair';
        strengthText.style.color = '#ffc107';
    } else if (strength <= 75) {
        strengthBar.style.background = '#28a745';
        strengthText.textContent = 'Good';
        strengthText.style.color = '#28a745';
    } else {
        strengthBar.style.background = '#28a745';
        strengthText.textContent = 'Strong';
        strengthText.style.color = '#28a745';
    }
}

// ===== FOOD ITEMS =====
function loadFoodItems() {
    AppState.filteredItems = AppState.foodItems.filter(item => {
        if (AppState.currentCategory !== 'all' && item.category !== AppState.currentCategory) {
            return false;
        }
        if (AppState.searchQuery && !item.name.toLowerCase().includes(AppState.searchQuery.toLowerCase())) {
            return false;
        }
        return true;
    });
    
    renderFoodItems();
}

function renderFoodItems() {
    const grid = document.getElementById('food-grid');
    grid.innerHTML = '';
    
    if (AppState.filteredItems.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <i class="fas fa-search"></i>
                <p>No items found matching your criteria</p>
            </div>
        `;
        return;
    }
    
    AppState.filteredItems.forEach(item => {
        const card = createFoodCard(item);
        grid.appendChild(card);
    });
}

function createFoodCard(item) {
    const card = document.createElement('div');
    card.className = 'food-card';
    
    const allergenBadges = item.allergens.map(a => 
        `<span class="tag tag-${a}">${a}</span>`
    ).join('');
    
    const tags = item.tags.map(t => 
        `<span class="tag tag-${t}">${t}</span>`
    ).join('');
    
    const hasUserAllergies = AppState.user?.preferences?.allergies?.some(a => 
        item.allergens.includes(a)
    );
    
    card.innerHTML = `
        <img src="${item.image}" alt="${item.name}" class="food-card-image">
        <div class="food-card-content">
            <div class="food-card-header">
                <h3 class="food-card-title">${item.name}</h3>
                <div class="food-card-price">$${item.price.toFixed(2)}</div>
            </div>
            <p class="food-card-description">${item.description}</p>
            ${hasUserAllergies ? `
                <div class="allergen-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <span>Contains allergens you're sensitive to</span>
                </div>
            ` : ''}
            <div class="food-card-tags">
                ${tags}
            </div>
            <div class="food-card-actions">
                <button class="btn btn-outline" onclick="viewFoodDetail(${item.id})">
                    <i class="fas fa-info-circle"></i> Details
                </button>
                <button class="btn btn-primary" onclick="addToFavorites(${item.id})">
                    <i class="fas fa-heart"></i> Save
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function viewFoodDetail(itemId) {
    const item = AppState.foodItems.find(i => i.id === itemId);
    if (!item) return;
    
    const modal = document.getElementById('food-detail-modal');
    const content = document.getElementById('food-detail-content');
    
    const allergenList = item.allergens.map(a => 
        `<span class="tag tag-${a}">${a}</span>`
    ).join('');
    
    const nutritionInfo = item.nutrition ? `
        <div class="nutrition-info">
            <h4>Nutritional Information</h4>
            <div class="nutrition-grid">
                <div><strong>Calories:</strong> ${item.nutrition.calories}</div>
                <div><strong>Protein:</strong> ${item.nutrition.protein}g</div>
                <div><strong>Carbs:</strong> ${item.nutrition.carbs}g</div>
                <div><strong>Fat:</strong> ${item.nutrition.fat}g</div>
            </div>
        </div>
    ` : '';
    
    content.innerHTML = `
        <img src="${item.image}" alt="${item.name}" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin-bottom: 1.5rem;">
        <h2>${item.name}</h2>
        <div style="font-size: 2rem; color: var(--primary); font-weight: 700; margin: 1rem 0;">$${item.price.toFixed(2)}</div>
        <p style="color: var(--text-light); margin-bottom: 1.5rem;">${item.description}</p>
        <div style="margin-bottom: 1.5rem;">
            <h4>Allergens</h4>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                ${allergenList || '<span>None</span>'}
            </div>
        </div>
        ${nutritionInfo}
        <button class="btn btn-primary btn-block" onclick="orderItem(${item.id})">
            <i class="fas fa-shopping-cart"></i> Order Now
        </button>
    `;
    
    openModal('food-detail-modal');
}

function addToFavorites(itemId) {
    if (!AppState.isAuthenticated) {
        openModal('auth-modal');
        showAuthForm('login');
        return;
    }
    
    showNotification('Added to favorites!');
}

function orderItem(itemId) {
    if (!AppState.isAuthenticated) {
        openModal('auth-modal');
        showAuthForm('login');
        return;
    }
    
    // Update user stats
    AppState.user.stats.mealsTracked++;
    AppState.user.stats.moneySaved += 2.5;
    AppState.user.stats.wasteSaved += 0.5;
    AppState.user.stats.ecoScore = Math.min(100, AppState.user.stats.ecoScore + 2);
    
    saveUserData();
    showNotification('Order placed successfully!');
    closeModal('food-detail-modal');
    
    loadUserStats();
}

// ===== RESTAURANTS =====
function loadRestaurants() {
    const grid = document.getElementById('restaurants-grid');
    grid.innerHTML = '';
    
    restaurants.forEach(restaurant => {
        const card = createRestaurantCard(restaurant);
        grid.appendChild(card);
    });
}

function createRestaurantCard(restaurant) {
    const card = document.createElement('div');
    card.className = 'restaurant-card';
    
    const features = restaurant.features.map(f => 
        `<span class="feature-tag">${f}</span>`
    ).join('');
    
    card.innerHTML = `
        <img src="${restaurant.image}" alt="${restaurant.name}" class="restaurant-image">
        <div class="restaurant-content">
            <div class="restaurant-header">
                <h3 class="restaurant-name">${restaurant.name}</h3>
                <div class="restaurant-rating">
                    <i class="fas fa-star"></i>
                    ${restaurant.rating}
                </div>
            </div>
            <div class="restaurant-location">
                <i class="fas fa-map-marker-alt"></i>
                ${restaurant.location}
            </div>
            <p><strong>${restaurant.cuisine}</strong></p>
            <div class="restaurant-features">
                ${features}
            </div>
        </div>
    `;
    
    card.addEventListener('click', () => viewRestaurantDetail(restaurant.id));
    
    return card;
}

function viewRestaurantDetail(restaurantId) {
    const restaurant = restaurants.find(r => r.id === restaurantId);
    if (!restaurant) return;
    
    const modal = document.getElementById('restaurant-detail-modal');
    const content = document.getElementById('restaurant-detail-content');
    
    const features = restaurant.features.map(f => 
        `<span class="feature-tag">${f}</span>`
    ).join('');
    
    content.innerHTML = `
        <img src="${restaurant.image}" alt="${restaurant.name}" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin-bottom: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
            <h2>${restaurant.name}</h2>
            <div class="restaurant-rating">
                <i class="fas fa-star"></i>
                ${restaurant.rating}
            </div>
        </div>
        <p style="color: var(--text-light); margin-bottom: 1rem;">
            <i class="fas fa-map-marker-alt"></i> ${restaurant.location}
        </p>
        <p style="margin-bottom: 1rem;"><strong>Cuisine:</strong> ${restaurant.cuisine}</p>
        <p style="margin-bottom: 1rem;"><strong>Price Range:</strong> ${restaurant.priceRange}</p>
        <p style="margin-bottom: 1rem;"><strong>Hours:</strong> ${restaurant.hours}</p>
        <p style="margin-bottom: 1rem;"><strong>Phone:</strong> ${restaurant.phone}</p>
        <div style="margin-bottom: 1.5rem;">
            <h4>Features</h4>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.5rem;">
                ${features}
            </div>
        </div>
        <button class="btn btn-primary btn-block" onclick="exploreMenu(${restaurant.id})">
            <i class="fas fa-utensils"></i> View Menu
        </button>
    `;
    
    openModal('restaurant-detail-modal');
}

function exploreMenu(restaurantId) {
    closeModal('restaurant-detail-modal');
    navigateToPage('explore');
}

// ===== SEARCH & FILTER =====
function handleSearch(e) {
    AppState.searchQuery = e.target.value;
    loadFoodItems();
}

function handleCategoryChange(category) {
    AppState.currentCategory = category;
    
    document.querySelectorAll('.category-chip').forEach(chip => {
        chip.classList.remove('active');
        if (chip.dataset.category === category) {
            chip.classList.add('active');
        }
    });
    
    loadFoodItems();
}

function applyFilters() {
    const allergenFilters = Array.from(document.querySelectorAll('.allergen-filter:checked')).map(cb => cb.value);
    const dietFilters = Array.from(document.querySelectorAll('.diet-filter:checked')).map(cb => cb.value);
    const priceMin = parseFloat(document.getElementById('price-min').value);
    const priceMax = parseFloat(document.getElementById('price-max').value);
    
    AppState.activeFilters = {
        allergens: allergenFilters,
        diets: dietFilters,
        priceRange: [priceMin, priceMax]
    };
    
    AppState.filteredItems = AppState.foodItems.filter(item => {
        // Category filter
        if (AppState.currentCategory !== 'all' && item.category !== AppState.currentCategory) {
            return false;
        }
        
        // Search filter
        if (AppState.searchQuery && !item.name.toLowerCase().includes(AppState.searchQuery.toLowerCase())) {
            return false;
        }
        
        // Allergen filter (exclude items with these allergens)
        if (allergenFilters.length > 0 && item.allergens.some(a => allergenFilters.includes(a))) {
            return false;
        }
        
        // Diet filter
        if (dietFilters.length > 0 && !item.tags.some(t => dietFilters.includes(t))) {
            return false;
        }
        
        // Price filter
        if (item.price < priceMin || item.price > priceMax) {
            return false;
        }
        
        return true;
    });
    
    renderFoodItems();
    closeModal('filter-modal');
    showNotification('Filters applied');
}

function clearFilters() {
    document.querySelectorAll('.allergen-filter, .diet-filter').forEach(cb => cb.checked = false);
    document.getElementById('price-min').value = 0;
    document.getElementById('price-max').value = 50;
    updatePriceLabels();
    
    AppState.activeFilters = {
        allergens: [],
        diets: [],
        priceRange: [0, 50]
    };
    
    loadFoodItems();
    showNotification('Filters cleared');
}

function updatePriceLabels() {
    const min = document.getElementById('price-min').value;
    const max = document.getElementById('price-max').value;
    document.getElementById('price-min-label').textContent = min;
    document.getElementById('price-max-label').textContent = max;
}

// ===== DASHBOARD =====
function loadDashboard() {
    loadUserStats();
    loadRecommendations();
}

function loadUserStats() {
    if (!AppState.user) return;
    
    const stats = AppState.user.stats || {
        mealsTracked: 0,
        wasteSaved: 0,
        ecoScore: 0,
        moneySaved: 0
    };
    
    document.getElementById('meals-tracked').textContent = stats.mealsTracked;
    document.getElementById('waste-saved').textContent = `${stats.wasteSaved.toFixed(1)} kg`;
    document.getElementById('eco-score').textContent = stats.ecoScore;
    document.getElementById('money-saved').textContent = `$${stats.moneySaved.toFixed(2)}`;
}

function loadRecommendations() {
    const grid = document.getElementById('recommendations-grid');
    
    // Get personalized recommendations based on user preferences
    let recommendations = [];
    
    if (AppState.user?.preferences?.cuisines) {
        recommendations = AppState.foodItems.filter(item => 
            item.tags.some(tag => AppState.user.preferences.cuisines.includes(tag))
        );
    }
    
    if (recommendations.length === 0) {
        recommendations = AppState.foodItems.slice(0, 6);
    } else {
        recommendations = recommendations.slice(0, 6);
    }
    
    grid.innerHTML = '';
    recommendations.forEach(item => {
        const miniCard = document.createElement('div');
        miniCard.className = 'food-card';
        miniCard.style.cursor = 'pointer';
        miniCard.innerHTML = `
            <img src="${item.image}" alt="${item.name}" class="food-card-image">
            <div class="food-card-content">
                <h4>${item.name}</h4>
                <div class="food-card-price">$${item.price.toFixed(2)}</div>
            </div>
        `;
        miniCard.addEventListener('click', () => viewFoodDetail(item.id));
        grid.appendChild(miniCard);
    });
}

function saveUserData() {
    if (!AppState.user) return;
    
    localStorage.setItem('freshfood_user', JSON.stringify(AppState.user));
    
    const users = JSON.parse(localStorage.getItem('freshfood_users') || '[]');
    const userIndex = users.findIndex(u => u.id === AppState.user.id);
    if (userIndex !== -1) {
        users[userIndex] = AppState.user;
        localStorage.setItem('freshfood_users', JSON.stringify(users));
    }
}

// ===== PROFILE =====
function loadProfile() {
    if (!AppState.user) return;
    
    document.getElementById('profile-name').textContent = AppState.user.name;
    document.getElementById('profile-email').textContent = AppState.user.email;
    document.getElementById('profile-fullname').value = AppState.user.name;
    document.getElementById('profile-email-input').value = AppState.user.email;
    document.getElementById('profile-phone').value = AppState.user.phone || '';
    
    if (AppState.user.surveyCompleted) {
        const healthInfo = document.getElementById('health-profile-info');
        healthInfo.innerHTML = `
            <p style="color: var(--success);">
                <i class="fas fa-check-circle"></i> Health survey completed
            </p>
            <button class="btn btn-outline" id="retake-survey-btn">Retake Survey</button>
        `;
        document.getElementById('retake-survey-btn').addEventListener('click', startSurvey);
    }
}

function updateProfile(e) {
    e.preventDefault();
    
    AppState.user.name = document.getElementById('profile-fullname').value;
    AppState.user.email = document.getElementById('profile-email-input').value;
    AppState.user.phone = document.getElementById('profile-phone').value;
    
    saveUserData();
    showNotification('Profile updated successfully!');
}

// ===== HEALTH SURVEY =====
function startSurvey() {
    AppState.currentSurveyQuestion = 0;
    AppState.surveyAnswers = {};
    openModal('survey-modal');
    renderSurveyQuestion();
}

function renderSurveyQuestion() {
    const container = document.getElementById('survey-questions');
    const question = surveyQuestions[AppState.currentSurveyQuestion];
    
    const progress = ((AppState.currentSurveyQuestion + 1) / surveyQuestions.length) * 100;
    document.getElementById('survey-progress-fill').style.width = `${progress}%`;
    document.getElementById('survey-progress-text').textContent = 
        `Question ${AppState.currentSurveyQuestion + 1} of ${surveyQuestions.length}`;
    
    const optionsHtml = question.options.map(option => `
        <div class="option-card" data-value="${option.value}">
            ${option.label}
        </div>
    `).join('');
    
    container.innerHTML = `
        <div class="survey-question active">
            <h3 class="question-title">${question.question}</h3>
            <div class="question-options">
                ${optionsHtml}
            </div>
        </div>
    `;
    
    // Add click handlers to options
    document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', () => {
            if (question.multiple) {
                card.classList.toggle('selected');
            } else {
                document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
            }
        });
    });
    
    // Update navigation buttons
    document.getElementById('survey-prev').disabled = AppState.currentSurveyQuestion === 0;
    document.getElementById('survey-next').textContent = 
        AppState.currentSurveyQuestion === surveyQuestions.length - 1 ? 'Complete' : 'Next';
}

function previousSurveyQuestion() {
    if (AppState.currentSurveyQuestion > 0) {
        AppState.currentSurveyQuestion--;
        renderSurveyQuestion();
    }
}

function nextSurveyQuestion() {
    const selectedOptions = Array.from(document.querySelectorAll('.option-card.selected'));
    
    if (selectedOptions.length === 0) {
        showNotification('Please select an option');
        return;
    }
    
    const question = surveyQuestions[AppState.currentSurveyQuestion];
    AppState.surveyAnswers[question.id] = selectedOptions.map(option => option.dataset.value);
    
    if (AppState.currentSurveyQuestion < surveyQuestions.length - 1) {
        AppState.currentSurveyQuestion++;
        renderSurveyQuestion();
    } else {
        completeSurvey();
    }
}

function completeSurvey() {
    // Process survey answers
    AppState.user.preferences = {
        cuisines: AppState.surveyAnswers[1] || [],
        allergies: AppState.surveyAnswers[2]?.filter(a => a !== 'none') || [],
        diet: AppState.surveyAnswers[3]?.[0] || 'none',
        healthConditions: AppState.surveyAnswers[4]?.filter(c => c !== 'none') || [],
        nutritionImportance: AppState.surveyAnswers[5]?.[0] || 'neutral',
        eatingFrequency: AppState.surveyAnswers[6]?.[0] || 'weekly',
        budget: AppState.surveyAnswers[7]?.[0] || 'moderate',
        wasteConsciousness: AppState.surveyAnswers[8]?.[0] || 'neutral',
        cookingFacilities: AppState.surveyAnswers[9]?.[0] || 'full',
        healthGoals: AppState.surveyAnswers[10] || []
    };
    
    AppState.user.surveyCompleted = true;
    saveUserData();
    
    closeModal('survey-modal');
    showNotification('Health profile completed! You\'ll now get personalized recommendations.');
    
    if (AppState.currentPage === 'profile') {
        loadProfile();
    }
}

// ===== UTILITIES =====
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
}

function showNotification(message) {
    const toast = document.getElementById('notification-toast');
    const messageEl = document.getElementById('notification-message');
    
    messageEl.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('freshfood_theme', newTheme);
    
    const icon = document.querySelector('#theme-toggle i');
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function applyTheme() {
    const savedTheme = localStorage.getItem('freshfood_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    const icon = document.querySelector('#theme-toggle i');
    icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function toggleMobileNav() {
    document.getElementById('nav-menu').classList.toggle('active');
}

// Close modals when clicking outside
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// Make functions globally available
window.viewFoodDetail = viewFoodDetail;
window.addToFavorites = addToFavorites;
window.orderItem = orderItem;
window.viewRestaurantDetail = viewRestaurantDetail;
window.exploreMenu = exploreMenu;