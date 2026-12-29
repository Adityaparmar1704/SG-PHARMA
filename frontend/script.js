
const API_URL = "http://localhost:5000/api/products";

const productGrid = document.getElementById("productGrid");

let allProducts = [];
let cart = [];


// Secure HTML Output
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Safe Image URL
function getSafeImageURL(value) {
    const url = String(value || "").trim();

    if (/^(https?:\/\/|\/)/i.test(url)) {
        return escapeHTML(url);
    }

    return "";
}


// Save Cart Data
function saveCart() {
    localStorage.setItem("sgPharmaCart", JSON.stringify(cart));
}


// Restore Cart Data
function restoreCart() {
    try {
        const savedCart = JSON.parse(
            localStorage.getItem("sgPharmaCart") || "[]"
        );

        if (Array.isArray(savedCart)) {
            cart = savedCart;
        } else {
            cart = [];
        }

    } catch (error) {
        console.error("Cart Restore Error:", error);
        cart = [];
    }

    updateCartCount();
}


// Update Cart Count
function updateCartCount() {
    document.getElementById("cartCount").textContent = cart.length;
}


// Fetch Products from Backend
async function loadProducts() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Products could not be loaded");
        }

        allProducts = data.products || [];

        restoreCart();

        displayProducts(allProducts);
        renderCart();

    } catch (error) {
        console.error("Error:", error);

        productGrid.innerHTML =
            "<p>Unable to load products. Please try again.</p>";
    }
}


// Display Products
function displayProducts(products) {

    if (products.length === 0) {
        productGrid.innerHTML = "<p>No products available.</p>";
        return;
    }

    productGrid.innerHTML = products.map(product => {

        const imageURL = getSafeImageURL(product.image_url);

        return `
            <div class="product-card">

                <div class="product-image">

                    ${
                        imageURL
                        ? `<img src="${imageURL}"
                                alt="${escapeHTML(product.product_name)}">`
                        : `<span>Veterinary Product</span>`
                    }

                </div>

                <div class="product-details">

                    <span class="product-category">
                        ${escapeHTML(product.category_name)}
                    </span>

                    <h3>${escapeHTML(product.product_name)}</h3>

                    <p class="product-stock">
                        ${Number(product.stock_quantity) > 0
                            ? "In Stock"
                            : "Out of Stock"}
                    </p>

                    <div class="product-bottom">

                        <span class="product-price">
                            ₹${Number(product.price).toFixed(2)}
                        </span>

                        <button class="add-cart-btn"
                            data-product-id="${Number(product.id)}"
                            ${Number(product.stock_quantity) <= 0 ? "disabled" : ""}>
                            Add to Cart
                        </button>

                    </div>

                </div>

            </div>
        `;
    }).join("");
}


// Category Filters
document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn")
            .forEach(btn => btn.classList.remove("active"));

        button.classList.add("active");

        const category = button.dataset.category;

        if (category === "all") {
            displayProducts(allProducts);
        } else {

            const filteredProducts = allProducts.filter(
                product => Number(product.category_id) === Number(category)
            );

            displayProducts(filteredProducts);
        }
    });
});


// Add Product to Cart
productGrid.addEventListener("click", function(event) {

    const button = event.target.closest(".add-cart-btn");

    if (!button) return;

    const productId = Number(button.dataset.productId);

    const selectedProduct = allProducts.find(
        product => Number(product.id) === productId
    );

    if (!selectedProduct) return;

    const currentQuantity = cart.filter(
        product => Number(product.id) === productId
    ).length;

    if (currentQuantity >= Number(selectedProduct.stock_quantity)) {
        alert("Sorry! Available stock limit reached.");
        return;
    }

    cart.push(selectedProduct);

    saveCart();
    renderCart();
    updateCartCount();

    showCartToast();
});


// Show Cart Notification
let toastTimer;

function showCartToast() {

    const toast = document.getElementById("cartToast");

    if (!toast) return;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


// Open Shopping Cart
const cartButton = document.querySelector(".cart-button");
const cartOverlay = document.getElementById("cartOverlay");
const closeCart = document.getElementById("closeCart");

cartButton.addEventListener("click", function() {
    cartOverlay.classList.add("active");
});


// Close Shopping Cart
closeCart.addEventListener("click", function() {
    cartOverlay.classList.remove("active");
});


// Close when clicking outside cart
cartOverlay.addEventListener("click", function(event) {

    if (event.target === cartOverlay) {
        cartOverlay.classList.remove("active");
    }
});


// Display Cart Items
function renderCart() {

    const cartItems = document.getElementById("cartItems");
    const cartTotal = document.getElementById("cartTotal");

    if (cart.length === 0) {

        cartItems.innerHTML = "<p>Your cart is empty.</p>";

        cartTotal.textContent = "₹0.00";

        return;
    }

    cartItems.innerHTML = cart.map((product, index) => `
        <div class="cart-item">

            <div>
                <h3>${escapeHTML(product.product_name)}</h3>

                <p>₹${Number(product.price).toFixed(2)}</p>
            </div>

            <button class="remove-cart-btn" data-index="${index}">
                Remove
            </button>

        </div>
    `).join("");


    const total = cart.reduce(
        (sum, product) => sum + Number(product.price),
        0
    );

    cartTotal.textContent = "₹" + total.toFixed(2);
}


// Remove Product from Cart
document.getElementById("cartItems").addEventListener(
    "click",
    function(event) {

        const button = event.target.closest(".remove-cart-btn");

        if (!button) return;

        const index = Number(button.dataset.index);

        if (!Number.isInteger(index) || index < 0 || index >= cart.length) {
            return;
        }

        cart.splice(index, 1);

        saveCart();

        updateCartCount();

        renderCart();
    }
);


// Initial Load
loadProducts();
