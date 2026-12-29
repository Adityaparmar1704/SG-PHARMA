
const express = require("express");
const router = express.Router();

const db = require("../config/db");
const verifyAdmin = require("../middleware/authMiddleware");

// 1. Get All Products (Public)
router.get("/", async (req, res) => {
    try {
        const [products] = await db.query(`
            SELECT
                products.*,
                categories.category_name
            FROM products
            JOIN categories
            ON products.category_id = categories.id
            ORDER BY products.id DESC
        `);

        res.json({
            success: true,
            products: products
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch products"
        });
    }
});


// 2. Get Single Product By ID (Public)
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [products] = await db.query(
            `SELECT products.*, categories.category_name
             FROM products
             JOIN categories ON products.category_id = categories.id
             WHERE products.id = ?`,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.json({
            success: true,
            product: products[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch product"
        });
    }
});


// 3. Add New Product (Admin Only)
router.post("/", verifyAdmin, async (req, res) => {
    try {
        const {
            category_id,
            product_name,
            description,
            price,
            stock_quantity,
            image_url
        } = req.body;

        if (!category_id || !product_name || price == null) {
            return res.status(400).json({
                success: false,
                message: "Required fields are missing"
            });
        }

        const [result] = await db.query(
            `INSERT INTO products
            (category_id, product_name, description, price, stock_quantity, image_url)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                category_id,
                product_name,
                description || "",
                price,
                stock_quantity || 0,
                image_url || ""
            ]
        );

        res.status(201).json({
            success: true,
            message: "Product added successfully",
            productId: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to add product"
        });
    }
});


// 4. Update Existing Product (Admin Only)
router.put("/:id", verifyAdmin, async (req, res) => {
    try {
        const {
            category_id,
            product_name,
            description,
            price,
            stock_quantity,
            image_url
        } = req.body;

        const { id } = req.params;

        if (!category_id || !product_name || price == null) {
            return res.status(400).json({
                success: false,
                message: "Required fields are missing"
            });
        }

        const [result] = await db.query(
            `UPDATE products
             SET category_id = ?,
                 product_name = ?,
                 description = ?,
                 price = ?,
                 stock_quantity = ?,
                 image_url = ?
             WHERE id = ?`,
            [
                category_id,
                product_name,
                description || "",
                price,
                stock_quantity || 0,
                image_url || "",
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.json({
            success: true,
            message: "Product updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to update product"
        });
    }
});


// 5. Delete Product (Admin Only)
router.delete("/:id", verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "DELETE FROM products WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.json({
            success: true,
            message: "Product deleted successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to delete product"
        });
    }
});

module.exports = router;
