<?php
/**
 * Anfrage- und Bestellformular von muellerprints.de.
 * Läuft mit PHP 7.4 bis 8.x, ohne Framework, nur mit PHPMailer.
 *
 * POST /api, /api/mail   Anfrage
 * POST /api/checklist    Bestellung
 *
 * Zugangsdaten stehen wie bisher in der .env-Datei. Ihr Pfad wird in ENV_DATEI
 * (Umgebungsvariable) oder in einer Datei "pfad.php" neben diesem Skript angegeben:
 *   <?php return '/pfad/zur/.env';
 */

declare(strict_types=1);

ini_set('display_errors', '0');

require __DIR__ . '/lib/funktionen.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, HEAD, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pfad = rtrim((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');

if ($methode === 'OPTIONS') {
    exit;
}

if (preg_match('#/api/checklist$#', $pfad)) {
    $formular = 'bestellung';
} elseif (preg_match('#/(api|api/mail|api\.php)$#', $pfad)) {
    $formular = 'anfrage';
} else {
    antwort(404, ['fehler' => 'Nicht gefunden']);
}

if ($methode !== 'POST') {
    antwort(405, ['fehler' => 'Nur POST ist erlaubt']);
}

try {
    ladeEinstellungen();
    date_default_timezone_set(einstellung('APP_TIMEZONE', 'Europe/Berlin'));

    $daten = eingaben($formular);
    $fehler = pruefe($formular, $daten);
    if ($fehler) {
        antwort(422, $fehler);
    }

    verschicke($formular, $daten);
    antwort(200, $daten);
} catch (Throwable $e) {
    // Meldung nur ins Server-Log, nie an den Besucher
    error_log('Formular: ' . $e->getMessage());
    antwort(500, ['fehler' => 'Die Nachricht konnte nicht verschickt werden.']);
}
