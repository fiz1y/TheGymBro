<?php
require_once __DIR__ . "/helpers.php";

$session = getSessionUser($conn);
if (!$session || $session["role"] !== "trainer") {
    sendJson(["ok" => false, "error" => "Only the personal trainer can delete plans."], 403);
}

$body = getJsonBody();
$planId = getField($body, "planId");
if ($planId === "") {
    sendJson(["ok" => false, "error" => "Missing planId."], 400);
}

$stmt = $conn->prepare("DELETE FROM plans WHERE id = ?");
$stmt->bind_param("s", $planId);
$stmt->execute();
$stmt->close();

$cStmt = $conn->prepare("DELETE FROM comments WHERE target_type = 'plan' AND target_id = ?");
$cStmt->bind_param("s", $planId);
$cStmt->execute();
$cStmt->close();

sendJson(buildBootstrap($conn));
