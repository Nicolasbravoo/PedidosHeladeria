// Configuración
const WHATSAPP_NUMBER = '5491149457466'; // CAMBIÁ POR TU NÚMERO
const ALIAS_TRANSFERENCIA = 'Heladeria.1001'; // CAMBIÁ POR TU ALIAS

// Lista de gustos disponibles (fácil de conectar a BD después)
const availableFlavors = [
    'Chocolate',
    'Vainilla',
    'Frutilla',
    'Dulce de Leche',
    'Limón',
    'Menta Granizada',
    'Banana Split',
    'Tramontana',
    'Crema Americana',
    'Cookies',
    'Mascarpone',
    'Sambayón',
    'Marroc',
    'Granizado'
];

// Configuración de productos (fácil de conectar a BD después)
const productConfig = {
    'kilo': { name: 'Kilo', price: 8000, maxFlavors: 4 },
    'medio-kilo': { name: 'Medio Kilo', price: 4500, maxFlavors: 3 },
    'cuarto': { name: '1/4 Kilo', price: 2500, maxFlavors: 2 },
    'cucurucho': { name: 'Cucurucho', price: 2000, maxFlavors: 2 }
};

// Configuración de delivery (fácil de conectar a BD después)
const deliveryConfig = {
    'retiro': { name: 'Retiro en Local', cost: 0 },
    'delivery': { name: 'Delivery', cost: 500 }
};

// Variables globales
let cart = {}; // {kilo: {quantity: 2, price: 8000}}
let allProducts = []; // [{type: 'kilo', name: 'Kilo', price: 8000, maxFlavors: 4, flavors: []}]
let currentProductIndex = 0;
let deliveryMethod = null;
let deliveryCost = 0;
let deliveryAddress = {};
let paymentMethod = null;
let cashAmount = 0;
let subtotal = 0;
let total = 0;

// Elementos
const products = document.querySelectorAll('.product-card');
const continueToFlavorsBtn = document.getElementById('continueToFlavors');
const flavorsGrid = document.getElementById('flavorsGrid');
const selectedCount = document.getElementById('selectedCount');
const continueToNextProductBtn = document.getElementById('continueToNextProduct');
const deliveryCards = document.querySelectorAll('.delivery-card');
const addressForm = document.getElementById('addressForm');
const continueToPaymentBtn = document.getElementById('continueToPayment');
const paymentCards = document.querySelectorAll('.payment-card');
const aliasBox = document.getElementById('aliasBox');
const cashForm = document.getElementById('cashForm');
const sendWhatsAppBtn = document.getElementById('sendWhatsApp');

// PASO 1: Selección de productos con botones + y -
products.forEach(card => {
    const productType = card.dataset.product;
    const productPrice = parseInt(card.dataset.price);
    const minusBtn = card.querySelector('.control-btn.minus');
    const plusBtn = card.querySelector('.control-btn.plus');
    const quantityDisplay = card.querySelector('.product-quantity');

    // Botón para aumentar
    plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!cart[productType]) {
            cart[productType] = { quantity: 0, price: productPrice };
        }
        cart[productType].quantity++;
        updateProductDisplay(card, productType, quantityDisplay);
        calculateSubtotal();
        updateCartSummary();
        continueToFlavorsBtn.disabled = Object.keys(cart).length === 0;
    });

    // Botón para disminuir
    minusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (cart[productType] && cart[productType].quantity > 0) {
            cart[productType].quantity--;
            if (cart[productType].quantity === 0) {
                delete cart[productType];
            }
            updateProductDisplay(card, productType, quantityDisplay);
            calculateSubtotal();
            updateCartSummary();
            continueToFlavorsBtn.disabled = Object.keys(cart).length === 0;
        }
    });
});

function updateProductDisplay(card, productType, quantityDisplay) {
    const count = cart[productType] ? cart[productType].quantity : 0;
    quantityDisplay.textContent = count;
    
    if (count > 0) {
        card.classList.add('selected');
    } else {
        card.classList.remove('selected');
    }
}

function calculateSubtotal() {
    subtotal = 0;
    for (let [type, data] of Object.entries(cart)) {
        subtotal += data.quantity * data.price;
    }
}

function calculateTotal() {
    total = subtotal + deliveryCost;
}

function formatPrice(price) {
    return price.toLocaleString('es-AR');
}

function updateCartSummary() {
    const cartSummary = document.getElementById('cartSummary');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (Object.keys(cart).length === 0) {
        cartSummary.style.display = 'none';
        return;
    }
    
    cartSummary.style.display = 'block';
    let html = '';
    for (let [type, data] of Object.entries(cart)) {
        const itemTotal = data.quantity * data.price;
        html += `<div class="cart-item">
            <span>${data.quantity}x ${productConfig[type].name}</span>
            <span class="cart-item-price">$${formatPrice(itemTotal)}</span>
        </div>`;
    }
    cartItems.innerHTML = html;
    cartTotal.textContent = formatPrice(subtotal);
}

continueToFlavorsBtn.addEventListener('click', () => {
    prepareFlavorSelection();
    renderFlavors();
    updateSubtotalDisplay();
    goToStep(2);
});

// PASO 2: Selección de gustos (permite menos gustos del máximo)
function renderFlavors() {
    flavorsGrid.innerHTML = '';
    
    availableFlavors.forEach(flavor => {
        const flavorItem = document.createElement('div');
        flavorItem.className = 'flavor-item';
        flavorItem.dataset.flavor = flavor;
        flavorItem.textContent = flavor;
        
        flavorItem.addEventListener('click', () => {
            const currentProduct = allProducts[currentProductIndex];
            const flavorName = flavorItem.dataset.flavor;
            const index = currentProduct.flavors.indexOf(flavorName);

            if (index > -1) {
                // Deseleccionar gusto
                currentProduct.flavors.splice(index, 1);
                flavorItem.classList.remove('selected');
            } else {
                // Seleccionar gusto si no se alcanzó el máximo
                if (currentProduct.flavors.length < currentProduct.maxFlavors) {
                    currentProduct.flavors.push(flavorName);
                    flavorItem.classList.add('selected');
                }
            }

            updateFlavorCount();
            updateContinueButton();
        });
        
        flavorsGrid.appendChild(flavorItem);
    });
}

function updateSubtotalDisplay() {
    document.getElementById('currentSubtotal').textContent = formatPrice(subtotal);
}

continueToNextProductBtn.addEventListener('click', () => {
    currentProductIndex++;
    if (currentProductIndex < allProducts.length) {
        loadNextProduct();
    } else {
        updateOrderSummary();
        goToStep(3);
    }
});

// PASO 3: Método de entrega
deliveryCards.forEach(card => {
    card.addEventListener('click', () => {
        deliveryCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        
        deliveryMethod = card.dataset.delivery;
        deliveryCost = parseInt(card.dataset.cost);
        
        calculateTotal();
        updateTotalsStep3();
        
        if (deliveryMethod === 'delivery') {
            addressForm.classList.add('active');
            updateContinueToPaymentButton();
        } else {
            addressForm.classList.remove('active');
            continueToPaymentBtn.disabled = false;
        }
    });
});

const streetInput = document.getElementById('street');
const numberInput = document.getElementById('number');
const betweenInput = document.getElementById('between');

[streetInput, numberInput, betweenInput].forEach(input => {
    input.addEventListener('input', updateContinueToPaymentButton);
});

function updateTotalsStep3() {
    document.getElementById('subtotalStep3').textContent = formatPrice(subtotal);
    document.getElementById('subtotalDisplay').textContent = formatPrice(subtotal);
    document.getElementById('deliveryCostDisplay').textContent = formatPrice(deliveryCost);
    document.getElementById('totalDisplay').textContent = formatPrice(total);
}

continueToPaymentBtn.addEventListener('click', () => {
    if (deliveryMethod === 'delivery') {
        deliveryAddress = {
            street: streetInput.value.trim(),
            number: numberInput.value.trim(),
            between: betweenInput.value.trim()
        };
    }
    updateFinalSummary();
    goToStep(4);
});

// PASO 4: Método de pago
paymentCards.forEach(card => {
    card.addEventListener('click', () => {
        paymentCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        
        paymentMethod = card.dataset.payment;
        
        if (paymentMethod === 'transferencia') {
            aliasBox.style.display = 'block';
            document.getElementById('transferAmount').textContent = formatPrice(total);
            cashForm.classList.remove('active');
            sendWhatsAppBtn.disabled = false;
        } else {
            aliasBox.style.display = 'none';
            cashForm.classList.add('active');
            document.getElementById('cashTotal').textContent = formatPrice(total);
            updateSendButton();
        }
    });
});

const cashAmountInput = document.getElementById('cashAmount');
const changeDisplay = document.getElementById('changeDisplay');
const changeAmount = document.getElementById('changeAmount');

cashAmountInput.addEventListener('input', () => {
    updateSendButton();
    updateChange();
});

function updateChange() {
    cashAmount = parseFloat(cashAmountInput.value) || 0;
    if (cashAmount >= total) {
        const change = cashAmount - total;
        changeAmount.textContent = formatPrice(change);
        changeDisplay.style.display = 'block';
    } else {
        changeDisplay.style.display = 'none';
    }
}

sendWhatsAppBtn.addEventListener('click', sendToWhatsApp);

// Funciones auxiliares
function prepareFlavorSelection() {
    allProducts = [];
    for (let [type, data] of Object.entries(cart)) {
        const config = productConfig[type];
        
        for (let i = 0; i < data.quantity; i++) {
            allProducts.push({
                type: type,
                name: config.name,
                price: config.price,
                maxFlavors: config.maxFlavors,
                flavors: []
            });
        }
    }
    currentProductIndex = 0;
    loadNextProduct();
}

function loadNextProduct() {
    renderFlavors();
    
    const currentProduct = allProducts[currentProductIndex];
    
    document.getElementById('currentProductTitle').textContent = 
        `Elegí los gustos para: ${currentProduct.name} (${currentProductIndex + 1}/${allProducts.length})`;
    
    document.getElementById('progressIndicator').textContent = 
        `Producto ${currentProductIndex + 1} de ${allProducts.length}`;
    
    updateFlavorCount();
    updateContinueButton();
}

function updateFlavorCount() {
    const currentProduct = allProducts[currentProductIndex];
    selectedCount.textContent = `${currentProduct.flavors.length} de hasta ${currentProduct.maxFlavors} gustos seleccionados`;
}

function updateContinueButton() {
    const currentProduct = allProducts[currentProductIndex];
    // Permitir continuar si hay al menos 1 gusto seleccionado
    continueToNextProductBtn.disabled = currentProduct.flavors.length === 0;
}

function updateOrderSummary() {
    let html = '';
    allProducts.forEach((product, index) => {
        html += `<div class="summary-item">
            <strong>${index + 1}. ${product.name} ($${formatPrice(product.price)}):</strong> 
            ${product.flavors.join(', ')}
        </div>`;
    });
    document.getElementById('orderSummary').innerHTML = html;
    document.getElementById('subtotalStep3').textContent = formatPrice(subtotal);
}

function updateContinueToPaymentButton() {
    if (deliveryMethod === 'delivery') {
        const street = streetInput.value.trim();
        const number = numberInput.value.trim();
        const between = betweenInput.value.trim();
        continueToPaymentBtn.disabled = !(street && number && between);
    }
}

function updateFinalSummary() {
    let html = '';
    allProducts.forEach((product, index) => {
        html += `<div class="summary-item">
            <strong>${index + 1}. ${product.name} ($${formatPrice(product.price)}):</strong> 
            ${product.flavors.join(', ')}
        </div>`;
    });
    html += '<div class="summary-item" style="margin-top: 10px;">';
    if (deliveryMethod === 'retiro') {
        html += '<strong>✓ Retiro en Local</strong>';
    } else {
        html += `<strong>✓ Delivery:</strong> ${deliveryAddress.street} ${deliveryAddress.number}, ${deliveryAddress.between}`;
    }
    html += '</div>';
    document.getElementById('finalSummary').innerHTML = html;
    
    document.getElementById('finalSubtotal').textContent = formatPrice(subtotal);
    document.getElementById('finalDeliveryCost').textContent = formatPrice(deliveryCost);
    document.getElementById('finalTotal').textContent = formatPrice(total);
}

function updateSendButton() {
    if (paymentMethod === 'efectivo') {
        cashAmount = parseFloat(cashAmountInput.value) || 0;
        sendWhatsAppBtn.disabled = cashAmount < total;
    }
}

function generateOrderNumber() {
    return Math.floor(10000 + Math.random() * 90000);
}

function sendToWhatsApp() {
    const orderNumber = generateOrderNumber();
    
    let message = `*NUEVO PEDIDO #${orderNumber}*\n\n`;
    
    message += `*PRODUCTOS:*\n`;
    allProducts.forEach((product, index) => {
        message += `${index + 1}. ${product.name} - $${formatPrice(product.price)}\n`;
        message += `   Gustos: ${product.flavors.join(', ')}\n`;
    });
    
    message += `\n*SUBTOTAL:* $${formatPrice(subtotal)}\n`;
    
    message += `\n*ENTREGA:*\n`;
    
    if (deliveryMethod === 'retiro') {
        message += `Retiro en Local - $0\n`;
    } else {
        message += `Delivery - $${formatPrice(deliveryCost)}\n`;
        message += `Dirección: ${deliveryAddress.street} ${deliveryAddress.number}\n`;
        message += `Entre: ${deliveryAddress.between}\n`;
    }
    
    message += `\n*TOTAL: $${formatPrice(total)}*\n`;
    
    message += `\n*PAGO:* `;
    if (paymentMethod === 'transferencia') {
        message += `Transferencia\nAlias: ${ALIAS_TRANSFERENCIA}\nMonto: $${formatPrice(total)}`;
    } else {
        message += `Efectivo\nAbona con: $${formatPrice(cashAmount)}\nVuelto: $${formatPrice(cashAmount - total)}`;
    }

    const encodedMessage = encodeURIComponent(message);
    const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;
    
    window.open(whatsappURL, '_blank');
}

function goToStep(stepNumber) {
    document.querySelectorAll('.step').forEach(step => step.classList.remove('active'));
    document.getElementById(`step${stepNumber}`).classList.add('active');
}