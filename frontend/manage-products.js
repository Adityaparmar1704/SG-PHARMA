
const API_URL = "http://localhost:5000/api/products";

const adminToken = sessionStorage.getItem("adminToken");

if (!adminToken) {
    window.location.href = "admin-login.html";
    throw new Error("Admin login required");
}

let editingProductId = null;


// Authorization Headers
function getAuthHeaders() {
    return {
        "Authorization": `Bearer ${adminToken}`
    };
}


// Handle Unauthorized Access
function handleUnauthorized(response) {
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUsername");
        window.location.href = "admin-login.html";
        return true;
    }

    return false;
}


// Add / Update Product
document.getElementById("productForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const productData = {
        product_name: document.getElementById("productName").value.trim(),
        category_id: Number(document.getElementById("productCategory").value),
        description: document.getElementById("productDescription").value.trim(),
        price: Number(document.getElementById("productPrice").value),
        stock_quantity: Number(document.getElementById("productStock").value),
        image_url: document.getElementById("productImage").value.trim()
    };

    try {
        const response = await fetch(
            editingProductId
                ? `${API_URL}/${editingProductId}`
                : API_URL,
            {
                method: editingProductId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders()
                },
                body: JSON.stringify(productData)
            }
        );

        if (handleUnauthorized(response)) return;

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Operation failed");
        }

        alert(
            editingProductId
                ? "Product updated successfully!"
                : "Product added successfully!"
        );

        resetProductForm();
        loadProducts();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});


// Load All Products (Public API)
async function loadProducts() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Products could not be loaded");
        }

        displayProducts(data.products);

    } catch (error) {
        console.error(error);

        document.getElementById("manageProductsContainer").innerHTML =
            "<p>Unable to load products.</p>";
    }
}


// Display Products
function displayProducts(products) {
    const container = document.getElementById("manageProductsContainer");

    if (products.length === 0) {
        container.innerHTML = "<p>No products available.</p>";
        return;
    }

    container.innerHTML = products.map(product => `
        <div class="admin-order-card manage-product-card">

            <div class="manage-product-image">
                ${product.image_url
                    ? `<img src="${escapeHTML(product.image_url)}"
                            alt="${escapeHTML(product.product_name)}"
                            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                       <span style="display:none;">SG PHARMA</span>`
                    : `<span>SG PHARMA</span>`
                }
            </div>

            <h3>${escapeHTML(product.product_name)}</h3>

            <p>Category: ${escapeHTML(product.category_name)}</p>
            <p>Price: ₹${Number(product.price).toFixed(2)}</p>
            <p>Stock: ${product.stock_quantity}</p>

            <button type="button" onclick="editProduct(${product.id})">
                Edit Product
            </button>

            <button type="button" onclick="deleteProduct(${product.id})">
                Delete Product
            </button>

        </div>
    `).join("");
}


// Edit Product
async function editProduct(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);

        if (handleUnauthorized(response)) return;

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Product could not be loaded");
        }

        const product = data.product;

        editingProductId = id;

        document.getElementById("productName").value = product.product_name;
        document.getElementById("productCategory").value = product.category_id;
        document.getElementById("productDescription").value = product.description || "";
        document.getElementById("productPrice").value = product.price;
        document.getElementById("productStock").value = product.stock_quantity;
        document.getElementById("productImage").value = product.image_url || "";

        document.querySelector(".admin-orders-heading h2").textContent =
            "Edit Product";

        document.querySelector("#productForm button[type='submit']").textContent =
            "Update Product";

        document.getElementById("productForm").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// Reset Product Form
function resetProductForm() {
    editingProductId = null;

    document.getElementById("productForm").reset();

    document.querySelector(".admin-orders-heading h2").textContent =
        "Add New Product";

    document.querySelector("#productForm button[type='submit']").textContent =
        "Add Product";
}


// Delete Product
async function deleteProduct(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });

        if (handleUnauthorized(response)) return;

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Product could not be deleted");
        }

        alert("Product deleted successfully!");

        loadProducts();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// Basic HTML Escaping
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// Initial Load
loadProducts();

// Logout
document.getElementById("logoutBtn")?.addEventListener("click", function() {

    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminUsername");

    window.location.href = "admin-login.html";

});