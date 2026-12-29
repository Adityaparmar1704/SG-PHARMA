
const db = require("./config/db");
const bcrypt = require("bcryptjs");

async function createAdmin() {
    try {
        const username = process.env.ADMIN_USERNAME;
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !password) {
            throw new Error("Admin username and password are required");
        }

        if (password.length < 12) {
            throw new Error("Password must contain at least 12 characters");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await db.query(
            "INSERT INTO admins (username, password) VALUES (?, ?)",
            [username, hashedPassword]
        );

        console.log("Admin account created successfully!");

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await db.end();
    }
}

createAdmin();
