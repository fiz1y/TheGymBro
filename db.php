<?php
require_once __DIR__ . "/config.php";

try {
    $conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME, $DB_PORT);
    $conn->set_charset("utf8mb4");
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode([
        "ok" => false,
        "error" => "Cannot connect to MySQL. Start MySQL in XAMPP and import database.sql.",
    ]);
    exit;
}
