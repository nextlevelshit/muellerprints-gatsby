// Hardcover-Rechner (Ganzleinen · Papierbezug), übernommen aus Flimnap (app/einbanddecke.py):
// Bezug = (2 × Deckelbreite + 2 × Falz + Rückeneinlage + 2 × Einschlag) × (Höhe + 2 × Einschlag)
import React, { useState } from "react"
import { pdf } from "./merkblatt-pdf"

// Feld: [Name, Beschriftung, Vorgabe in mm, kleinster Wert, größter Wert]
const FELDER = [
	["buchbreite", "Breite Buchblock", 210, 4, 2000],
	["buchhoehe", "Höhe Buchblock", 297, 1, 2000],
	["ruecken", "Rückenstärke", 20, 1, 2000],
	["falz", "Falz", 8, 0, 100],
	["einschlag", "Einschlag je Seite", 15, 0, 100],
]

// Regeln der Buchbinderei (wie in Flimnap): Deckel je 3 mm schmaler als die Buchseite, oben und unten je 2,5 mm höher
const DECKEL_BREITE_ABZUG = 3
const DECKEL_HOEHE_ZUGABE = 2.5

const VORSCHAU = [620, 430]
const SCHRIFT = 13
const PAPPE = ["#cbd5e1", "#64748b"]
const BEZUG = ["#fde68a", "#ca8a04"]
const MASS = "#378add"

const mm = wert => wert.toFixed(1).replace(".", ",")
const kurz = wert => mm(wert).replace(/,0$/, "")

// Leeres Feld = Vorgabe, Komma erlaubt
export function masse(eingaben) {
	const m = {}
	for (const [feld, name, vorgabe, kleinst, groesst] of FELDER) {
		const roh = String(eingaben[feld] ?? "").trim().replace(",", ".")
		const zahl = roh ? Number(roh) : vorgabe
		if (!Number.isFinite(zahl)) return { fehler: `${name}: bitte eine Zahl eintragen.` }
		if (zahl < kleinst || zahl > groesst)
			return { fehler: `${name}: erlaubt sind ${mm(kleinst)} bis ${mm(groesst)} mm.` }
		m[feld] = zahl
	}
	m.deckelbreite = m.buchbreite - DECKEL_BREITE_ABZUG
	m.hoehe = m.buchhoehe + 2 * DECKEL_HOEHE_ZUGABE
	m.rueckeneinlage = m.ruecken
	m.bezugBreite = 2 * m.deckelbreite + 2 * m.falz + m.rueckeneinlage + 2 * m.einschlag
	m.bezugHoehe = m.hoehe + 2 * m.einschlag
	return m
}

// Zeichnung samt Bemaßung als Liste von Formen. s = Einheiten je Millimeter, SCHRIFT = Schriftgröße in Einheiten.
// Dieselbe Liste dient der Bildschirmansicht (SVG) und dem Merkblatt 1:1 (PDF).
function zeichnung(m, s, SCHRIFT) {
	const { deckelbreite: w, hoehe: h, rueckeneinlage: rueck, falz: f, einschlag: e, bezugBreite: breite, bezugHoehe: hoehe } = m
	const ox = 5.2 * SCHRIFT, oy = 4.6 * SCHRIFT
	const X = v => ox + v * s
	const Y = v => oy + v * s
	const teile = []
	const rechteck = (x, y, b, ho, farbe) => teile.push(
		{ art: "rect", x, y, b, h: ho, fuell: farbe[0], linie: farbe[1], strich: SCHRIFT / 14 })
	const linie = (x1, y1, x2, y2) => teile.push({ art: "line", x1, y1, x2, y2, farbe: MASS, strich: SCHRIFT / 14 })
	const text = (x, y, inhalt, anker = "start", fett = false, dreh = false) => teile.push(
		{ art: "text", x, y, text: inhalt, groesse: SCHRIFT, anker, fett, dreh })
	const waagerecht = (x1, x2, y) => {
		linie(X(x1), y, X(x2), y)
		for (const x of [x1, x2]) linie(X(x), y - 0.3 * SCHRIFT, X(x), y + 0.3 * SCHRIFT)
	}
	const senkrecht = (y1, y2, x) => {
		linie(x, Y(y1), x, Y(y2))
		for (const y of [y1, y2]) linie(x - 0.3 * SCHRIFT, Y(y), x + 0.3 * SCHRIFT, Y(y))
	}
	const beschriftet = (x1, x2, y, inhalt) => {
		waagerecht(x1, x2, y)
		const woerter = inhalt.split(" ")
		const passt = inhalt.length * 0.56 * SCHRIFT <= (x2 - x1) * s
		text(X((x1 + x2) / 2), y - 0.4 * SCHRIFT, passt ? inhalt : woerter[woerter.length - 2], "middle")
	}

	// Bezug, darauf die Deckelpappen und die Rückeneinlage
	rechteck(ox, oy, breite * s, hoehe * s, BEZUG)
	const deckel1 = e, einlage = e + w + f, deckel2 = e + w + 2 * f + rueck
	for (const [x, b] of [[deckel1, w], [einlage, rueck], [deckel2, w]]) rechteck(X(x), Y(e), b * s, h * s, PAPPE)

	// Titelstand: von außen gesehen liegt U4 links und U1 rechts
	for (const [x, seite, richtung] of [[deckel1, "U4", "rechts"], [deckel2, "U1", "links"]]) {
		[seite, "Optische Mitte", `4 mm nach ${richtung}`].forEach((zeile, i) =>
			text(X(x + w / 2), Y(e + h / 2) + (i * 1.4 - 1) * SCHRIFT, zeile, "middle", i === 0))
	}

	// oben: Deckel, Rückeneinlage, Deckel; darüber die beiden Falze
	const reihe1 = oy - 0.8 * SCHRIFT, reihe2 = oy - 2.7 * SCHRIFT
	beschriftet(deckel1, deckel1 + w, reihe1, `Deckel ${kurz(w)} mm`)
	waagerecht(einlage, einlage + rueck, reihe1)
	text(X(einlage + rueck / 2), reihe1 - 0.4 * SCHRIFT, kurz(rueck), "middle", true)
	beschriftet(deckel2, deckel2 + w, reihe1, `Deckel ${kurz(w)} mm`)
	for (const [x, anker, versatz] of [[deckel1 + w, "end", 0.3], [einlage + rueck, "start", -0.3]]) {
		waagerecht(x, x + f, reihe2)
		text(X(x + f / 2) + versatz * SCHRIFT, reihe2 - 0.4 * SCHRIFT, `Falz ${kurz(f)}`, anker)
	}
	// links Einschlag, rechts Höhe von Deckel und Bezug
	senkrecht(0, e, ox - 0.7 * SCHRIFT)
	text(ox - 1.2 * SCHRIFT, Y(e / 2) + 0.35 * SCHRIFT, `${kurz(e)} mm`, "end")
	for (const [abstand, von, bis, inhalt] of [[1.0, e, e + h, `Deckel ${kurz(h)} mm`], [3.3, 0, hoehe, `Bezug ${kurz(hoehe)} mm`]]) {
		const x = ox + breite * s + abstand * SCHRIFT
		senkrecht(von, bis, x)
		text(x + 1.15 * SCHRIFT, Y((von + bis) / 2), inhalt, "middle", false, true)
	}
	// unten: Gesamtbreite des Bezugs
	const unten = oy + hoehe * s + 1.9 * SCHRIFT
	beschriftet(0, breite, unten, `Bezug ${kurz(breite)} mm`)

	return { teile, breite: ox + breite * s + 5.4 * SCHRIFT, hoehe: unten + 0.8 * SCHRIFT, ox }
}

function Zeichnung({ m }) {
	const s = Math.min(VORSCHAU[0] / m.bezugBreite, VORSCHAU[1] / m.bezugHoehe)
	const { teile, breite, hoehe } = zeichnung(m, s, SCHRIFT)
	return (
		<div className="ed-rahmen" style={{ "--ed-breite": `${breite}px` }}>
		<svg viewBox={`0 0 ${breite} ${hoehe}`} width={breite} role="img" aria-label="Zeichnung der Einbanddecke"
			style={{ display: "block", height: "auto", margin: "0 auto" }}>
			{teile.map((t, i) => t.art === "rect"
				? <rect key={i} x={t.x} y={t.y} width={t.b} height={t.h} fill={t.fuell} stroke={t.linie} strokeWidth={t.strich} />
				: t.art === "line"
					? <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.farbe} strokeWidth={t.strich} />
					: <text key={i} x={t.x} y={t.y} fill="#000" fontFamily="Helvetica,Arial,sans-serif" fontSize={t.groesse}
						textAnchor={t.anker} fontWeight={t.fett ? "bold" : "normal"}
						transform={t.dreh ? `rotate(-90 ${t.x} ${t.y})` : undefined}>{t.text}</text>)}
		</svg>
		</div>
	)
}

// Merkblatt 1:1: Zeichnung in Originalgröße, darunter Legende, Zuschnitt und ein Kontrollmaß
function merkblattLaden(m, zuschnitt) {
	const schrift = 4.2
	const bild = zeichnung(m, 1, schrift)
	const { teile, ox } = bild
	let y = bild.hoehe + 2 * schrift
	const text = (inhalt, groesse = schrift, fett = false, x = ox) =>
		teile.push({ art: "text", x, y, text: inhalt, groesse, anker: "start", fett, dreh: false })
	const linie = (x1, y1, x2, y2) => teile.push({ art: "line", x1, y1, x2, y2, farbe: "#000000", strich: 0.3 })

	text(`Hardcover-Überzug · Buchblock ${kurz(m.buchbreite)} × ${kurz(m.buchhoehe)} mm · Rücken ${kurz(m.ruecken)} mm`, schrift * 1.4, true)
	y += 0.6 * schrift
	for (const [name, farbe] of [["Deckel und Rückeneinlage", PAPPE], ["Bezug mit Einschlag", BEZUG]]) {
		y += 1.7 * schrift
		teile.push({ art: "rect", x: ox, y: y - schrift, b: 1.3 * schrift, h: 1.2 * schrift, fuell: farbe[0], linie: farbe[1], strich: 0.3 })
		text(name, schrift, false, ox + 2 * schrift)
	}
	y += 2.6 * schrift
	text("Zuschnitt (Breite × Höhe)", schrift * 1.15, true)
	for (const [teil, breite, hoehe] of zuschnitt) {
		y += 1.5 * schrift
		text(`${teil}: ${mm(breite)} × ${mm(hoehe)} mm`)
	}
	y += 3 * schrift
	linie(ox, y, ox + 100, y)
	linie(ox, y - 2, ox, y + 2)
	linie(ox + 100, y - 2, ox + 100, y + 2)
	y += 1.7 * schrift
	text("Maßstab 1:1 – Kontrollmaß: diese Linie muss im Ausdruck genau 100 mm lang sein.")

	const daten = pdf(Math.max(bild.breite, 190), y + 3 * schrift, teile)
	const adresse = URL.createObjectURL(new Blob([daten], { type: "application/pdf" }))
	const link = document.createElement("a")
	link.href = adresse
	link.download = `Merkblatt_Hardcover_${kurz(m.buchbreite)}x${kurz(m.buchhoehe)}_R${kurz(m.ruecken)}.pdf`
	document.body.appendChild(link)
	link.click()
	link.remove()
	setTimeout(() => URL.revokeObjectURL(adresse), 10000)
}

const legende = farbe => ({
	display: "inline-block", width: 14, height: 14, marginRight: 6, verticalAlign: "-2px",
	background: farbe[0], border: `1px solid ${farbe[1]}`,
})

export default function Einbanddecke() {
	const [eingaben, setEingaben] = useState({})
	const m = masse(eingaben)
	const zuschnitt = m.fehler ? [] : [
		["2 × Deckelpappen", m.deckelbreite, m.hoehe],
		["1 × Rückeneinlage", m.rueckeneinlage, m.hoehe],
		["1 × Bezug mit Einschlag", m.bezugBreite, m.bezugHoehe],
	]

	return (
		<div className="ed">
			<style>{".ed-feld, .ed-feld::placeholder { color: #fff !important; opacity: 1; }"}</style>
			<form className="ed-eingaben" onSubmit={event => event.preventDefault()}>
				{FELDER.map(([feld, name, vorgabe]) => (
					<div key={feld}>
						<label htmlFor={`ed-${feld}`}>{name}</label>
						<span className="ed-mm">
						<input type="text" inputMode="decimal" className="form-control ed-feld" id={`ed-${feld}`} name={feld}
							placeholder={String(vorgabe)} value={eingaben[feld] ?? ""}
							onChange={event => {
								const wert = event.target.value
								setEingaben(alt => ({ ...alt, [feld]: wert }))
							}} />
						<i aria-hidden="true">mm</i>
						</span>
					</div>
				))}
			</form>
			<p className="ed-hinweis">Die Deckel werden automatisch berechnet: 3 mm schmaler als der Buchblock, oben und unten je
				2,5 mm höher. Rückeneinlage = Rückenstärke.</p>
			<div aria-live="polite">
				{m.fehler ? (
					<p role="alert" className="alert alert-danger">{m.fehler}</p>
				) : (
					<>
						<p className="ed-legende">
							<span><i style={legende(PAPPE)} />Deckel und Rückeneinlage</span>
							<span><i style={legende(BEZUG)} />Bezug mit Einschlag</span>
						</p>
						<Zeichnung m={m} />
						<div className="ed-unten">
							<div className="ed-zuschnitt">
								<h4>Zuschnitt (Breite × Höhe)</h4>
								{zuschnitt.map(([teil, breite, hoehe]) => (
									<div key={teil} style={{ display: "flex", justifyContent: "space-between" }}>
										<span>{teil}</span>
										<span>{mm(breite)} × {mm(hoehe)} mm</span>
									</div>
								))}
							</div>
							<button type="button" className="btn btn-primary" onClick={() => merkblattLaden(m, zuschnitt)}>
								Merkblatt 1:1 (PDF)
							</button>
						</div>
					</>
				)}
			</div>
		</div>
	)
}
