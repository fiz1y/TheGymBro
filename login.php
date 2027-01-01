<?php
require_once __DIR__ . "/helpers.php";

$body = getJsonBody();
$identifier = strtolower(getField($body, "identifier"));
$password = isset($body["password"]) ? (string) $body["password"] : "";

if ($identifier === "" || $password === "") {
    sendJson(["ok" => false, "error" => "Please enter your email/username and password."], 400);
}

$stmt = $conn->prepare("SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1");
$stmt->bind_param("ss", $identifier, $identifier);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$row || !password_verify($password, $row["password"])) {
    sendJson(["ok" => false, "error" => "Invalid credentials. Check your email/username and password."], 401);
}

session_regenerate_id(true);
$_SESSION["user_id"] = $row["id"];
sendJson(buildBootstrap($conn));
