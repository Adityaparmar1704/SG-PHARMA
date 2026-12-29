
const API_URL = "http://localhost:5000/api/orders";


// Get Cart Data
function getCartData() {
    try {
        const savedCart = JSON.parse(
            localStorage.getItem("sgPharmaCart") || "[]"
        );

        return Array.isArray(savedCart) ? savedCart : [];

    } catch (error) {
        console.error("Cart Error:", error);
        return [];
    }
}

let cart = getCartData();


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


// Display Checkout Products
function displayCheckoutItems() {

    const checkoutItems = document.getElementById("checkoutItems");
    const checkoutTotal = document.getElementById("checkoutTotal");

    if (cart.length === 0) {

        checkoutItems.innerHTML = "<p>Your cart is empty.</p>";
        checkoutTotal.textContent = "₹0.00";

        return;
    }

    checkoutItems.innerHTML = cart.map(product => `
        <div class="checkout-item">

            <div>
                <h3>${escapeHTML(product.product_name)}</h3>
                <p>${escapeHTML(product.category_name)}</p>
            </div>

            <strong>
                ₹${Number(product.price).toFixed(2)}
            </strong>

        </div>
    `).join("");


    const total = cart.reduce(
        (sum, product) => sum + Number(product.price),
        0
    );

    checkoutTotal.textContent = "₹" + total.toFixed(2);
}


// Load Checkout Summary
displayCheckoutItems();


// Checkout Form Submission
const checkoutForm = document.getElementById("checkoutForm");

checkoutForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (cart.length === 0) {
        alert("Your cart is empty. Please add products first.");
        return;
    }


    // Prevent Duplicate Orders
    const submitButton = checkoutForm.querySelector(
        'button[type="submit"]'
    );

    if (submitButton.disabled) return;

    submitButton.disabled = true;

    const originalButtonText = submitButton.textContent;
    submitButton.textContent = "Placing Order...";


    try {

        // Customer Details
        const customer = {
            name: document.getElementById("customerName").value.trim(),
            phone: document.getElementById("customerPhone").value.trim(),
            email: document.getElementById("customerEmail").value.trim(),
            address: document.getElementById("customerAddress").value.trim(),
            city: document.getElementById("customerCity").value.trim(),
            pincode: document.getElementById("customerPincode").value.trim(),
            paymentMethod: document.getElementById("paymentMethod").value
        };


        // Basic Validation
        if (
            !customer.name ||
            !customer.phone ||
            !customer.address ||
            !customer.city ||
            !customer.pincode ||
            !customer.paymentMethod
        ) {
            alert("Please fill all required details.");
            return;
        }


        if (!/^[0-9]{10}$/.test(customer.phone)) {
            alert("Please enter a valid 10-digit phone number.");
            return;
        }


        if (!/^[0-9]{6}$/.test(customer.pincode)) {
            alert("Please enter a valid 6-digit pincode.");
            return;
        }


        // Group Same Products
        const productMap = {};

        cart.forEach(product => {

            const productId = Number(product.id);

            if (!Number.isInteger(productId) || productId <= 0) {
                throw new Error("Invalid product in cart.");
            }

            productMap[productId] =
                (productMap[productId] || 0) + 1;
        });


        const items = Object.entries(productMap).map(
            ([productId, quantity]) => ({
                product_id: Number(productId),
                quantity: quantity
            })
        );


        // Send Order to Backend
        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                ...customer,
                items: items
            })

        });


        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Order could not be placed.");
        }


        // Order Successful
        alert(
            "Order placed successfully! Order ID: " + data.orderId
        );


        // Clear Cart
        localStorage.removeItem("sgPharmaCart");

        cart = [];

        displayCheckoutItems();

        submitButton.textContent = "Order Placed";

        // Do not submit another order from this page
        submitButton.disabled = true;

        return;

    } catch (error) {

        console.error("Order Error:", error);

        alert(error.message || "Unable to place order. Please try again.");

    } finally {

        if (submitButton.textContent !== "Order Placed") {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
        }
    }

});
