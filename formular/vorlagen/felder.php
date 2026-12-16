<?php
// Ersatztabelle, falls das Formular keine fertigen "Angaben" mitschickt
$w = function ($feld) use ($daten) { return h($daten[$feld] ?? ''); };
$zeilenweise = function ($feld) use ($daten) { return nl2br(h(str_replace(' | ', "\n", $daten[$feld] ?? ''))); };

if ($formular === 'anfrage') {
    $zeilen = [
        'Name' => $w('name'), 'Anschrift' => $w('street') . '<br>' . $w('zip') . ' ' . $w('town'),
        'Telefonnummer' => $w('phone'), 'E-Mail-Adresse' => $w('mail'), 'Stichwort' => $w('title'),
        'Produkt' => $w('product'), 'Format' => $w('format'), 'Seitenanzahl' => $w('pages'),
        'Ausrichtung' => $w('orientation'), 'Druck' => $w('printing'), 'Farbe' => $w('colors'),
        'Papier &amp; Gewicht' => $w('material'), 'Auflage' => $w('edition'),
        'Objektbeschreibung' => $zeilenweise('description'),
    ];
} else {
    $zeilen = [
        'Name' => $w('name'), 'Straße' => $w('street'), 'PLZ / Stadt' => $w('zip') . ' ' . $w('town'),
        'Telefonnummer' => $w('phone'), 'E-Mail-Adresse' => $w('mail'), 'Stichwort' => $w('title'),
        'Produkt' => $w('product'), 'Beschnittenes Endformat' => $w('format'), 'Seitenanzahl' => $w('pages'),
        'Ausrichtung' => $w('orientation'), 'Druck' => $w('printing'), 'Farbe' => $w('colors'),
        'Inhalt-Papier' => $w('material'), 'Umschlag' => $w('cover-material'), 'Auflage' => $w('edition'),
        'Verarbeitung' => $zeilenweise('description'), 'Wunschtermin' => $w('date'),
    ];
}
?>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family: Helvetica, Arial, sans-serif; font-size: 14px; line-height: 18px; padding: 20px 0;">
<?php foreach ($zeilen as $name => $wert): ?>
	<tr>
		<td width="30%"><?= $name ?>: </td>
		<td width="70%"><?= $wert ?></td>
	</tr>
<?php endforeach ?>
</table>
