
const express = require("express");
const router = express.Router();

const db = require("../config/db");
const verifyAdmin = require("../middleware/authMiddleware");
router.use(verifyAdmin);
// Get All Orders
router.get("/orders", async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT
                orders.*,
                order_items.product_id,
                order_items.quantity,
                order_items.price,
                products.product_name
            FROM orders
            LEFT JOIN order_items
                ON orders.id = order_items.order_id
            LEFT JOIN products
                ON order_items.product_id = products.id
            ORDER BY orders.created_at DESC
        `);

        const orderMap = {};

        orders.forEach(row => {
            if (!orderMap[row.id]) {
                orderMap[row.id] = {
                    id: row.id,
                    customer_name: row.customer_name,
                    phone: row.phone,
                    email: row.email,
                    address: row.address,
                    city: row.city,
                    pincode: row.pincode,
                    total_amount: row.total_amount,
                    payment_method: row.payment_method,
                    order_status: row.order_status,
                    created_at: row.created_at,
                    items: []
                };
            }

            if (row.product_id) {
                orderMap[row.id].items.push({
                    product_id: row.product_id,
                    product_name: row.product_name,
                    quantity: row.quantity,
                    price: row.price
                });
            }
        });

        res.json({
            success: true,
            orders: Object.values(orderMap)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch orders"
        });
    }
});

// Update Order Status
router.patch("/orders/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const [result] = await db.query(
            "UPDATE orders SET order_status = ? WHERE id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.json({
            success: true,
            message: "Order status updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to update order status"
        });
    }
});
module.exports = router;
