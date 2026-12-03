// Anfrage- und Bestellformular: blendet passende Felder ein und füllt die versteckten Felder, die der Mail-Server erwartet.
// Die Werte entsprechen den Auswahllisten der Kalkulation.
(function () {
  if (window.anfrageFelderAktiv) return;
  window.anfrageFelderAktiv = true;

  var BUCH = ['Klebebindung', 'Hotmelt Bindung', 'PUR-Klebebindung', 'Fadenheftung', 'offene Fadenheftung', 'Schweizer Broschur', 'Japanische Bindung'];
  var HEFT = ['Rückstichheftung', 'Singerstich-Heftung', 'Fadenknoten-Rückstichheftung'];
  var JE_EINBAND = {
    '': BUCH.concat(HEFT, ['Wire-O-Bindung']),
    'Softcover': BUCH.concat(HEFT),
    'Hardcover': BUCH,
    'Softcover naked': ['offene Fadenheftung'],
    'Hardcover naked': ['offene Fadenheftung']
  };
  var MIT_COVER = ['Buch', 'Broschüre / Heft', 'Sonstiges'];
  var EINZELBLATT = ['Flyer', 'Postkarte', 'Visitenkarte', 'Plakat'];

  var FORMULARE = '#inquiry, #checklist';

  function aktualisieren() {
    document.querySelectorAll(FORMULARE).forEach(fuellen);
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
    var eigenes = f.format_wahl.value === 'eigenes';
    zeigen('cover', MIT_COVER.indexOf(f.product.value) >= 0);
    zeigen('seiten', !blatt);
    zeigen('eigenes-format', eigenes);
    zeigen('hardcover', f.einband.value.indexOf('Hardcover') === 0 && MIT_COVER.indexOf(f.product.value) >= 0);
    f.format_breite.required = f.format_hoehe.required = eigenes;
    f.seiten.required = !blatt;

    var erlaubt = JE_EINBAND[f.einband.value] || JE_EINBAND[''];
    var liste = [''].concat(erlaubt);
    // mit den vorhandenen Einträgen vergleichen: Gatsby setzt die Liste beim Aufbau der Seite zurück
    var vorhanden = Array.prototype.map.call(f.bindung.options, function (o) { return o.value; });
    if (vorhanden.join('|') !== liste.join('|')) {
      var vorher = f.bindung.value;
      f.bindung.innerHTML = '';
      liste.forEach(function (n) { f.bindung.add(new Option(n || 'noch offen', n)); });
      f.bindung.value = liste.indexOf(vorher) >= 0 ? vorher : '';
    }

    var format = eigenes ? wert('format_breite') + ' x ' + wert('format_hoehe') + ' mm' : wert('format_wahl');
    var seiten = blatt ? '1 Blatt' : (wert('seiten') ? wert('seiten') + ' Seiten' : '');
    var papier = function (sorte, gramm) {
      return [sorte === 'anderes' ? '' : sorte, gramm ? gramm + ' g' : ''].filter(Boolean).join(' ');
    };
    var inhalt = papier(wert('papier'), wert('grammatur'));
    var cover = [wert('cover_farbe'), papier(wert('cover_papier'), wert('cover_grammatur'))].filter(Boolean);
    var folie = wert('folie') ? 'Folie ' + wert('folie') + ' 1-seitig' : '';
    if (folie && cover.length) cover.push(folie);

    // Zeilen für die Schnelleingabe der Kalkulation. Nur die letzte darf "Cover:" heißen: Mit zwei
    // "Stichwort:"-Zeilen liest die Schnelleingabe den Text als Kundenmail und überliest den Rest.
    var zeilen = [
      wert('edition') ? wert('edition') + ' Ex' : '',
      format,
      format ? (f.orientation.value === 'Querformat' ? 'quer' : 'hoch') : '',
      seiten,
      wert('einband'),
      wert('bindung'),
      [wert('farbe'), inhalt].filter(Boolean).join(', '),
      wert('tarif'),
      wert('datencheck') ? 'Datencheck' : '',
      cover.length ? 'Cover: ' + cover.join(', ') : folie
    ].filter(Boolean);

    f.format.value = format;
    f.pages.value = seiten;
    f.colors.value = wert('farbe');
    f.printing.value = !wert('farbe') ? '' : (/\/0$/.test(wert('farbe')) ? '1-seitig' : '2-seitig');
    f.material.value = wert('papier') === 'anderes' ? ('anderes Papier ' + inhalt).trim() : inhalt;
    f.kalkulation.value = zeilen.join('\n');

    var beschreibung = [
      ['Einband', wert('einband')], ['Bindung', wert('bindung')],
      ['Cover', [wert('cover_farbe'), wert('cover_papier'), wert('cover_grammatur') && wert('cover_grammatur') + ' g'].filter(Boolean).join(', ')],
      ['Folie', wert('folie')], ['Vor-/Nachsatz', wert('vorsatz')], ['Kapitalband', wert('kapital')],
      ['Lesezeichen', wert('lesezeichen')], ['Prägung', wert('praegung')], ['Firma', wert('firma')], ['Kundennummer', wert('kundennummer')],
      ['Liefertarif', wert('tarif')], ['Datencheck', wert('datencheck')], ['Sonderwünsche', wert('wunsch')]
    ].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + ': ' + p[1]; });
    f.description.value = beschreibung.join(' | ');

    // nur im Bestellformular
    if (f['cover-material']) {
      var mitCover = MIT_COVER.indexOf(f.product.value) >= 0;
      var coverPapier = [wert('cover_papier') === 'anderes' ? 'anderes Papier' : wert('cover_papier'),
        wert('cover_grammatur') && wert('cover_grammatur') + ' g'].filter(Boolean).join(' ');
      f['cover-material'].value = mitCover ? coverPapier || 'noch offen' : 'ohne Cover';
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
