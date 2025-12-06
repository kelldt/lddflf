class Cart {
    constructor() {
        // Инициализация корзины из localStorage
        this.loadFromLocalStorage();
        
        // Добавляем слушатель для синхронизации между вкладками
        window.addEventListener('storage', (e) => {
            if (e.key === 'cart') {
                this.loadFromLocalStorage();
                this.updateCartUI();
            }
        });

        // Обновляем UI при создании
        this.updateCartUI();
    }

    // Загрузка данных из localStorage
    loadFromLocalStorage() {
        this.items = JSON.parse(localStorage.getItem('cart')) || [];
        this.updateTotal();
    }

    // Добавление товара в корзину
    addItem(item) {
        const existingItem = this.items.find(i => i.id === item.id && i.size === item.size);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.items.push({
                ...item,
                quantity: 1
            });
        }
        
        this.updateTotal();
        this.saveToLocalStorage();
        this.updateCartUI();
    }

    // Удаление товара из корзины
    removeItem(itemId, size) {
        this.items = this.items.filter(item => !(item.id === itemId && item.size === size));
        this.updateTotal();
        this.saveToLocalStorage();
        this.updateCartUI();
    }

    // Изменение количества товара
    updateQuantity(itemId, size, quantity) {
        const item = this.items.find(i => i.id === itemId && i.size === size);
        if (item) {
            item.quantity = parseInt(quantity);
            if (item.quantity <= 0) {
                this.removeItem(itemId, size);
            } else {
                this.updateTotal();
                this.saveToLocalStorage();
                this.updateCartUI();
            }
        }
    }

    // Обновление общей стоимости
    updateTotal() {
        this.total = this.items.reduce((sum, item) => {
            return sum + (item.price * item.quantity);
        }, 0);
    }

    // Сохранение корзины в localStorage
    saveToLocalStorage() {
        localStorage.setItem('cart', JSON.stringify(this.items));
        // Создаем событие для синхронизации между вкладками
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('storage'));
        }
    }

    // Очистка корзины
    clear() {
        this.items = [];
        this.total = 0;
        this.saveToLocalStorage();
        this.updateCartUI();
    }

    // Обновление UI корзины
    updateCartUI() {
        const cartCounter = document.getElementById('cart-counter');
        const cartItemsList = document.getElementById('cart-items');
        const cartTotal = document.getElementById('cart-total');
        const cartEmpty = document.getElementById('cart-empty');
        const cartContent = document.getElementById('cart-content');
        
        if (!cartCounter || !cartItemsList || !cartTotal || !cartEmpty || !cartContent) {
            return; // Если элементы не найдены, прекращаем выполнение
        }

        // Обновляем счетчик товаров
        const itemsCount = this.items.reduce((sum, item) => sum + item.quantity, 0);
        cartCounter.textContent = itemsCount;
        cartCounter.style.display = itemsCount > 0 ? 'block' : 'none';

        // Если корзина пуста
        if (this.items.length === 0) {
            cartEmpty.style.display = 'block';
            cartContent.style.display = 'none';
            return;
        }

        // Показываем содержимое корзины
        cartEmpty.style.display = 'none';
        cartContent.style.display = 'block';

        // Обновляем список товаров
        cartItemsList.innerHTML = this.items.map(item => `
            <div class="cart-item">
                <div class="cart-item-image">
                    <img src="${item.image}" alt="${item.name}">
                </div>
                <div class="cart-item-details">
                    <h3>${item.name}</h3>
                    <p class="cart-item-size">Размер: ${item.size}</p>
                    <p class="cart-item-price">${item.price.toLocaleString()} ₽</p>
                    <div class="cart-item-quantity">
                        <button onclick="cart.updateQuantity('${item.id}', '${item.size}', ${item.quantity - 1})">-</button>
                        <input type="number" value="${item.quantity}" 
                               onchange="cart.updateQuantity('${item.id}', '${item.size}', this.value)">
                        <button onclick="cart.updateQuantity('${item.id}', '${item.size}', ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <button class="cart-item-remove" onclick="cart.removeItem('${item.id}', '${item.size}')">×</button>
            </div>
        `).join('');

        // Обновляем общую стоимость
        cartTotal.textContent = this.total.toLocaleString() + ' ₽';
    }
}

// Инициализация корзины
let cart;
document.addEventListener('DOMContentLoaded', () => {
    if (!window.cart) {
        window.cart = new Cart();
    }
    cart = window.cart;
});

// Функция добавления товара в корзину
function addToCart(button) {
    const productCard = button.closest('.product-card');
    const selectedSize = productCard.querySelector('.product-sizes span.selected');
    
    if (!selectedSize) {
        showNotification('Пожалуйста, выберите размер');
        return;
    }

    const product = {
        id: productCard.dataset.productId,
        name: productCard.querySelector('h3').textContent,
        price: parseInt(productCard.querySelector('.price').textContent.replace(/[^\d]/g, '')),
        image: productCard.querySelector('.product-image img').src,
        size: selectedSize.textContent
    };

    cart.addItem(product);
    showNotification('Товар добавлен в корзину');
}

// Функция отображения уведомлений
function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 2000);
    }, 100);
}

// Функция оформления заказа
function checkout() {
    const form = document.getElementById('checkout-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const orderData = {
        items: cart.items,
        total: cart.total,
        customer: {
            name: form.elements.name.value,
            email: form.elements.email.value,
            phone: form.elements.phone.value,
            address: form.elements.address.value
        }
    };

    // Здесь можно добавить отправку заказа на сервер
    console.log('Заказ оформлен:', orderData);
    
    cart.clear();
    showNotification('Заказ успешно оформлен!');
    closeCart();
}

// Функции открытия/закрытия корзины
function openCart() {
    const cartModal = document.getElementById('cart-modal');
    const cartOverlay = document.querySelector('.cart-overlay');
    
    cartModal.classList.add('open');
    cartOverlay.classList.add('open');
    
    // Обновляем UI корзины при открытии
    cart.loadFromLocalStorage();
    cart.updateCartUI();
}

function closeCart() {
    const cartModal = document.getElementById('cart-modal');
    const cartOverlay = document.querySelector('.cart-overlay');
    
    cartModal.classList.remove('open');
    cartOverlay.classList.remove('open');
}

// Закрытие корзины при клике на overlay
document.addEventListener('DOMContentLoaded', () => {
    const cartOverlay = document.querySelector('.cart-overlay');
    if (cartOverlay) {
        cartOverlay.addEventListener('click', (e) => {
            if (e.target === cartOverlay) {
                closeCart();
            }
        });
    }

    // Закрытие корзины при нажатии Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCart();
        }
    });
}); 