<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$responseCode = (string) ($_POST['pp_ResponseCode'] ?? '');
$txnRef = (string) ($_POST['pp_TxnRefNo'] ?? '');
$secureHash = (string) ($_POST['pp_SecureHash'] ?? '');
$integritySalt = getenv('JAZZCASH_INTEGRITY_SALT');

$validHash = false;
if ($integritySalt && $secureHash !== '') {
    $fields = $_POST;
    unset($fields['pp_SecureHash']);
    ksort($fields);
    $hashString = $integritySalt;
    foreach ($fields as $value) {
        $hashString .= '&' . (string) $value;
    }
    $validHash = hash_equals(strtolower(hash('sha256', $hashString)), strtolower($secureHash));
}

$status = 'failed';
if ($validHash && $responseCode === '000') {
    $status = 'paid';
} elseif ($validHash) {
    $status = 'failed';
}

try {
    if ($txnRef !== '') {
        $statement = database()->prepare(
            'UPDATE orders
             SET payment_status = :payment_status,
                 status = :order_status
             WHERE payment_reference = :reference'
        );
        $statement->execute([
            'payment_status' => $status,
            'order_status' => $status === 'paid' ? 'paid' : 'payment_failed',
            'reference' => $txnRef,
        ]);
    }
} catch (Throwable $exception) {
    error_log('JazzCash callback database error: ' . $exception->getMessage());
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="style.css">
    <title>Payment result | Fashe</title>
</head>
<body>
    <header class="top-bar">
        <div class="header-left"><h1><a class="auth-brand-link" href="index.html">Fashe<span>.</span></a></h1></div>
    </header>
    <main class="auth-page">
        <section class="auth-card">
            <?php if ($status === 'paid'): ?>
                <h2>Payment successful</h2>
                <p class="auth-message auth-message--success">Your JazzCash payment was received.</p>
            <?php else: ?>
                <h2>Payment not completed</h2>
                <p class="auth-message" role="alert">The payment failed or could not be verified.</p>
            <?php endif; ?>
            <a class="auth-home-link" href="shop.html">Continue shopping</a>
        </section>
    </main>
</body>
</html>
