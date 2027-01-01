<?php
require_once __DIR__ . "/helpers.php";

$session = getSessionUser($conn);
if (!$session || $session["role"] !== "trainer") {
    sendJson(["ok" => false, "error" => "Only the personal trainer can create plans."], 403);
}

$body = getJsonBody();
$category = getField($body, "category", "Workout");
$targetClientId = getField($body, "targetClientId");
$title = getField($body, "title");
$rawExercises = isset($body["exercises"]) ? $body["exercises"] : [];

if ($targetClientId === "") {
    sendJson(["ok" => false, "error" => "Please choose a client."], 400);
}
if (strlen($title) < 3) {
    sendJson(["ok" => false, "error" => "Please add a short headline for the plan."], 400);
}
if (!is_array($rawExercises) || count($rawExercises) === 0) {
    sendJson(["ok" => false, "error" => "Please enter at least one exercise (one per line)."], 400);
}

$cStmt = $conn->prepare("SELECT name FROM users WHERE id = ? LIMIT 1");
$cStmt->bind_param("s", $targetClientId);
$cStmt->execute();
$cRow = $cStmt->get_result()->fetch_assoc();
$cStmt->close();

if (!$cRow) {
    sendJson(["ok" => false, "error" => "Selected client was not found."], 404);
}
$targetClientName = $cRow["name"];

$names = [];
foreach ($rawExercises as $item) {
    if (is_array($item)) {
        $name = getField($item, "name");
    } else {
        $name = trim((string) $item);
    }

    if ($name !== "") {
        $names[] = $name;
    }
}

if (count($names) === 0) {
    sendJson(["ok" => false, "error" => "Please enter at least one exercise (one per line)."], 400);
}

$planId = makeId("plan");

$stmt = $conn->prepare(
    "INSERT INTO plans (id, category, target_client_id, target_client_name, title)
     VALUES (?, ?, ?, ?, ?)"
);
$stmt->bind_param("sssss", $planId, $category, $targetClientId, $targetClientName, $title);
if (!$stmt->execute()) {
    $stmt->close();
    sendJson(["ok" => false, "error" => "Could not save plan."], 500);
}
$stmt->close();

$exStmt = $conn->prepare("INSERT INTO plan_exercises (id, plan_id, name, completed, sort_order) VALUES (?, ?, ?, 0, ?)");
$order = 1;
foreach ($names as $exName) {
    $exId = $planId . "-ex-" . $order;
    $exStmt->bind_param("sssi", $exId, $planId, $exName, $order);
    $exStmt->execute();
    $order = $order + 1;
}
$exStmt->close();

sendJson(buildBootstrap($conn), 201);
