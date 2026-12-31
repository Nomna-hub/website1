<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!valid_csrf_token($_POST['csrf_token'] ?? null)) {
        $error = 'Your session expired. Please reload the page and try again.';
    } else {
        $emailInput = $_POST['email'] ?? '';
        $email = is_string($emailInput)
            ? filter_var(trim($emailInput), FILTER_VALIDATE_EMAIL)
            : false;
        $password = $_POST['password'] ?? '';

        if (!$email || !is_string($password)) {
            $error = 'Email or password is incorrect.';
        } else {
            try {
                $statement = database()->prepare(
                    'SELECT id, name, password_hash FROM users WHERE email = :email LIMIT 1'
                );
                $statement->execute(['email' => $email]);
                $user = $statement->fetch();

                if ($user && password_verify($password, $user['password_hash'])) {
                    session_regenerate_id(true);
                    $_SESSION['user_id'] = (int) $user['id'];
                    $_SESSION['user_name'] = $user['name'];
                    if (isset($_SESSION['cart_session_id'])) {
                        $merge = database()->prepare(
                            'UPDATE cart_items SET user_id = :user
                             WHERE session_id = :session'
                        );
                        $merge->execute([
                            'user' => (int) $user['id'],
                            'session' => $_SESSION['cart_session_id'],
                        ]);
                    }
                    header('Location: login.php');
                    exit;
                }

                $error = 'Email or password is incorrect.';
            } catch (RuntimeException $exception) {
                error_log('Fashe login database error: ' . $exception->getMessage());
                http_response_code(503);
                $error = 'Login is temporarily unavailable. Please try again later.';
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="style.css">
    <title>Account | Fashe</title>
</head>
<body>
    <header class="top-bar">
        <div class="header-left">
            <h1><a class="auth-brand-link" href="index.html">Fashe<span>.</span></a></h1>
        </div>
        <div class="header-icons">
            <a href="index.html" aria-label="Home"><i class="bi bi-house" aria-hidden="true"></i></a>
        </div>
    </header>

    <main class="auth-page">
        <section class="auth-card" aria-labelledby="login-title">
            <?php if (isset($_SESSION['user_id'])): ?>
                <h2 id="login-title">Welcome back</h2>
                <p class="auth-message auth-message--success">
                    You are signed in as <?= escape_html((string) $_SESSION['user_name']) ?>.
                </p>
                <form class="auth-form" action="logout.php" method="post">
                    <input type="hidden" name="csrf_token" value="<?= escape_html(csrf_token()) ?>">
                    <button type="submit">Log out</button>
                </form>
                <a class="auth-home-link" href="index.html">Continue shopping</a>
            <?php else: ?>
                <h2 id="login-title">Sign in</h2>
                <p class="auth-card__intro">Sign in to your Fashe account.</p>
                <?php if ($error !== ''): ?>
                    <p class="auth-message" role="alert"><?= escape_html($error) ?></p>
                <?php endif; ?>
                <form class="auth-form" action="login.php" method="post">
                    <input type="hidden" name="csrf_token" value="<?= escape_html(csrf_token()) ?>">
                    <div>
                        <label for="email">Email address</label>
                        <input id="email" name="email" type="email" autocomplete="email" required>
                    </div>
                    <div>
                        <label for="password">Password</label>
                        <input id="password" name="password" type="password" autocomplete="current-password" required>
                    </div>
                    <button type="submit">Sign in</button>
                </form>
                <p class="auth-card__switch">New to Fashe? <a href="register.php">Create an account</a></p>
            <?php endif; ?>
        </section>
    </main>
</body>
</html>
