
const express = require("express");
const router = express.Router();

const db = require("../config/db");

// Create New Order
router.post("/", async (req, res) => {

    const {
        name,
        phone,
        email,
        address,
        city,
        pincode,
        paymentMethod,
        items
    } = req.body;

    // Validate Customer Details
    if (
        typeof name !== "string" || !name.trim() ||
        typeof phone !== "string" || !/^[0-9]{10}$/.test(phone.trim()) ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof address !== "string" || !address.trim() ||
        typeof city !== "string" || !city.trim() ||
        typeof pincode !== "string" || !/^[0-9]{6}$/.test(pincode.trim()) ||
        !Array.isArray(items) || items.length === 0 ||
        items.length > 50
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid customer and order details."
        });
    }

    // COD Only Until Payment Gateway Integration
    if (paymentMethod !== "COD") {
        return res.status(400).json({
            success: false,
            message: "Currently only Cash on Delivery is available."
        });
    }

    let connection;
    let transactionStarted = false;

    try {

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Combine Duplicate Product IDs
        const productQuantities = new Map();

        for (const item of items) {

            const productId = Number(item.product_id);
            const quantity = Number(item.quantity);

            if (
                !Number.isSafeInteger(productId) ||
                !Number.isSafeInteger(quantity) ||
                productId <= 0 ||
                quantity <= 0 ||
                quantity > 100
            ) {
                throw new Error("Invalid product or quantity.");
            }

            const existingQuantity =
                productQuantities.get(productId) || 0;

            const newQuantity = existingQuantity + quantity;

            if (newQuantity > 100) {
                throw new Error("Maximum quantity limit exceeded.");
            }

            productQuantities.set(productId, newQuantity);
        }

        let totalAmount = 0;
        const orderProducts = [];

        // Verify Products and Stock
        for (const [productId, quantity] of productQuantities) {

            const [products] = await connection.query(
                `SELECT id, price, stock_quantity
                 FROM products
                 WHERE id = ?
                 FOR UPDATE`,
                [productId]
            );

            if (products.length === 0) {
                throw new Error("A selected product was not found.");
            }

            const product = products[0];

            if (Number(product.stock_quantity) < quantity) {
                throw new Error(
                    "Insufficient stock for product ID " + productId
                );
            }

            const price = Number(product.price);

            if (!Number.isFinite(price) || price < 0) {
                throw new Error("Invalid product price.");
            }

            totalAmount += price * quantity;

            orderProducts.push({
                productId,
                quantity,
                price
            });
        }

        // Save Customer Order
        const [orderResult] = await connection.query(
            `INSERT INTO orders
            (customer_name, phone, email, address, city,
             pincode, total_amount, payment_method)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name.trim(),
                phone.trim(),
                email.trim(),
                address.trim(),
                city.trim(),
                pincode.trim(),
                totalAmount,
                "COD"
            ]
        );

        const orderId = orderResult.insertId;

        // Save Order Items and Update Stock
        for (const item of orderProducts) {

            await connection.query(
                `INSERT INTO order_items
                (order_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)`,
                [
                    orderId,
                    item.productId,
                    item.quantity,
                    item.price
                ]
            );

            const [updateResult] = await connection.query(
                `UPDATE products
                 SET stock_quantity = stock_quantity - ?
                 WHERE id = ? AND stock_quantity >= ?`,
                [
                    item.quantity,
                    item.productId,
                    item.quantity
                ]
            );

            if (updateResult.affectedRows !== 1) {
                throw new Error("Product stock is no longer available.");
            }
        }

        // Complete Transaction
        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            orderId: orderId,
            totalAmount: totalAmount
        });

    } catch (error) {

        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Order Error:", error);

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to place order."
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
