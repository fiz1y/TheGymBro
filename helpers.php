<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

require_once __DIR__ . "/db.php";

function sendJson($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $raw = file_get_contents("php://input");
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return [];
    }
    return $decoded;
}

function getField($array, $key, $default = "") {
    if (isset($array[$key])) {
        return trim((string) $array[$key]);
    }
    return $default;
}

function makeId($prefix) {
    return $prefix . "-" . round(microtime(true) * 1000);
}

function formatUserRow($row, $includePrivate = false) {
    $user = [
        "id" => $row["id"],
        "name" => $row["name"],
        "username" => $row["username"],
        "role" => $row["role"],
        "goal" => $row["goal"],
        "avatarUrl" => "",
    ];

    if ($row["avatar_url"] !== null) {
        $user["avatarUrl"] = $row["avatar_url"];
    }

    if ($includePrivate) {
        $user["email"] = $row["email"];
        $user["experienceLevel"] = $row["experience_level"] ? $row["experience_level"] : "";
        $user["age"] = $row["age"] !== null ? (int) $row["age"] : null;
        $user["weight"] = $row["weight"] !== null ? (float) $row["weight"] : null;
        $user["bio"] = $row["bio"] ? $row["bio"] : "";
    }

    return $user;
}

function getSessionUser($conn) {
    if (!isset($_SESSION["user_id"])) {
        return null;
    }

    $userId = $_SESSION["user_id"];
    $stmt = $conn->prepare("SELECT * FROM users WHERE id = ? LIMIT 1");
    $stmt->bind_param("s", $userId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$row) {
        unset($_SESSION["user_id"]);
        return null;
    }

    return formatUserRow($row, true);
}

function fetchUsers($conn, $session) {
    $result = $conn->query("SELECT * FROM users ORDER BY created_at ASC");
    $users = [];

    while ($row = $result->fetch_assoc()) {
        $isTrainer = $session && $session["role"] === "trainer";
        $isSelf = $session && $session["id"] === $row["id"];
        $users[] = formatUserRow($row, $isTrainer || $isSelf);
    }

    return $users;
}

function fetchCommentsForPlan($conn, $planId) {
    $stmt = $conn->prepare("SELECT * FROM comments WHERE target_type = 'plan' AND target_id = ? ORDER BY created_at ASC, id ASC");
    $stmt->bind_param("s", $planId);
    $stmt->execute();
    $result = $stmt->get_result();

    $comments = [];
    while ($row = $result->fetch_assoc()) {
        $comments[] = [
            "id" => $row["id"],
            "authorId" => $row["author_id"],
            "authorName" => $row["author_name"],
            "authorRole" => $row["author_role"],
            "text" => $row["text"],
        ];
    }

    $stmt->close();
    return $comments;
}

function fetchExercisesForPlan($conn, $planId) {
    $stmt = $conn->prepare("SELECT * FROM plan_exercises WHERE plan_id = ? ORDER BY sort_order ASC, id ASC");
    $stmt->bind_param("s", $planId);
    $stmt->execute();
    $result = $stmt->get_result();

    $exercises = [];
    while ($row = $result->fetch_assoc()) {
        $exercises[] = [
            "id" => $row["id"],
            "name" => $row["name"],
            "completed" => (bool) $row["completed"],
        ];
    }

    $stmt->close();
    return $exercises;
}

function fetchPlans($conn, $session) {
    if (!$session) {
        return [];
    }

    if ($session["role"] === "trainer") {
        $result = $conn->query("SELECT * FROM plans ORDER BY created_at DESC, id DESC");
    } else {
        $stmt = $conn->prepare(
            "SELECT * FROM plans
             WHERE target_client_id = ? OR target_client_name = ?
             ORDER BY created_at DESC, id DESC"
        );
        $stmt->bind_param("ss", $session["id"], $session["name"]);
        $stmt->execute();
        $result = $stmt->get_result();
    }

    $plans = [];
    while ($row = $result->fetch_assoc()) {
        $planId = $row["id"];
        $plans[] = [
            "id" => $planId,
            "category" => $row["category"],
            "targetClientId" => $row["target_client_id"],
            "targetClientName" => $row["target_client_name"],
            "title" => $row["title"],
            "exercises" => fetchExercisesForPlan($conn, $planId),
            "comments" => fetchCommentsForPlan($conn, $planId),
        ];
    }

    if (isset($stmt)) {
        $stmt->close();
    }

    return $plans;
}

function buildBootstrap($conn) {
    $session = getSessionUser($conn);
    return [
        "ok" => true,
        "session" => $session,
        "users" => fetchUsers($conn, $session),
        "plans" => fetchPlans($conn, $session),
    ];
}
