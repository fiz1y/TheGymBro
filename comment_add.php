<?php
require_once __DIR__ . "/helpers.php";

$session = getSessionUser($conn);
if (!$session) {
    sendJson(["ok" => false, "error" => "Please log in first."], 401);
}

$body = getJsonBody();
$targetId = getField($body, "targetId");
$text = getField($body, "text");

if ($targetId === "" || $text === "") {
    sendJson(["ok" => false, "error" => "Comment cannot be empty."], 400);
}

if ($session["role"] === "client") {
    $pStmt = $conn->prepare("SELECT target_client_id FROM plans WHERE id = ? LIMIT 1");
    $pStmt->bind_param("s", $targetId);
    $pStmt->execute();
    $planRow = $pStmt->get_result()->fetch_assoc();
    $pStmt->close();

    if (!$planRow || $planRow["target_client_id"] !== $session["id"]) {
        sendJson(["ok" => false, "error" => "Not allowed to comment on this plan."], 403);
    }
}

$commentId = makeId("plan-comment");

$stmt = $conn->prepare(
    "INSERT INTO comments (id, target_type, target_id, author_id, author_name, author_role, text)
     VALUES (?, 'plan', ?, ?, ?, ?, ?)"
);
$stmt->bind_param(
    "ssssss",
    $commentId,
    $targetId,
    $session["id"],
    $session["name"],
    $session["role"],
    $text
);
$stmt->execute();
$stmt->close();

sendJson(buildBootstrap($conn), 201);
