<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$error = '';
$orderId = null;
$jazzCashForm = null;

function checkout_cart(PDO $db, string $sessionId, ?int $userId): array
{
    $sql = 'SELECT ci.product_id, ci.quantity, p.name, p.price
            FROM cart_items ci JOIN products p ON p.id = ci.product_id
            WHERE ci.session_id = :session';
    $params = ['session' => $sessionId];
    if ($userId !== null) {
        $sql .= ' OR ci.user_id = :user';
        $params['user'] = $userId;
    }
    $statement = $db->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

try {
    $db = database();
    $sessionId = $_SESSION['cart_session_id'] ?? bin2hex(random_bytes(16));
    $_SESSION['cart_session_id'] = $sessionId;
    $userId = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!valid_csrf_token($_POST['csrf_token'] ?? null)) {
            $error = 'Your session expired. Please reload the page and try again.';
        } else {
            $name = trim((string) ($_POST['name'] ?? ''));
            $emailInput = $_POST['email'] ?? '';
            $email = is_string($emailInput) ? filter_var(trim($emailInput), FILTER_VALIDATE_EMAIL) : false;
            $phone = trim((string) ($_POST['phone'] ?? ''));
            $address = trim((string) ($_POST['address'] ?? ''));
            $city = trim((string) ($_POST['city'] ?? ''));
            $postalCode = trim((string) ($_POST['postal_code'] ?? ''));
            $paymentMethod = ($_POST['payment_method'] ?? 'cod') === 'jazzcash' ? 'jazzcash' : 'cod';
            $cart = checkout_cart($db, $sessionId, $userId);

            if (!$cart) {
                $error = 'Your shopping bag is empty.';
            } elseif ($name === '' || !$email || $phone === '' || $address === '' || $city === '' || $postalCode === '') {
                $error = 'Please complete every checkout field.';
            } else {
                $total = 0.0;
                foreach ($cart as $item) {
                    $total += (float) $item['price'] * (int) $item['quantity'];
                }

                $db->beginTransaction();
                $statement = $db->prepare(
                    'INSERT INTO orders (user_id, customer_name, customer_email, phone, address, city, postal_code, total, status, payment_method, payment_status)
                     VALUES (:user, :name, :email, :phone, :address, :city, :postal_code, :total, :status, :payment_method, :payment_status)'
                );
                $statement->execute([
                    'user' => $userId,
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'address' => $address,
                    'city' => $city,
                    'postal_code' => $postalCode,
                    'total' => $total,
                    'status' => $paymentMethod === 'jazzcash' ? 'awaiting_payment' : 'placed',
                    'payment_method' => $paymentMethod,
                    'payment_status' => $paymentMethod === 'jazzcash' ? 'pending' : 'cod',
                ]);
                $orderId = (int) $db->lastInsertId();

                $itemStatement = $db->prepare(
                    'INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
                     VALUES (:order, :product, :name, :price, :quantity)'
                );
                foreach ($cart as $item) {
                    $itemStatement->execute([
                        'order' => $orderId,
                        'product' => (int) $item['product_id'],
                        'name' => $item['name'],
                        'price' => (float) $item['price'],
                        'quantity' => (int) $item['quantity'],
                    ]);
                }
                $db->prepare('DELETE FROM cart_items WHERE session_id = :session')->execute(['session' => $sessionId]);
                $db->commit();

                if ($paymentMethod === 'jazzcash') {
                    $merchantId = getenv('JAZZCASH_MERCHANT_ID');
                    $password = getenv('JAZZCASH_PASSWORD');
                    $integritySalt = getenv('JAZZCASH_INTEGRITY_SALT');
                    $gatewayUrl = getenv('JAZZCASH_GATEWAY_URL')
                        ?: 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';

                    if (!$merchantId || !$password || !$integritySalt) {
                        $error = 'JazzCash is not configured. Set JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD, and JAZZCASH_INTEGRITY_SALT.';
                    } else {
                        $txnRef = 'FASHE' . $orderId . time();
                        $txnDateTime = gmdate('YmdHis');
                        $amountInPaisa = (int) round($total * 100);
                        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
                        $host = $_SERVER['HTTP_HOST'] ?? '127.0.0.1:8000';
                        $returnUrl = $scheme . '://' . $host . '/jazzcash_callback.php';

                        $fields = [
                            'pp_Version' => '1.1',
                            'pp_TxnType' => 'MPAY',
                            'pp_Language' => 'EN',
                            'pp_MerchantID' => $merchantId,
                            'pp_SubMerchantID' => '',
                            'pp_Password' => $password,
                            'pp_BankID' => '',
                            'pp_ProductID' => '',
                            'pp_TxnRefNo' => $txnRef,
                            'pp_Amount' => (string) $amountInPaisa,
                            'pp_TxnCurrency' => 'PKR',
                            'pp_TxnDateTime' => $txnDateTime,
                            'pp_BillReference' => 'FASHE-' . $orderId,
                            'pp_Description' => 'Fashe order #' . $orderId,
                            'pp_ReturnURL' => $returnUrl,
                            'pp_CustomerEmail' => $email,
                            'pp_CustomerMobile' => $phone,
                        ];

                        ksort($fields);
                        $hashString = $integritySalt;
                        foreach ($fields as $key => $value) {
                            $hashString .= '&' . $value;
                        }
                        $fields['pp_SecureHash'] = hash('sha256', $hashString);
                        $db->prepare(
                            'UPDATE orders SET payment_reference = :reference WHERE id = :id'
                        )->execute(['reference' => $txnRef, 'id' => $orderId]);

                        $jazzCashForm = [
                            'gateway_url' => $gatewayUrl,
                            'fields' => $fields,
                        ];
                    }
                }
            }
        }
    }

    $cart = $orderId === null ? checkout_cart($db, $sessionId, $userId) : [];
} catch (Throwable $exception) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Fashe checkout error: ' . $exception->getMessage());
    $error = 'Checkout is temporarily unavailable. Please try again later.';
    $cart = [];
}

$subtotal = 0.0;
foreach ($cart as $item) {
    $subtotal += (float) $item['price'] * (int) $item['quantity'];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="style.css">
    <title>Checkout | Fashe</title>
</head>
<body>
    <header class="top-bar">
        <div class="header-left"><h1><a class="auth-brand-link" href="index.html">Fashe<span>.</span></a></h1></div>
    </header>
    <main class="auth-page">
        <section class="auth-card" style="max-width:760px;">
            <?php if ($orderId !== null): ?>
                <?php if ($jazzCashForm !== null): ?>
                    <h2>Redirecting to JazzCash</h2>
                    <p class="auth-message">Please wait while you are securely redirected.</p>
                    <form id="jazzcash-form" method="post" action="<?= escape_html($jazzCashForm['gateway_url']) ?>">
                        <?php foreach ($jazzCashForm['fields'] as $name => $value): ?>
                            <input type="hidden" name="<?= escape_html($name) ?>" value="<?= escape_html((string) $value) ?>">
                        <?php endforeach; ?>
                    </form>
                    <script>document.getElementById('jazzcash-form').submit();</script>
                <?php else: ?>
                    <h2>Order placed</h2>
                    <p class="auth-message auth-message--success">Thank you. Your order number is #<?= $orderId ?>.</p>
                    <a class="auth-home-link" href="shop.html">Continue shopping</a>
                <?php endif; ?>
            <?php else: ?>
                <h2 id="checkout-title">Checkout</h2>
                <?php if ($error !== ''): ?><p class="auth-message" role="alert"><?= escape_html($error) ?></p><?php endif; ?>
                <?php if ($cart): ?>
                    <p><strong>Order total: $<?= number_format($subtotal, 2) ?></strong></p>
                    <form class="auth-form" method="post" action="checkout.php">
                        <input type="hidden" name="csrf_token" value="<?= escape_html(csrf_token()) ?>">
                        <div><label for="name">Full name</label><input id="name" name="name" required autocomplete="name"></div>
                        <div><label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="email"></div>
                        <div><label for="phone">Phone</label><input id="phone" name="phone" required autocomplete="tel"></div>
                        <div><label for="address">Address</label><input id="address" name="address" required autocomplete="street-address"></div>
                        <div><label for="city">City</label><input id="city" name="city" required autocomplete="address-level2"></div>
                        <div><label for="postal_code">Postal code</label><input id="postal_code" name="postal_code" required autocomplete="postal-code"></div>
                        <fieldset style="border:0;padding:0;">
                            <legend>Payment method</legend>
                            <label><input type="radio" name="payment_method" value="cod" checked> Cash on Delivery</label>
                            <label style="display:block;margin-top:8px;"><input type="radio" name="payment_method" value="jazzcash"> JazzCash</label>
                        </fieldset>
                        <button type="submit">Place order</button>
                    </form>
                <?php else: ?>
                    <p>Your shopping bag is empty.</p>
                    <a class="auth-home-link" href="shop.html">Shop products</a>
                <?php endif; ?>
            <?php endif; ?>
        </section>
    </main>
</body>
</html>
