<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!valid_csrf_token($_POST['csrf_token'] ?? null)) {
        $error = 'Your session expired. Please reload the page and try again.';
    } else {
        $nameInput = $_POST['name'] ?? '';
        $emailInput = $_POST['email'] ?? '';
        $name = is_string($nameInput) ? trim($nameInput) : '';
        $email = is_string($emailInput)
            ? filter_var(trim($emailInput), FILTER_VALIDATE_EMAIL)
            : false;
        $password = $_POST['password'] ?? '';

        if ($name === '' || strlen($name) > 100 || !$email || !is_string($password) || strlen($password) < 8) {
            $error = 'Enter a name, valid email, and password with at least 8 characters.';
        } else {
            try {
                $statement = database()->prepare(
                    'INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :password_hash)'
                );
                $statement->execute([
                    'name' => $name,
                    'email' => $email,
                    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                ]);
                session_regenerate_id(true);
                $_SESSION['user_id'] = (int) database()->lastInsertId();
                $_SESSION['user_name'] = $name;
                if (isset($_SESSION['cart_session_id'])) {
                    $merge = database()->prepare(
                        'UPDATE cart_items SET user_id = :user
                         WHERE session_id = :session'
                    );
                    $merge->execute([
                        'user' => (int) $_SESSION['user_id'],
                        'session' => $_SESSION['cart_session_id'],
                    ]);
                }
                header('Location: login.php');
                exit;
            } catch (RuntimeException $exception) {
                if ($exception instanceof PDOException && $exception->getCode() === '23000') {
                    $error = 'An account with that email already exists.';
                } else {
                    error_log('Fashe registration database error: ' . $exception->getMessage());
                    http_response_code(503);
                    $error = 'Registration is temporarily unavailable. Please try again later.';
                }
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
    <title>Create account | Fashe</title>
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
        <section class="auth-card" aria-labelledby="register-title">
            <h2 id="register-title">Create account</h2>
            <p class="auth-card__intro">Join Fashe and find your everyday essentials.</p>
            <?php if ($error !== ''): ?>
                <p class="auth-message" role="alert"><?= escape_html($error) ?></p>
            <?php endif; ?>
            <form class="auth-form" action="register.php" method="post">
                <input type="hidden" name="csrf_token" value="<?= escape_html(csrf_token()) ?>">
                <div>
                    <label for="name">Name</label>
                    <input id="name" name="name" type="text" autocomplete="name" maxlength="100" required>
                </div>
                <div>
                    <label for="email">Email address</label>
                    <input id="email" name="email" type="email" autocomplete="email" required>
                </div>
                <div>
                    <label for="password">Password</label>
                    <input id="password" name="password" type="password" autocomplete="new-password" minlength="8" required>
                </div>
                <button type="submit">Create account</button>
            </form>
            <p class="auth-card__switch">Already have an account? <a href="login.php">Sign in</a></p>
        </section>
    </main>
</body>
</html>
