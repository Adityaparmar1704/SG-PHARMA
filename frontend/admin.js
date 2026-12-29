
const adminToken = sessionStorage.getItem("adminToken");

if (!adminToken) {
    window.location.href = "admin-login.html";
    throw new Error("Admin login required");
}

let monthlySalesChart = null;

const API_URL = "http://localhost:5000/api/admin/orders";

let allAdminOrders = [];


// Logout
function logoutAdmin() {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminUsername");

    window.location.href = "admin-login.html";
}


// Handle Unauthorized Access
function handleUnauthorized(response) {
    if (response.status === 401 || response.status === 403) {
        logoutAdmin();
        return true;
    }

    return false;
}


// Secure HTML Output
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// Get Date Key
function getOrderDateKey(dateValue) {
    if (!dateValue) return "";

    const date = new Date(
        String(dateValue).replace(" ", "T")
    );

    if (isNaN(date.getTime())) return "";

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}


// Monthly Sales Chart
function updateMonthlySalesChart(orders) {

    const yearSelect = document.getElementById("salesYear");
    const currentYear = new Date().getFullYear();

    if (yearSelect.options.length === 0) {

        const years = new Set([currentYear]);

        orders.forEach(order => {
            const date = new Date(
                String(order.created_at || "").replace(" ", "T")
            );

            if (!isNaN(date.getTime())) {
                years.add(date.getFullYear());
            }
        });

        [...years].sort((a, b) => b - a).forEach(year => {
            const option = document.createElement("option");

            option.value = year;
            option.textContent = year;

            yearSelect.appendChild(option);
        });

        yearSelect.value = currentYear;
    }

    const selectedYear = Number(yearSelect.value);

    const monthlyTotals = Array(12).fill(0);

    orders.forEach(order => {

        const date = new Date(
            String(order.created_at || "").replace(" ", "T")
        );

        if (
            !isNaN(date.getTime()) &&
            date.getFullYear() === selectedYear
        ) {
            monthlyTotals[date.getMonth()] +=
                Number(order.total_amount);
        }
    });

    const ctx = document.getElementById("monthlySalesChart");

    if (monthlySalesChart) {
        monthlySalesChart.destroy();
    }

    monthlySalesChart = new Chart(ctx, {
        type: "bar",

        data: {
            labels: [
                "Jan", "Feb", "Mar", "Apr",
                "May", "Jun", "Jul", "Aug",
                "Sep", "Oct", "Nov", "Dec"
            ],

            datasets: [{
                label: "Monthly Sales (₹)",
                data: monthlyTotals,
                backgroundColor: "#176b45",
                borderRadius: 7,
                maxBarThickness: 45
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}


// Load Admin Orders
async function loadAdminOrders() {
    try {

        const response = await fetch(API_URL, {
            headers: {
                "Authorization": `Bearer ${adminToken}`
            }
        });

        if (handleUnauthorized(response)) return;

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Orders could not be loaded");
        }

        const orders = data.orders || [];

        allAdminOrders = orders;

        document.getElementById("totalOrders").textContent =
            orders.length;

        const pending = orders.filter(
            order => order.order_status === "Pending"
        );

        document.getElementById("pendingOrders").textContent =
            pending.length;

        const validSalesOrders = orders.filter(
            order => order.order_status !== "Cancelled"
        );

        updateMonthlySalesChart(validSalesOrders);

        const totalSales = validSalesOrders.reduce(
            (sum, order) => sum + Number(order.total_amount),
            0
        );

        document.getElementById("totalSales").textContent =
            "₹" + totalSales.toFixed(2);


        // Sales Report
        const now = new Date();

        const todayKey =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        const currentMonthKey =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        const todayOrdersList = validSalesOrders.filter(order =>
            getOrderDateKey(order.created_at) === todayKey
        );

        const monthlyOrdersList = validSalesOrders.filter(order =>
            getOrderDateKey(order.created_at).startsWith(currentMonthKey)
        );

        const todaySales = todayOrdersList.reduce(
            (sum, order) => sum + Number(order.total_amount),
            0
        );

        const monthlySales = monthlyOrdersList.reduce(
            (sum, order) => sum + Number(order.total_amount),
            0
        );

        document.getElementById("todaySales").textContent =
            "₹" + todaySales.toFixed(2);

        document.getElementById("monthlySales").textContent =
            "₹" + monthlySales.toFixed(2);

        document.getElementById("todayOrders").textContent =
            todayOrdersList.length;

        document.getElementById("monthlyOrders").textContent =
            monthlyOrdersList.length;


        // Total Products
        try {

            const productResponse = await fetch(
                "http://localhost:5000/api/products"
            );

            const productData = await productResponse.json();

            if (!productResponse.ok || !productData.success) {
                throw new Error("Products could not be loaded");
            }

            document.getElementById("totalProducts").textContent =
                productData.products.length;

        } catch (error) {

            console.error("Product Count Error:", error);

            document.getElementById("totalProducts").textContent = "—";
        }

        displayAdminOrders(orders);

    } catch (error) {

        console.error("Admin Error:", error);

        document.getElementById("ordersContainer").innerHTML =
            "<p>Unable to load orders. Please try again.</p>";
    }
}


// Search, Status and Date Filter
function filterAdminOrders() {

    const searchValue = document.getElementById("searchOrder")
        .value.toLowerCase().trim();

    const statusValue =
        document.getElementById("filterOrderStatus").value;

    const dateValue =
        document.getElementById("filterOrderDate").value;

    const filteredOrders = allAdminOrders.filter(order => {

        const customerName =
            String(order.customer_name || "").toLowerCase();

        const matchesSearch =
            String(order.id).includes(searchValue) ||
            customerName.includes(searchValue);

        const matchesStatus =
            statusValue === "All" ||
            order.order_status === statusValue;

        const orderDate = getOrderDateKey(order.created_at);

        const matchesDate =
            !dateValue || orderDate === dateValue;

        return matchesSearch && matchesStatus && matchesDate;
    });

    displayAdminOrders(filteredOrders);
}


// Display Orders
function displayAdminOrders(orders) {

    const container = document.getElementById("ordersContainer");

    if (orders.length === 0) {
        container.innerHTML = "<p>No matching orders found.</p>";
        return;
    }

    container.innerHTML = orders.map(order => {

        const statusClass = escapeHTML(
            String(order.order_status || "").toLowerCase()
        );

        const items = Array.isArray(order.items) ? order.items : [];

        return `
            <div class="admin-order-card">

                <div class="order-card-header">
                    <h3>Order #${escapeHTML(order.id)}</h3>

                    <span class="order-status-badge ${statusClass}">
                        ${escapeHTML(order.order_status)}
                    </span>
                </div>

                <div class="order-customer-details">

                    <p><strong>Customer:</strong> ${escapeHTML(order.customer_name)}</p>

                    <p><strong>Phone:</strong> ${escapeHTML(order.phone)}</p>

                    <p><strong>Payment:</strong> ${escapeHTML(order.payment_method)}</p>

                    <p><strong>Total:</strong> ₹${Number(order.total_amount).toFixed(2)}</p>

                    <p><strong>City:</strong> ${escapeHTML(order.city || "Not available")}</p>

                    <p><strong>Pincode:</strong> ${escapeHTML(order.pincode || "Not available")}</p>

                    <p class="order-address">
                        <strong>Delivery Address:</strong>
                        ${escapeHTML(order.address || "Not available")}
                    </p>

                </div>

                <div class="order-status-control">

                    <label>Update Order Status</label>

                    <select onchange="updateOrderStatus(${Number(order.id)}, this.value)">

                        <option value="Pending" ${order.order_status === "Pending" ? "selected" : ""}>Pending</option>

                        <option value="Processing" ${order.order_status === "Processing" ? "selected" : ""}>Processing</option>

                        <option value="Shipped" ${order.order_status === "Shipped" ? "selected" : ""}>Shipped</option>

                        <option value="Delivered" ${order.order_status === "Delivered" ? "selected" : ""}>Delivered</option>

                        <option value="Cancelled" ${order.order_status === "Cancelled" ? "selected" : ""}>Cancelled</option>

                    </select>

                </div>

                <div class="order-products">

                    <h4>Ordered Products</h4>

                    ${items.map(item => `
                        <p>
                            ${escapeHTML(item.product_name)}
                            × ${escapeHTML(item.quantity)}
                            — ₹${Number(item.price).toFixed(2)}
                        </p>
                    `).join("")}

                </div>

            </div>
        `;

    }).join("");
}


// Update Order Status
async function updateOrderStatus(orderId, status) {

    try {

        const response = await fetch(
            `http://localhost:5000/api/admin/orders/${orderId}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },

                body: JSON.stringify({ status: status })
            }
        );

        if (handleUnauthorized(response)) return;

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Status update failed");
        }

        alert("Order status updated successfully!");

        await loadAdminOrders();

        filterAdminOrders();

    } catch (error) {

        console.error(error);

        alert("Unable to update order status.");
    }
}


// Event Listeners
document.getElementById("searchOrder").addEventListener(
    "input",
    filterAdminOrders
);

document.getElementById("filterOrderStatus").addEventListener(
    "change",
    filterAdminOrders
);

document.getElementById("filterOrderDate").addEventListener(
    "change",
    filterAdminOrders
);

document.getElementById("salesYear").addEventListener("change", () => {

    const validSalesOrders = allAdminOrders.filter(
        order => order.order_status !== "Cancelled"
    );

    updateMonthlySalesChart(validSalesOrders);
});


// Logout Button
const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", logoutAdmin);
}


// Initial Load
loadAdminOrders();
