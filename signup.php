<?php
require_once __DIR__ . "/helpers.php";

$body = getJsonBody();
$name = getField($body, "name");
$rawUsername = getField($body, "username");
$email = strtolower(getField($body, "email"));
$password = isset($body["password"]) ? (string) $body["password"] : "";
$goal = getField($body, "goal", "fat-loss");
$exp = getField($body, "experienceLevel", "beginner");
$age = isset($body["age"]) ? (int) $body["age"] : 0;
$weight = isset($body["weight"]) ? (float) $body["weight"] : 0;

if (strlen($name) < 2) {
    sendJson(["ok" => false, "error" => "Please enter your full name."], 400);
}
if (strlen($rawUsername) < 2) {
    sendJson(["ok" => false, "error" => "Please choose a username."], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJson(["ok" => false, "error" => "Please enter a valid email."], 400);
}
if (strlen($password) < 6) {
    sendJson(["ok" => false, "error" => "Password must be at least 6 characters."], 400);
}
if ($age < 10 || $age > 100) {
    sendJson(["ok" => false, "error" => "Please enter a valid age (10â€“100)."], 400);
}
if ($weight < 25 || $weight > 300) {
    sendJson(["ok" => false, "error" => "Please enter a valid weight in kg (25â€“300)."], 400);
}

$username = $rawUsername;
if ($username[0] !== "@") {
    $username = "@" . $rawUsername;
}

$check = $conn->prepare("SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = LOWER(?) LIMIT 1");
$check->bind_param("ss", $email, $username);
$check->execute();
$exists = $check->get_result()->fetch_assoc();
$check->close();

if ($exists) {
    sendJson(["ok" => false, "error" => "Email or username already registered. Try logging in."], 409);
}

$userId = makeId("client");
$hash = password_hash($password, PASSWORD_DEFAULT);
$bio = "New client coached by Personal Trainer Aliff Amjad.";
$role = "client";
$avatar = "";

$stmt = $conn->prepare(
    "INSERT INTO users (id, name, username, email, password, role, goal, experience_level, age, weight, bio, avatar_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
);
$stmt->bind_param("ssssssssidss", $userId, $name, $username, $email, $hash, $role, $goal, $exp, $age, $weight, $bio, $avatar);
if (!$stmt->execute()) {
    $stmt->close();
    sendJson(["ok" => false, "error" => "Could not create account."], 500);
}
$stmt->close();

$_SESSION["user_id"] = $userId;
sendJson(buildBootstrap($conn), 201);
