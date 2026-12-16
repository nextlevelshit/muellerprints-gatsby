<table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family: Helvetica, Arial, sans-serif; font-size: 14px; line-height: 18px; padding: 20px;">
<?php foreach ($angaben as $zeile): if (!is_array($zeile) || !isset($zeile[0])) { continue; } ?>
<?php if (count($zeile) === 1): ?>
	<tr>
		<td colspan="2" style="padding: 16px 0 6px; font-weight: bold; font-size: 16px;"><?= h(is_scalar($zeile[0]) ? $zeile[0] : '') ?></td>
	</tr>
<?php else: ?>
	<tr>
		<td width="40%" valign="top" style="padding: 2px 10px 2px 0;"><?= h(is_scalar($zeile[0]) ? $zeile[0] : '') ?></td>
		<td width="60%" valign="top" style="padding: 2px 0;"><?= nl2br(h(isset($zeile[1]) && is_scalar($zeile[1]) ? $zeile[1] : '')) ?></td>
	</tr>
<?php endif ?>
<?php endforeach ?>
</table>
