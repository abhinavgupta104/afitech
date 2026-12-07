<?php
/**
 * Quote form handler for afitechnologies.co.in (Hostinger shared hosting).
 *
 * src/components/QuoteForm.astro posts here. This script checks the enquiry,
 * emails it with any drawings attached to the business inbox, and keeps a
 * private copy on the server in case an email goes astray.
 *
 *   - Sends with PHP mail() from an address on the site's own domain, which is
 *     what Hostinger requires. Hostinger allows 100 such emails a day.
 *   - Reply-To is the visitor, so replying in Gmail answers them directly.
 *   - The private copy goes in a folder beside public_html, never inside it,
 *     so it cannot be downloaded. Copies older than KEEP_DAYS are deleted.
 *   - Answers JSON to the page's script, and redirects to /thank-you/ when
 *     the browser posted the form itself (no JavaScript).
 *
 * MAX_FILES and MAX_TOTAL must match the limits in QuoteForm.astro, and the
 * privacy policy (src/pages/privacy-policy.astro) describes KEEP_DAYS.
 */

declare(strict_types=1);

const TO = 'afitechnologies1@gmail.com';
const FROM = 'noreply@afitechnologies.co.in';
const FROM_NAME = 'AFI Technologies website';
const SITE = 'https://afitechnologies.co.in';

const MAX_FILES = 5;
const MAX_TOTAL = 10 * 1024 * 1024;
const ALLOWED = ['pdf', 'dxf', 'dwg', 'step', 'stp', 'png', 'jpg', 'jpeg', 'zip'];
const KEEP_DAYS = 180;
const PER_HOUR = 10;

$wantsJson = strpos((string) ($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false;

/** Sends the response and stops. */
function finish(bool $ok, int $status, string $error = '', string $ref = ''): void
{
    global $wantsJson;
    http_response_code($status);
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');

    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($ok ? ['ok' => true, 'ref' => $ref] : ['ok' => false, 'error' => $error]);
        exit;
    }
    if ($ok) {
        header('Location: ' . SITE . '/thank-you/', true, 303);
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    $e = htmlspecialchars($error, ENT_QUOTES);
    echo "<!doctype html><html lang=\"en-IN\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
        . "<meta name=\"robots\" content=\"noindex\"><title>Enquiry not sent | AFI Technologies</title>"
        . "<body style=\"font:17px/1.6 system-ui,sans-serif;max-width:40em;margin:3em auto;padding:0 1em\">"
        . "<h1>Your enquiry was not sent</h1><p>$e</p>"
        . "<p>Please go back and try again, or email <a href=\"mailto:" . TO . "\">" . TO . "</a> or call +91 9309097161.</p>"
        . "<p><a href=\"" . SITE . "/get-quote/\">Back to the quote form</a></p></body></html>";
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    finish(false, 405, 'This address only accepts the quote form.');
}

// A post bigger than post_max_size arrives with $_POST and $_FILES empty.
$length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($length > 0 && empty($_POST) && empty($_FILES)) {
    finish(false, 413, 'The attachments are too large. Attach up to 10 MB in all.');
}

// Bots fill the hidden "website" field; people never see it. Pretend it worked.
if (trim((string) ($_POST['website'] ?? '')) !== '') {
    finish(true, 200, '', 'Q-0');
}

/** A single-line value: control characters removed, trimmed, capped. */
function line(string $key, int $max): string
{
    $v = (string) ($_POST[$key] ?? '');
    $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
    return mb_substr(trim($v), 0, $max);
}

$f = [
    'name' => line('name', 120),
    'company' => line('company', 160),
    'email' => line('email', 254),
    'phone' => line('phone', 40),
    'product' => line('product', 120),
    'quantity' => line('quantity', 120),
    'keys' => line('keys', 40),
    'size' => line('size', 80),
    'feedback' => line('feedback', 60),
    'source' => line('source', 200),
];
$message = (string) ($_POST['message'] ?? '');
$message = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', '', $message) ?? '';
$f['message'] = mb_substr(trim(str_replace("\r\n", "\n", $message)), 0, 5000);

foreach (['name' => 'Your name', 'company' => 'Company', 'email' => 'Work email', 'phone' => 'Phone', 'message' => 'What you need made'] as $k => $label) {
    if ($f[$k] === '') {
        finish(false, 422, "$label is required.");
    }
}
if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) {
    finish(false, 422, 'That email address does not look right.');
}
if (strlen(preg_replace('/\D+/', '', $f['phone']) ?? '') < 7) {
    finish(false, 422, 'That phone number looks too short.');
}

// ---------------------------------------------------------------------------
// Attachments
// ---------------------------------------------------------------------------
$files = [];
if (!empty($_FILES['drawing'])) {
    $d = $_FILES['drawing'];
    $count = is_array($d['name']) ? count($d['name']) : 1;
    $total = 0;
    for ($i = 0; $i < $count; $i++) {
        $pick = fn(string $k) => is_array($d[$k]) ? $d[$k][$i] : $d[$k];
        $err = (int) $pick('error');
        if ($err === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) {
            finish(false, 413, 'An attachment is too large. Attach up to 10 MB in all.');
        }
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file((string) $pick('tmp_name'))) {
            finish(false, 400, 'An attachment did not upload. Please try again.');
        }
        $orig = basename((string) $pick('name'));
        $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
        if (!in_array($ext, ALLOWED, true)) {
            finish(false, 415, "$orig is not a file type we accept. Send PDF, DXF, DWG, STEP, ZIP, PNG or JPG.");
        }
        $safe = preg_replace('/[^A-Za-z0-9._-]+/', '_', pathinfo($orig, PATHINFO_FILENAME)) ?? 'file';
        $safe = substr(trim($safe, '._') ?: 'drawing', 0, 80) . '.' . $ext;
        $total += (int) $pick('size');
        $files[] = ['name' => $safe, 'tmp' => (string) $pick('tmp_name'), 'size' => (int) $pick('size')];
    }
    if (count($files) > MAX_FILES) {
        finish(false, 413, 'Attach up to ' . MAX_FILES . ' files.');
    }
    if ($total > MAX_TOTAL) {
        finish(false, 413, 'The attachments are too large. Attach up to 10 MB in all.');
    }
}

// ---------------------------------------------------------------------------
// Private copy and rate limit, in a folder beside public_html
// ---------------------------------------------------------------------------
$root = dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? '') ?: dirname(__DIR__));
$inbox = $root . '/quote-inbox';
$canStore = (is_dir($inbox) || @mkdir($inbox, 0700, true)) && is_writable($inbox);
if ($canStore && !is_file("$inbox/.htaccess")) {
    @file_put_contents("$inbox/.htaccess", "Require all denied\n");
}

$ip = trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''))[0]) ?: (string) ($_SERVER['REMOTE_ADDR'] ?? '');
if ($canStore) {
    $rateFile = "$inbox/.rate-" . substr(hash('sha256', $ip), 0, 16);
    $now = time();
    $hits = array_filter(
        array_map('intval', explode(',', (string) @file_get_contents($rateFile))),
        fn(int $t) => $t > $now - 3600
    );
    if (count($hits) >= PER_HOUR) {
        finish(false, 429, 'Too many enquiries from this connection in the last hour.');
    }
    $hits[] = $now;
    @file_put_contents($rateFile, implode(',', $hits), LOCK_EX);
}

date_default_timezone_set('Asia/Kolkata');
$ref = 'Q-' . date('ymd-Hi') . '-' . random_int(100, 999);
$dir = '';
if ($canStore) {
    $dir = $inbox . '/' . date('Y-m') . '/' . $ref;
    if (@mkdir($dir, 0700, true)) {
        foreach ($files as $k => $file) {
            $dest = "$dir/" . $file['name'];
            if (@move_uploaded_file($file['tmp'], $dest)) {
                $files[$k]['tmp'] = $dest;
            }
        }
        $record = $f + ['ref' => $ref, 'received' => date('c'), 'files' => array_column($files, 'name')];
        @file_put_contents("$dir/enquiry.json", json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    } else {
        $dir = '';
    }

    // Delete copies past KEEP_DAYS. Month folders are named YYYY-MM.
    $cutoff = date('Y-m', time() - KEEP_DAYS * 86400);
    foreach (glob("$inbox/[0-9][0-9][0-9][0-9]-[0-9][0-9]", GLOB_ONLYDIR) ?: [] as $month) {
        if (basename($month) < $cutoff) {
            $it = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($month, FilesystemIterator::SKIP_DOTS),
                RecursiveIteratorIterator::CHILD_FIRST
            );
            foreach ($it as $node) {
                $node->isDir() ? @rmdir($node->getPathname()) : @unlink($node->getPathname());
            }
            @rmdir($month);
        }
    }
}

// ---------------------------------------------------------------------------
// The email
// ---------------------------------------------------------------------------
$enc = fn(string $s) => '=?UTF-8?B?' . base64_encode($s) . '?=';
$subject = 'Quote request: ' . $f['company'] . ($f['product'] !== '' ? ' – ' . $f['product'] : '');

$rows = [
    'Name' => $f['name'],
    'Company' => $f['company'],
    'Email' => $f['email'],
    'Phone' => $f['phone'],
    'Product' => $f['product'] ?: 'Not sure yet',
    'Annual quantity' => $f['quantity'],
    'Number of keys' => $f['keys'],
    'Panel size (mm)' => $f['size'],
    'Feedback' => $f['feedback'],
];
$text = "New quote request from the website.\n\n";
foreach ($rows as $label => $value) {
    if ($value !== '') {
        $text .= str_pad($label . ':', 18) . $value . "\n";
    }
}
$text .= "\nWhat they need made:\n" . $f['message'] . "\n\n";
$text .= $files ? 'Attached: ' . implode(', ', array_column($files, 'name')) . "\n" : "No attachments.\n";
$text .= 'Sent from: ' . SITE . ($f['source'] !== '' ? $f['source'] : '/get-quote/') . "\n";
$text .= 'Received: ' . date('j M Y, g:i a') . " IST\n";
$text .= "Reference: $ref\n\n";
$text .= "Reply to this email to answer " . $f['name'] . " directly.\n";

$boundary = 'afi-' . bin2hex(random_bytes(12));
$eol = "\r\n";
$headers = [
    'From: ' . $enc(FROM_NAME) . ' <' . FROM . '>',
    'Reply-To: ' . $enc($f['name']) . ' <' . $f['email'] . '>',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' . $boundary . '"',
    'X-Mailer: afitechnologies.co.in quote form',
];

$body = "--$boundary$eol"
    . "Content-Type: text/plain; charset=UTF-8$eol"
    . "Content-Transfer-Encoding: base64$eol$eol"
    . chunk_split(base64_encode(str_replace("\n", $eol, $text)), 76, $eol);

foreach ($files as $file) {
    $data = @file_get_contents($file['tmp']);
    if ($data === false) {
        continue;
    }
    $body .= "--$boundary$eol"
        . 'Content-Type: application/octet-stream; name="' . $file['name'] . '"' . $eol
        . "Content-Transfer-Encoding: base64$eol"
        . 'Content-Disposition: attachment; filename="' . $file['name'] . '"' . $eol . $eol
        . chunk_split(base64_encode($data), 76, $eol);
}
$body .= "--$boundary--$eol";

$sent = @mail(TO, $enc($subject), $body, implode($eol, $headers), '-f' . FROM)
    || @mail(TO, $enc($subject), $body, implode($eol, $headers));

if ($dir !== '') {
    @file_put_contents("$dir/" . ($sent ? 'sent' : 'NOT-SENT'), date('c'));
}

if (!$sent) {
    finish(false, 502, 'Sorry, the enquiry could not be sent.');
}
finish(true, 200, '', $ref);
