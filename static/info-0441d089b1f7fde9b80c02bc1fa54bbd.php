<?php
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
function zeige($datei) {
    echo "--- $datei\n";
    if (!is_file($datei) || !is_readable($datei)) { echo "(nicht lesbar)\n"; return; }
    foreach (file($datei) as $z) echo preg_match('/pass|secret|token|_key|pwd/i', $z) ? "[ausgeblendet]\n" : $z;
}
$w = dirname(__DIR__);
foreach (['api.php', 'api'] as $n) {
    $p = __DIR__ . '/' . $n;
    echo "$n: " . (is_link($p) ? 'Verknuepfung -> ' . readlink($p) : (is_dir($p) ? 'Ordner' : (is_file($p) ? 'Datei' : 'fehlt'))) . "\n";
}
echo "api.php.alt: " . (is_link("$w/api.php.alt") ? 'Verknuepfung -> ' . readlink("$w/api.php.alt") : (file_exists("$w/api.php.alt") ? 'Datei' : 'fehlt')) . "\n";
echo "SCRIPT_FILENAME: " . $_SERVER['SCRIPT_FILENAME'] . "\n";
zeige(__DIR__ . '/api.php');
zeige("$w/etc/httpd.conf");
foreach (['etc', 'temp'] as $o) { echo "--- $o/: " . implode(' ', array_diff((array)@scandir("$w/$o"), ['.', '..'])) . "\n"; }
