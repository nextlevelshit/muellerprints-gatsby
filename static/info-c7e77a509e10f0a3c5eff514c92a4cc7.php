<?php
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
// zeigt nur Datei- und Ordnernamen sowie api.php und .htaccess; .env und env werden nie gelesen
function zeige($datei) {
    if (!is_file($datei)) { echo "(fehlt)\n"; return; }
    foreach (file($datei) as $z) {
        echo preg_match('/pass|secret|token|_key|pwd/i', $z) ? "[Zeile ausgeblendet]\n" : $z;
    }
}
function liste($ordner, $tiefe, $praefix = '') {
    $namen = @scandir($ordner);
    if ($namen === false) { echo $praefix . "(nicht lesbar)\n"; return; }
    foreach ($namen as $n) {
        if ($n === '.' || $n === '..') continue;
        $voll = $ordner . '/' . $n;
        echo $praefix . $n . (is_dir($voll) ? '/' : '') . "\n";
        if ($tiefe > 1 && is_dir($voll) && !is_link($voll) && !in_array($n, ['vendor','node_modules','.git','public_html','static','images','page-data','deploy_neu'], true)) {
            liste($voll, $tiefe - 1, $praefix . '  ');
        }
    }
}
echo "DOCROOT: " . __DIR__ . "\n";
echo "openssl: " . (int)extension_loaded('openssl') . " mbstring: " . (int)extension_loaded('mbstring') . "\n";
echo "--- api.php\n"; zeige(__DIR__ . '/api.php');
echo "--- .htaccess\n"; zeige(__DIR__ . '/.htaccess');
echo "--- PHP- und Punktdateien in public_html\n";
foreach (scandir(__DIR__) as $n) { if (preg_match('/^\.[^.]|\.php$/', $n)) echo "$n\n"; }
echo "--- Ordner daneben\n"; liste(dirname(__DIR__), 3);
