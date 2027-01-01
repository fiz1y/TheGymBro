<?php
require_once __DIR__ . "/helpers.php";

$session = getSessionUser($conn);
if (!$session || $session["role"] !== "client") {
    sendJson(["ok" => false, "error" => "Please log in as a client."], 401);
}

$body = getJsonBody();
$planId = getField($body, "planId");
$exerciseId = getField($body, "exerciseId");
$completed = !empty($body["completed"]) ? 1 : 0;

$pStmt = $conn->prepare("SELECT target_client_id FROM plans WHERE id = ? LIMIT 1");
$pStmt->bind_param("s", $planId);
$pStmt->execute();
$planRow = $pStmt->get_result()->fetch_assoc();
$pStmt->close();

if (!$planRow) {
    sendJson(["ok" => false, "error" => "Plan not found."], 404);
}
if ($planRow["target_client_id"] !== $session["id"]) {
    sendJson(["ok" => false, "error" => "Not allowed to update this plan."], 403);
}

$stmt = $conn->prepare("UPDATE plan_exercises SET completed = ? WHERE id = ? AND plan_id = ?");
$stmt->bind_param("iss", $completed, $exerciseId, $planId);
$stmt->execute();
$stmt->close();

sendJson(buildBootstrap($conn));
