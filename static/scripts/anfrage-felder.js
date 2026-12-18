// Anfrage- und Bestellformular: blendet passende Felder ein und füllt die versteckten Felder, die der Mail-Server erwartet.
// Die Werte entsprechen den Auswahllisten der Kalkulation.
(function () {
  if (window.anfrageFelderAktiv) return;
  window.anfrageFelderAktiv = true;

  var MIT_BINDUNG = ['Buch', 'Broschüre / Heft', 'Sonstiges'];
  var EINZELBLATT = ['Flyer', 'Postkarte', 'Visitenkarte', 'Plakat'];
  var FORMULARE = '#inquiry, #checklist';

  function aktualisieren() {
    document.querySelectorAll(FORMULARE).forEach(fuellen);
  }

  // Alle sichtbaren Fragen und Antworten in der Reihenfolge des Formulars, im selben Wortlaut (für die Mail)
  function angaben(form) {
    // im Bestellformular steht diese Überschrift oberhalb des Formulars
    var zeilen = form.id === 'checklist' ? [['Rechnungsanschrift']] : [];
    form.querySelectorAll('h3, .form-group').forEach(function (el) {
      if (el.tagName === 'H3') return zeilen.push([el.textContent.trim()]);
      var label = el.querySelector('label');
      var feld = el.querySelector('input, select, textarea');
      if (!label || !feld || feld.disabled) return;
      var antwort = feld.value.trim();
      // eine nicht gewählte Pflichtauswahl bleibt leer, sonst zählt der angezeigte Text
      if (feld.tagName === 'SELECT') antwort = !feld.value && feld.required ? '' : feld.options[feld.selectedIndex].text;
      if (feld.type === 'date') antwort = antwort.split('-').reverse().join('.');
      zeilen.push([label.textContent.replace(/\s*\*\s*$/, '').trim(), antwort || '–']);
    });
    return JSON.stringify(zeilen);
  }

  function fuellen(form) {
    if (!form.elements.format_wahl) return;
    var f = form.elements;
    var wert = function (n) { return !f[n] || f[n].disabled ? '' : f[n].value.trim(); };
    var zeigen = function (bereich, an) {
      form.querySelectorAll('[data-bereich="' + bereich + '"]').forEach(function (el) {
        el.style.display = an ? '' : 'none';
        el.querySelectorAll('input, select').forEach(function (i) { i.disabled = !an; });
      });
    };
    var blatt = EINZELBLATT.indexOf(f.product.value) >= 0;
    var gebunden = MIT_BINDUNG.indexOf(f.product.value) >= 0;
    var eigenes = f.format_wahl.value === 'eigenes';
    zeigen('gebunden', gebunden);
    zeigen('seiten', !blatt);
    zeigen('klappe', gebunden && wert('klappe') === 'ja');
    zeigen('eigenes-format', eigenes);
    f.format_breite.required = f.format_hoehe.required = eigenes;
    f.seiten.required = !blatt;

    var format = eigenes ? wert('format_breite') + ' x ' + wert('format_hoehe') + ' mm' : wert('format_wahl');
    var seiten = blatt ? '1 Blatt' : (wert('seiten') ? wert('seiten') + ' Seiten' : '');
    var papier = [wert('papier'), wert('grammatur') && wert('grammatur') + ' g'].filter(Boolean).join(' ');

    // Umschlag: eine Zeile „Cover: …“, die die Schnelleingabe in die Cover-Felder einträgt
    var coverPapier = [wert('papier_cover'), wert('grammatur_cover') && wert('grammatur_cover') + ' g'].filter(Boolean).join(' ');
    var cover = [wert('farbe_cover'), coverPapier, wert('folie') ? 'Folie ' + wert('folie') + ' 1-seitig' : ''].filter(Boolean).join(', ');

    // Klappenumschlag: eigene Zeile, die die Schnelleingabe in die Felder des Klappenumschlags einträgt
    var klappePapier = [wert('papier_klappe'), wert('grammatur_klappe') && wert('grammatur_klappe') + ' g'].filter(Boolean).join(' ');
    var klappe = wert('klappe') === 'ja' ? [wert('farbe_klappe'), klappePapier].filter(Boolean).join(', ') || 'ja' : '';

    // Zeilen für die Schnelleingabe der Kalkulation (höchstens eine Zeile mit "Stichwort:",
    // sonst liest die Schnelleingabe den Text als Kundenmail und überliest den Rest)
    f.kalkulation.value = [
      wert('edition') ? wert('edition') + ' Ex' : '',
      format,
      format ? (f.orientation.value === 'Querformat' ? 'quer' : 'hoch') : '',
      seiten,
      wert('einband'),
      wert('bindung'),
      [wert('farbe'), papier].filter(Boolean).join(', '),
      cover ? 'Cover: ' + cover : '',
      klappe === 'ja' ? 'Klappenumschlag' : klappe ? 'Klappenumschlag: ' + klappe : ''
    ].filter(Boolean).join('\n');

    // Felder, die der Mail-Server erwartet
    f.format.value = format;
    f.pages.value = seiten;
    f.colors.value = wert('farbe');
    f.printing.value = !wert('farbe') ? '' : (/\/0$/.test(wert('farbe')) ? '1-seitig' : '2-seitig');
    f.material.value = papier || 'bitte beraten';
    f.description.value = [
      ['Einband', wert('einband')], ['Bindung', wert('bindung')], ['Folie', wert('folie')], ['Firma', wert('firma')], ['Wünsche', wert('wunsch')]
    ].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + ': ' + p[1]; }).join(' | ') || 'keine weiteren Angaben';

    if (f.angaben) f.angaben.value = angaben(form);

    // nur im Bestellformular
    if (f['cover-material']) {
      f['cover-material'].value = gebunden ? (coverPapier || 'noch offen') : 'ohne Cover';
      f.date.value = wert('wunschtermin').split('-').reverse().join('.');
    }
  }

  ['input', 'change', 'submit'].forEach(function (art) {
    document.addEventListener(art, function (e) {
      if (e.target.closest && e.target.closest(FORMULARE)) aktualisieren();
    }, true); // vor dem Absende-Skript
  });
  // Gatsby baut die Seite erst nach dem Laden auf
  var warten = null;
  new MutationObserver(function () {
    clearTimeout(warten);
    warten = setTimeout(aktualisieren, 50);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', aktualisieren);
  window.addEventListener('load', aktualisieren);
  warten = setTimeout(aktualisieren, 50);
})();
