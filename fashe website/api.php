<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');

function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
    exit;
}

function cart_session_id(): string
{
    if (!isset($_SESSION['cart_session_id'])) {
        $_SESSION['cart_session_id'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['cart_session_id'];
}

try {
    $db = database();
} catch (Throwable $exception) {
    error_log('Fashe API database error: ' . $exception->getMessage());
    json_response(['error' => 'Database is temporarily unavailable.'], 503);
}

$action = $_GET['action'] ?? ($_POST['action'] ?? '');

if (!in_array($action, ['cart', 'add', 'update', 'remove', 'clear', 'contact', 'newsletter'], true)) {
    json_response(['error' => 'Invalid action.'], 400);
}

$sessionId = cart_session_id();
$userId = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;

function cart_rows(PDO $db, string $sessionId, ?int $userId): array
{
    $sql = 'SELECT ci.product_id, ci.quantity, p.name, p.price, p.image
            FROM cart_items ci
            JOIN products p ON p.id = ci.product_id
            WHERE ci.session_id = :session';
    $params = ['session' => $sessionId];

    if ($userId !== null) {
        $sql = 'SELECT ci.product_id, ci.quantity, p.name, p.price, p.image
                FROM cart_items ci
                JOIN products p ON p.id = ci.product_id
                WHERE ci.session_id = :session OR ci.user_id = :user';
        $params['user'] = $userId;
    }

    $statement = $db->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

if ($action === 'cart') {
    $items = cart_rows($db, $sessionId, $userId);
    $totalQuantity = 0;
    $subtotal = 0.0;
    $formatted = [];
    foreach ($items as $item) {
        $quantity = (int) $item['quantity'];
        $price = (float) $item['price'];
        $totalQuantity += $quantity;
        $subtotal += $price * $quantity;
        $formatted[] = [
            'product_id' => (int) $item['product_id'],
            'title' => $item['name'],
            'price' => $price,
            'img' => $item['image'],
            'qty' => $quantity,
        ];
    }
    json_response([
        'items' => $formatted,
        'count' => $totalQuantity,
        'subtotal' => $subtotal,
    ]);
}

if (in_array($action, ['add', 'update', 'remove'], true)) {
    $productInput = $_POST['product'] ?? ($_GET['product'] ?? '');
    $quantityInput = $_POST['quantity'] ?? 1;

    $product = null;
    $statement = null;
    if (is_numeric($productInput)) {
        $statement = $db->prepare('SELECT id, name, price, image, stock FROM products WHERE id = :id LIMIT 1');
        $statement->execute(['id' => (int) $productInput]);
    } else {
        $statement = $db->prepare('SELECT id, name, price, image, stock FROM products WHERE name = :name LIMIT 1');
        $statement->execute(['name' => trim((string) $productInput)]);
    }
    $product = $statement->fetch();

    if (!$product) {
        json_response(['error' => 'Product not found.'], 404);
    }

    $quantity = max(1, min(20, (int) $quantityInput));
    $productId = (int) $product['id'];

    if ($action === 'add') {
        $statement = $db->prepare(
            'INSERT INTO cart_items (session_id, user_id, product_id, quantity)
             VALUES (:session, :user, :product, :quantity)
             ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + :quantity_add, 20)'
        );
        $statement->execute([
            'session' => $sessionId,
            'user' => $userId,
            'product' => $productId,
            'quantity' => $quantity,
            'quantity_add' => $quantity,
        ]);
    } elseif ($action === 'update') {
        $statement = $db->prepare(
            'UPDATE cart_items SET quantity = :quantity
             WHERE session_id = :session AND product_id = :product'
        );
        $statement->execute([
            'quantity' => $quantity,
            'session' => $sessionId,
            'product' => $productId,
        ]);
    } else {
        $statement = $db->prepare(
            'DELETE FROM cart_items WHERE session_id = :session AND product_id = :product'
        );
        $statement->execute(['session' => $sessionId, 'product' => $productId]);
    }

    $items = cart_rows($db, $sessionId, $userId);
    $count = array_sum(array_map(static fn(array $item): int => (int) $item['quantity'], $items));
    json_response(['success' => true, 'count' => $count]);
}

if ($action === 'clear') {
    $statement = $db->prepare('DELETE FROM cart_items WHERE session_id = :session');
    $statement->execute(['session' => $sessionId]);
    json_response(['success' => true, 'count' => 0]);
}

if ($action === 'newsletter') {
    $emailInput = $_POST['email'] ?? '';
    $email = is_string($emailInput) ? filter_var(trim($emailInput), FILTER_VALIDATE_EMAIL) : false;
    if (!$email) {
        json_response(['error' => 'Enter a valid email address.'], 422);
    }
    try {
        $statement = $db->prepare('INSERT INTO newsletter_subscribers (email) VALUES (:email)');
        $statement->execute(['email' => $email]);
        json_response(['success' => true, 'message' => 'You are subscribed.']);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            json_response(['success' => true, 'message' => 'You are already subscribed.']);
        }
        throw $exception;
    }
}

if ($action === 'contact') {
    $name = is_string($_POST['name'] ?? null) ? trim((string) $_POST['name']) : '';
    $emailInput = $_POST['email'] ?? '';
    $email = is_string($emailInput) ? filter_var(trim($emailInput), FILTER_VALIDATE_EMAIL) : false;
    $subject = is_string($_POST['subject'] ?? null) ? trim((string) $_POST['subject']) : '';
    $message = is_string($_POST['message'] ?? null) ? trim((string) $_POST['message']) : '';

    if ($name === '' || $subject === '' || $message === '' || !$email) {
        json_response(['error' => 'Please complete all contact fields.'], 422);
    }

    $statement = $db->prepare(
        'INSERT INTO contact_messages (name, email, subject, message)
         VALUES (:name, :email, :subject, :message)'
    );
    $statement->execute([
        'name' => $name,
        'email' => $email,
        'subject' => $subject,
        'message' => $message,
    ]);
    json_response(['success' => true, 'message' => 'Your message has been sent.']);
}
