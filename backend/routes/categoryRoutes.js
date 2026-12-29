const express = require("express");
const router = express.Router();

const db = require("../config/db");

// Get All Categories
router.get("/", async (req, res) => {
    try {
        const [categories] = await db.query(
            "SELECT * FROM categories ORDER BY id"
        );

        res.json({
            success: true,
            categories: categories
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch categories"
        });
    }
});

module.exports = router;