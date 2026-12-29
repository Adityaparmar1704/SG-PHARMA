const API_URL = "http://localhost:5000/api/auth/login";

document.getElementById("adminLoginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");
    const button = document.getElementById("loginButton");

    try {
        button.disabled = true;
        button.textContent = "Logging in...";
        message.textContent = "";

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Login failed");
        }

        sessionStorage.setItem("adminToken", data.token);
        sessionStorage.setItem("adminUsername", data.username);

        message.style.color = "green";
        message.textContent = "Login successful!";

        window.location.href = "admin.html";

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Login to Dashboard";
    }
});