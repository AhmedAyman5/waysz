<?php
/**
 * WaysZ — contact form endpoint (Namecheap cPanel, plain PHP, no libraries).
 *
 * Receives the POST of the Contact page (src/lib/forms.ts), validates every field again, stops spam bots
 * (honeypot `_gotcha` + minimum fill time `_started`) and sends ONE plain-text email to info@waysz.org with
 * PHP mail(). Answers JSON {"ok":true} / {"ok":false} with the right HTTP status. Never echoes input back.
 * PHP 7.4+ compatible.
 */

declare(strict_types=1);

const MAIL_TO      = 'info@waysz.org';
const MAIL_FROM    = 'no-reply@waysz.org';
const MAIL_NAME    = 'WaysZ Website';
const MIN_SECONDS  = 3;              // a person cannot fill the form faster than this
const MAX_SECONDS  = 2 * 24 * 3600;  // a page left open for two days must be reloaded

// service and contact-method keys sent by the form → how they read in the email (Arabic: the team's language)
const SERVICES = [
    'legal'    => 'الخدمات القانونية',
    'travel'   => 'الهجرة والدراسة والتأشيرات',
    'events'   => 'المعارض والمؤتمرات الدولية',
    'software' => 'البرمجيات والتقنية',
    'ai'       => 'حلول الذكاء الاصطناعي',
    'mobile'   => 'تطبيقات الموبايل',
    'translation' => 'الترجمة المعتمدة والفورية',
    'hotels'   => 'إدارة وتشغيل الفنادق',
    'other'    => 'أخرى',
];
const METHODS = [
    'call'     => 'مكالمة هاتفية',
    'whatsapp' => 'واتساب',
    'email'    => 'بريد إلكتروني',
];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function answer(int $status, bool $ok): void
{
    http_response_code($status);
    echo $ok ? '{"ok":true}' : '{"ok":false}';
    exit;
}

/** one line of text: no control characters at all (no header injection), spaces collapsed, trimmed */
function line(string $key, int $max): string
{
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
    $v = (string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v);
    $v = trim((string) preg_replace('/\s+/u', ' ', $v));
    return preg_match('/^.{0,' . $max . '}$/us', $v) ? $v : '';
}

/** several lines of text: control characters removed except line breaks, normalised to \n */
function text(string $key, int $max): ?string
{
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = trim((string) preg_replace('/[\x00-\x09\x0B-\x1F\x7F]+/u', ' ', $v));
    return preg_match('/^.{0,' . $max . '}$/us', $v) ? $v : null;
}

// ---------- the request ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    answer(405, false);
}

// only from our own pages (browsers send Origin with fetch POST)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = strtolower((string) parse_url($origin, PHP_URL_HOST));
    $self = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
    if ($host === '' || ($host !== $self && $host !== 'waysz.org' && $host !== 'www.waysz.org')) {
        answer(403, false);
    }
}

// spam guards — the honeypot: pretend success so bots learn nothing; too fast / no stamp: refuse
if (isset($_POST['_gotcha']) && $_POST['_gotcha'] !== '') {
    answer(200, true);
}
$started = isset($_POST['_started']) && is_string($_POST['_started']) && preg_match('/^\d{1,12}$/', $_POST['_started'])
    ? (int) $_POST['_started'] : 0;
$elapsed = time() - $started;
if ($started === 0 || $elapsed < MIN_SECONDS || $elapsed > MAX_SECONDS) {
    answer(422, false);
}

// ---------- the fields (same rules as the form) ----------
$name    = line('name', 100);
$phone   = line('phone', 25);
$email   = line('email', 190);
$service = line('service', 20);
$method  = line('method', 20);
$message = text('message', 5000);
$lang    = line('lang', 2) === 'en' ? 'en' : 'ar';

// Arabic-Indic digits → 0-9, then: digits, spaces, + and - only, at least 8 digits
$phone = strtr($phone, [
    '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
    '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
]);
$phoneOk = (bool) preg_match('/^[0-9+\s\-]{8,25}$/', $phone) && preg_match_all('/\d/', $phone) >= 8;
$emailOk = $email === '' || (filter_var($email, FILTER_VALIDATE_EMAIL) !== false && strpbrk($email, "\r\n,;<>\"") === false);

if (
    preg_match('/^.{2,100}$/us', $name) !== 1
    || !$phoneOk
    || !$emailOk
    || !isset(SERVICES[$service])
    || !isset(METHODS[$method])
    || $message === null || $message === ''
) {
    answer(422, false);
}

// ---------- the email ----------
date_default_timezone_set('Africa/Cairo');
$serviceLabel = SERVICES[$service];
$subject = 'رسالة جديدة من موقع WaysZ — ' . $serviceLabel;

$body = implode("\n", [
    'رسالة جديدة من نموذج التواصل في موقع WaysZ',
    str_repeat('-', 40),
    'الاسم: ' . $name,
    'الهاتف: ' . $phone,
    'البريد الإلكتروني: ' . ($email !== '' ? $email : '—'),
    'الخدمة المطلوبة: ' . $serviceLabel,
    'وسيلة التواصل المفضلة: ' . METHODS[$method],
    'لغة الصفحة: ' . ($lang === 'en' ? 'English' : 'العربية'),
    'التاريخ: ' . date('Y-m-d H:i') . ' (توقيت القاهرة)',
    str_repeat('-', 40),
    'الرسالة:',
    $message,
    '',
]);

$encodedName = '=?UTF-8?B?' . base64_encode(MAIL_NAME) . '?=';
$headers = [
    'From: ' . $encodedName . ' <' . MAIL_FROM . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    'X-Mailer: WaysZ website',
];
if ($email !== '') {
    $headers[] = 'Reply-To: ' . $email;   // validated above: no line breaks, a single address
}

$sent = mail(
    MAIL_TO,
    '=?UTF-8?B?' . base64_encode($subject) . '?=',
    chunk_split(base64_encode($body), 76, "\r\n"),
    implode("\r\n", $headers),
    '-f' . MAIL_FROM
);

answer($sent ? 200 : 500, $sent);
