// Recipe Finder Application
class RecipeFinder {
    constructor() {
        // 🔑 YOUR SPOONACULAR API KEY
        this.API_KEY = '7313bd329c8f4968bcb91aa91ea6789b';
        this.BASE_URL = 'https://api.spoonacular.com/recipes';
        this.recipes = [];
        this.favorites = this.loadFavorites();
        this.currentSearch = '';
        this.filters = {
            diet: '',
            cuisine: '',
            mealType: ''
        };
        
        console.log('🍳 RecipeFinder initialized with API Key');
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        console.log('🔧 Setting up event listeners...');
        
        // Search button
        const searchBtn = document.getElementById('searchBtn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                console.log('🔍 Search button clicked');
                this.handleSearch();
            });
        }

        // Enter key in search
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleSearch();
                }
            });
        }

        // Suggestion tags
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion-tag')) {
                const searchTerm = e.target.getAttribute('data-search');
                console.log('💡 Suggestion clicked:', searchTerm);
                document.getElementById('searchInput').value = searchTerm;
                this.handleSearch();
            }
        });

        // Filters
        ['dietFilter', 'cuisineFilter', 'mealTypeFilter'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', (e) => {
                    const filterType = id.replace('Filter', '');
                    this.filters[filterType] = e.target.value;
                    if (this.currentSearch) {
                        this.searchRecipes(this.currentSearch);
                    }
                });
            }
        });

        // Modal close
        const closeModal = document.getElementById('closeModal');
        if (closeModal) {
            closeModal.addEventListener('click', () => this.closeModal());
        }

        const modal = document.getElementById('recipeModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'recipeModal') {
                    this.closeModal();
                }
            });
        }

        console.log('✅ Event listeners ready');
    }

    handleSearch() {
        console.log('🔄 Starting search...');
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;
        
        const query = searchInput.value.trim();
        console.log('📝 Searching for:', query);
        
        if (!query) {
            this.showError('Please enter a search term');
            return;
        }

        this.currentSearch = query;
        this.searchRecipes(query);
    }

    async searchRecipes(query) {
        console.log('🍳 Fetching recipes from API...');
        this.showLoading();
        this.hideError();

        try {
            // Build API parameters
            const params = new URLSearchParams({
                query: query,
                number: 12,
                addRecipeInformation: true,
                fillIngredients: true,
                instructionsRequired: true
            });

            // Add filters if selected
            if (this.filters.diet) params.append('diet', this.filters.diet);
            if (this.filters.cuisine) params.append('cuisine', this.filters.cuisine);
            if (this.filters.mealType) params.append('type', this.filters.mealType);

            console.log('📡 API Request:', `${this.BASE_URL}/complexSearch?${params}`);
            
            const response = await fetch(
                `${this.BASE_URL}/complexSearch?${params}&apiKey=${this.API_KEY}`
            );

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();
            console.log('✅ API Response received:', data);

            if (data.results && data.results.length > 0) {
                // Fetch detailed information for each recipe
                this.recipes = await this.getRecipeDetails(data.results);
            } else {
                this.recipes = [];
                this.showError('No recipes found. Try different search terms.');
            }

            this.renderRecipes();
            this.updateResultsStats();
            
        } catch (error) {
            console.error('❌ API Error:', error);
            this.showError('Failed to fetch recipes from API. Please check your connection and try again.');
        } finally {
            this.hideLoading();
        }
    }

    async getRecipeDetails(recipes) {
        console.log('🔍 Fetching detailed recipe information...');
        const detailedRecipes = [];
        
        // Limit to 5 recipes to avoid hitting API limits too quickly
        const recipesToFetch = recipes.slice(0, 5);
        
        for (const recipe of recipesToFetch) {
            try {
                const response = await fetch(
                    `${this.BASE_URL}/${recipe.id}/information?apiKey=${this.API_KEY}`
                );
                
                if (response.ok) {
                    const detailedRecipe = await response.json();
                    detailedRecipes.push(detailedRecipe);
                    console.log(`✅ Detailed info for: ${detailedRecipe.title}`);
                } else {
                    // If detailed fetch fails, use basic recipe info
                    console.log(`⚠️ Using basic info for: ${recipe.title}`);
                    detailedRecipes.push(recipe);
                }
                
                // Small delay to avoid hitting rate limits
                await new Promise(resolve => setTimeout(resolve, 200));
                
            } catch (error) {
                console.error(`❌ Error fetching details for recipe ${recipe.id}:`, error);
                detailedRecipes.push(recipe);
            }
        }
        
        // Add remaining recipes without detailed info
        if (recipes.length > 5) {
            detailedRecipes.push(...recipes.slice(5));
        }
        
        return detailedRecipes;
    }

    renderRecipes() {
        const container = document.getElementById('recipesContainer');
        if (!container) return;

        if (this.recipes.length === 0) {
            container.innerHTML = `
                <div class="welcome-state">
                    <i class="fas fa-search"></i>
                    <h2>No Recipes Found</h2>
                    <p>Try different search terms or adjust your filters</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.recipes.map(recipe => `
            <div class="recipe-card">
                <img src="${recipe.image}" alt="${recipe.title}" class="recipe-image" 
                     onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop'">
                <div class="recipe-content">
                    <h3 class="recipe-title">${recipe.title}</h3>
                    <div class="recipe-meta">
                        <span class="recipe-time">
                            <i class="fas fa-clock"></i>
                            ${recipe.readyInMinutes || 'N/A'} mins
                        </span>
                        <span class="recipe-servings">
                            <i class="fas fa-users"></i>
                            ${recipe.servings || 'N/A'} servings
                        </span>
                    </div>
                    ${recipe.diets && recipe.diets.length > 0 ? `
                        <div class="recipe-diets">
                            ${recipe.diets.slice(0, 3).map(diet => `
                                <span class="diet-tag">${diet.replace('-', ' ')}</span>
                            `).join('')}
                        </div>
                    ` : ''}
                    <div class="recipe-actions">
                        <button class="view-btn" onclick="recipeFinder.viewRecipe(${recipe.id})">
                            <i class="fas fa-eye"></i>
                            View Recipe
                        </button>
                        <button class="save-btn" onclick="recipeFinder.toggleFavorite(${recipe.id})">
                            <i class="fas fa-heart"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        console.log('🎨 Recipes rendered:', this.recipes.length);
    }

    updateResultsStats() {
        const resultsCount = document.getElementById('resultsCount');
        const activeFilters = document.getElementById('activeFilters');
        
        if (resultsCount) {
            resultsCount.textContent = `Found ${this.recipes.length} recipes for "${this.currentSearch}"`;
        }
        
        if (activeFilters) {
            const activeFiltersArray = [];
            if (this.filters.diet) activeFiltersArray.push(this.filters.diet);
            if (this.filters.cuisine) activeFiltersArray.push(this.filters.cuisine);
            if (this.filters.mealType) activeFiltersArray.push(this.filters.mealType);
            
            activeFilters.innerHTML = activeFiltersArray.map(filter => `
                <div class="filter-tag">
                    ${filter}
                    <button class="remove" onclick="recipeFinder.removeFilter('${filter}')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `).join('');
        }
    }

    removeFilter(filterType) {
        if (this.filters.diet === filterType) {
            this.filters.diet = '';
            document.getElementById('dietFilter').value = '';
        } else if (this.filters.cuisine === filterType) {
            this.filters.cuisine = '';
            document.getElementById('cuisineFilter').value = '';
        } else if (this.filters.mealType === filterType) {
            this.filters.mealType = '';
            document.getElementById('mealTypeFilter').value = '';
        }
        if (this.currentSearch) {
            this.searchRecipes(this.currentSearch);
        }
    }

    viewRecipe(recipeId) {
        const recipe = this.recipes.find(r => r.id === recipeId);
        if (!recipe) return;

        const modalContent = document.getElementById('modalRecipeContent');
        const modalTitle = document.getElementById('modalRecipeTitle');
        
        if (modalTitle) modalTitle.textContent = recipe.title;
        if (modalContent) {
            modalContent.innerHTML = `
                <div class="recipe-modal-content">
                    <img src="${recipe.image}" alt="${recipe.title}" class="modal-recipe-image"
                         onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=400&fit=crop'">
                    
                    <div class="modal-recipe-meta">
                        <div class="modal-meta-item">
                            <i class="fas fa-clock"></i>
                            <span>${recipe.readyInMinutes || 'N/A'} minutes</span>
                        </div>
                        <div class="modal-meta-item">
                            <i class="fas fa-users"></i>
                            <span>${recipe.servings || 'N/A'} servings</span>
                        </div>
                        <div class="modal-meta-item">
                            <i class="fas fa-utensils"></i>
                            <span>${recipe.diets ? recipe.diets.join(', ') : 'No diet info'}</span>
                        </div>
                    </div>

                    <div class="modal-recipe-summary">
                        <h3><i class="fas fa-info-circle"></i> About this recipe</h3>
                        <div class="summary-content">${recipe.summary || 'No description available.'}</div>
                    </div>

                    <div class="modal-ingredients">
                        <h3><i class="fas fa-shopping-basket"></i> Ingredients (${recipe.extendedIngredients ? recipe.extendedIngredients.length : 0})</h3>
                        <ul>
                            ${recipe.extendedIngredients ? recipe.extendedIngredients.map(ingredient => `
                                <li>
                                    <i class="fas fa-check-circle"></i>
                                    <span class="ingredient-amount">${ingredient.amount}</span>
                                    <span class="ingredient-unit">${ingredient.unit}</span>
                                    <span class="ingredient-name">${ingredient.nameClean || ingredient.name}</span>
                                </li>
                            `).join('') : '<li>No ingredient information available</li>'}
                        </ul>
                    </div>

                    <div class="modal-instructions">
                        <h3><i class="fas fa-list-ol"></i> Cooking Instructions</h3>
                        ${recipe.analyzedInstructions && recipe.analyzedInstructions.length > 0 ? 
                            recipe.analyzedInstructions[0].steps.map(step => `
                                <div class="instruction-step">
                                    <span class="step-number">${step.number}</span>
                                    <span class="step-text">${step.step}</span>
                                </div>
                            `).join('') : 
                            '<p>No instructions available. Please visit the original source for cooking instructions.</p>'
                        }
                    </div>

                    ${recipe.sourceUrl ? `
                    <div class="modal-source">
                        <h3><i class="fas fa-external-link-alt"></i> Source</h3>
                        <a href="${recipe.sourceUrl}" target="_blank" class="source-link">
                            <i class="fas fa-external-link-alt"></i>
                            View Original Recipe
                        </a>
                    </div>
                    ` : ''}

                    <div class="modal-actions">
                        <button class="save-btn-large" onclick="recipeFinder.toggleFavorite(${recipe.id})">
                            <i class="fas fa-heart"></i>
                            Save to Favorites
                        </button>
                        <button class="print-btn" onclick="window.print()">
                            <i class="fas fa-print"></i>
                            Print Recipe
                        </button>
                    </div>
                </div>
            `;
        }
        
        this.showModal();
    }

    toggleFavorite(recipeId) {
        const recipe = this.recipes.find(r => r.id === recipeId);
        if (!recipe) return;

        const index = this.favorites.findIndex(fav => fav.id === recipeId);
        let message = '';
        
        if (index > -1) {
            this.favorites.splice(index, 1);
            message = `Removed "${recipe.title}" from favorites!`;
        } else {
            this.favorites.push(recipe);
            message = `Added "${recipe.title}" to favorites!`;
        }
        
        this.saveFavorites();
        this.showFavoritesNotification(message);
        this.renderFavorites();
    }

    showFavoritesNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, var(--accent-purple), var(--primary-blue));
            color: white;
            padding: 1rem 2rem;
            border-radius: 10px;
            box-shadow: var(--shadow-lg);
            z-index: 3000;
            animation: slideInRight 0.3s ease;
            font-weight: 600;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    renderFavorites() {
        const favoritesSection = document.getElementById('favoritesSection');
        const favoritesContainer = document.getElementById('favoritesContainer');
        
        if (!favoritesSection || !favoritesContainer) return;
        
        if (this.favorites.length > 0) {
            favoritesSection.style.display = 'block';
            
            favoritesContainer.innerHTML = this.favorites.map(recipe => `
                <div class="recipe-card favorite-recipe">
                    <div class="favorite-badge">
                        <i class="fas fa-heart"></i>
                    </div>
                    <img src="${recipe.image}" alt="${recipe.title}" class="recipe-image" 
                         onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop'">
                    <div class="recipe-content">
                        <h3 class="recipe-title">${recipe.title}</h3>
                        <div class="recipe-meta">
                            <span class="recipe-time">
                                <i class="fas fa-clock"></i>
                                ${recipe.readyInMinutes || 'N/A'} mins
                            </span>
                            <span class="recipe-servings">
                                <i class="fas fa-users"></i>
                                ${recipe.servings || 'N/A'} servings
                            </span>
                        </div>
                        ${recipe.diets && recipe.diets.length > 0 ? `
                            <div class="recipe-diets">
                                ${recipe.diets.slice(0, 2).map(diet => `
                                    <span class="diet-tag">${diet.replace('-', ' ')}</span>
                                `).join('')}
                            </div>
                        ` : ''}
                        <div class="recipe-actions">
                            <button class="view-btn" onclick="recipeFinder.viewRecipe(${recipe.id})">
                                <i class="fas fa-eye"></i>
                                View Recipe
                            </button>
                            <button class="save-btn remove-favorite-btn" onclick="recipeFinder.toggleFavorite(${recipe.id})" title="Remove from favorites">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            favoritesSection.style.display = 'none';
        }
    }

    clearFavorites() {
        if (this.favorites.length === 0) {
            alert('No favorites to clear!');
            return;
        }
        
        if (confirm('Are you sure you want to clear all favorites?')) {
            this.favorites = [];
            this.saveFavorites();
            this.renderFavorites();
            this.showFavoritesNotification('All favorites cleared!');
        }
    }

    loadFavorites() {
        try {
            const saved = localStorage.getItem('recipeFinderFavorites');
            const favorites = saved ? JSON.parse(saved) : [];
            
            setTimeout(() => {
                this.renderFavorites();
            }, 100);
            
            return favorites;
        } catch (error) {
            console.error('Error loading favorites:', error);
            return [];
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem('recipeFinderFavorites', JSON.stringify(this.favorites));
        } catch (error) {
            console.error('Error saving favorites:', error);
        }
    }

    showModal() {
        const modal = document.getElementById('recipeModal');
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    }

    closeModal() {
        const modal = document.getElementById('recipeModal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    showLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.style.display = 'block';
        }
    }

    hideLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.style.display = 'none';
        }
    }

    showError(message) {
        const error = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');
        if (error && errorText) {
            errorText.textContent = message;
            error.style.display = 'block';
        }
    }

    hideError() {
        const error = document.getElementById('errorMessage');
        if (error) {
            error.style.display = 'none';
        }
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded - initializing RecipeFinder');
    window.recipeFinder = new RecipeFinder();
    console.log('✅ RecipeFinder ready! Try searching for recipes.');
});

// Global function for error handling
window.hideError = () => {
    if (window.recipeFinder) {
        window.recipeFinder.hideError();
    }
};