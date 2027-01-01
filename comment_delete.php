<?php
require_once __DIR__ . "/helpers.php";

$session = getSessionUser($conn);
if (!$session) {
    sendJson(["ok" => false, "error" => "Please log in first."], 401);
}

$body = getJsonBody();
$commentId = getField($body, "commentId");
if ($commentId === "") {
    sendJson(["ok" => false, "error" => "Missing commentId."], 400);
}

$stmt = $conn->prepare("DELETE FROM comments WHERE id = ? AND author_id = ?");
$stmt->bind_param("ss", $commentId, $session["id"]);
$stmt->execute();
$stmt->close();

sendJson(buildBootstrap($conn));
