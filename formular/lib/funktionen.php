<?php

declare(strict_types=1);

require __DIR__ . '/PHPMailer/Exception.php';
require __DIR__ . '/PHPMailer/PHPMailer.php';
require __DIR__ . '/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;

/** Felder je Formular; true = Pflichtfeld */
const FELDER = [
    'anfrage' => [
        'name' => true, 'street' => false, 'zip' => false, 'town' => false, 'phone' => true,
        'mail' => true, 'title' => true, 'format' => true, 'orientation' => true, 'material' => true,
        'pages' => true, 'product' => true, 'printing' => true, 'colors' => true, 'edition' => true,
        'date' => false, 'description' => false, 'kalkulation' => false, 'angaben' => false,
    ],
    'bestellung' => [
        'name' => true, 'street' => true, 'zip' => true, 'town' => true, 'phone' => true,
        'mail' => true, 'title' => true, 'product' => true, 'format' => true, 'pages' => true,
        'orientation' => true, 'printing' => true, 'colors' => true, 'material' => true,
        'cover-material' => true, 'edition' => true, 'description' => true, 'date' => true,
        'kalkulation' => false, 'angaben' => false,
    ],
];

function antwort(int $status, array $inhalt): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($inhalt);
    exit;
}

function ladeEinstellungen(): void
{
    $datei = getenv('ENV_DATEI') ?: '';
    if ($datei === '' && is_file(__DIR__ . '/../pfad.php')) {
        $datei = (string) require __DIR__ . '/../pfad.php';
    }
    if ($datei === '' || !is_readable($datei)) {
        throw new RuntimeException('Einstellungsdatei nicht gefunden');
    }

    // Zeilenweise lesen: parse_ini_file würde an Sonderzeichen in Passwörtern scheitern
    foreach (file($datei, FILE_IGNORE_NEW_LINES) as $zeile) {
        if (!preg_match('/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/', $zeile, $t)) {
            continue;
        }
        $wert = $t[2];
        if (preg_match('/^"((?:\\\\.|[^"\\\\])*)"/', $wert, $q)) {
            $wert = str_replace(['\\"', '\\\\'], ['"', '\\'], $q[1]);
        } elseif (preg_match("/^'([^']*)'/", $wert, $q)) {
            $wert = $q[1];
        } else {
            $wert = rtrim((string) preg_replace('/(^|\s)#.*$/', '', $wert));
        }
        $GLOBALS['einstellungen'][$t[1]] = $wert;
    }
}

function einstellung(string $name, string $ersatz = ''): string
{
    $wert = $GLOBALS['einstellungen'][$name] ?? '';
    return ($wert === '' || $wert === 'null') ? $ersatz : $wert;
}

/** Nimmt nur bekannte Felder an, als Formulardaten oder JSON */
function eingaben(string $formular): array
{
    $roh = $_POST;
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') === 0) {
        $roh = json_decode((string) file_get_contents('php://input'), true);
        $roh = is_array($roh) ? $roh : [];
    }

    $daten = [];
    foreach (array_keys(FELDER[$formular]) as $feld) {
        if (isset($roh[$feld]) && is_scalar($roh[$feld])) {
            $daten[$feld] = (string) $roh[$feld];
        }
    }
    return $daten;
}

/** Fehler im selben Aufbau wie bisher: {"feld": ["Meldung"]} */
function pruefe(string $formular, array $daten): array
{
    $fehler = [];
    foreach (FELDER[$formular] as $feld => $pflicht) {
        if ($pflicht && trim($daten[$feld] ?? '') === '') {
            $fehler[$feld] = ['Bitte f&uuml;llen Sie dieses Feld aus.'];
        }
    }
    if (!isset($fehler['mail']) && !PHPMailer::validateAddress($daten['mail'] ?? '', 'php')) {
        $fehler['mail'] = ['Bitte geben Sie eine g&uuml;ltige E-Mail-Adresse an.'];
    }
    return $fehler;
}

function h($text): string
{
    return htmlspecialchars((string) $text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function seite(string $vorlage, array $werte): string
{
    extract($werte, EXTR_SKIP);
    ob_start();
    require __DIR__ . '/../vorlagen/' . $vorlage . '.php';
    return (string) ob_get_clean();
}

function mailer(): PHPMailer
{
    $m = new PHPMailer(true);
    $m->CharSet = PHPMailer::CHARSET_UTF8;
    $m->Timeout = 20;

    $weg = strtolower(einstellung('MAIL_DRIVER', 'sendmail'));
    if ($weg === 'smtp') {
        $m->isSMTP();
        $m->Host = einstellung('MAIL_HOST');
        $m->Port = (int) einstellung('MAIL_PORT', '587');
        $m->SMTPSecure = strtolower(einstellung('MAIL_ENCRYPTION'));
        $m->Username = einstellung('MAIL_USERNAME');
        $m->Password = einstellung('MAIL_PASSWORD');
        $m->SMTPAuth = $m->Username !== '';
    } elseif ($weg === 'mail') {
        $m->isMail();
    } else {
        $m->isSendmail();
    }

    $m->setFrom(
        einstellung('MAIL_FROM_ADDRESS', 'noreply@muellerprints.de'),
        einstellung('MAIL_FROM_NAME', 'MUELLERPRINTS. Digitaldruck Stuttgart')
    );
    $m->isHTML(true);
    return $m;
}

function sende(string $an, string $betreff, string $html): void
{
    $m = mailer();
    $m->addAddress($an);
    $m->Subject = $betreff;
    $m->Body = $html;
    $m->AltBody = trim(html_entity_decode(
        strip_tags((string) preg_replace(['#<title>.*?</title>#s', '#</(tr|p|div|pre)>|<br\s*/?>#i'], ['', "\n"], $html)),
        ENT_QUOTES,
        'UTF-8'
    ));
    $m->send();
}

/** Erst die Mail an die Druckerei, dann die Bestätigung an den Absender */
function verschicke(string $formular, array $daten): void
{
    $werte = ['formular' => $formular, 'daten' => $daten, 'datum' => date('d.m.Y \u\m H:i \U\h\r')];
    $wort = $formular === 'anfrage' ? 'Anfrage' : 'Bestellung';

    sende(
        einstellung('MAIL_TO'),
        $wort . ($formular === 'anfrage' ? ' von' : ' auf') . ' muellerprints.de',
        seite('mail', $werte + ['bestaetigung' => false])
    );
    sende(
        $daten['mail'],
        'Bestätigung Ihrer ' . $wort . ' auf muellerprints.de',
        seite('mail', $werte + ['bestaetigung' => true])
    );
}
