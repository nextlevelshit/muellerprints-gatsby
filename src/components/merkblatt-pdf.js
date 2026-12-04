// Kleiner PDF-Schreiber für das Merkblatt 1:1: eine Seite in Millimetern, Rechtecke, Linien und Text (Helvetica).
// teile: {art: "rect", x, y, b, h, fuell, linie, strich} | {art: "line", x1, y1, x2, y2, farbe, strich}
//        | {art: "text", x, y, text, groesse, anker, fett, dreh}   (y nach unten, wie in SVG)

const PT = 72 / 25.4
const SONDERZEICHEN = { "–": 0x96, "’": 0x92, "„": 0x84, "“": 0x93 }

const zahl = z => Number(z.toFixed(3)).toString()
const rgb = hex => [1, 3, 5].map(i => zahl(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ")

// WinAnsi: ein Byte je Zeichen
const kodiert = text => Array.from(text, z => {
	const code = SONDERZEICHEN[z] ?? z.charCodeAt(0)
	const c = String.fromCharCode(code < 256 ? code : 63)
	return "()\\".includes(c) ? `\\${c}` : c
}).join("")

function breiteVon(text, groesse, fett) {
	const ctx = document.createElement("canvas").getContext("2d")
	ctx.font = `${fett ? "bold " : ""}100px Helvetica, Arial, sans-serif`
	return ctx.measureText(text).width * groesse / 100
}

export function pdf(breite, hoehe, teile) {
	const inhalt = [`${zahl(PT)} 0 0 ${zahl(-PT)} 0 ${zahl(hoehe * PT)} cm`]
	for (const t of teile) {
		if (t.art === "rect") {
			inhalt.push(`${rgb(t.fuell)} rg ${rgb(t.linie)} RG ${zahl(t.strich)} w ${zahl(t.x)} ${zahl(t.y)} ${zahl(t.b)} ${zahl(t.h)} re B`)
		} else if (t.art === "line") {
			inhalt.push(`${rgb(t.farbe)} RG ${zahl(t.strich)} w ${zahl(t.x1)} ${zahl(t.y1)} m ${zahl(t.x2)} ${zahl(t.y2)} l S`)
		} else {
			const b = breiteVon(t.text, t.groesse, t.fett)
			const versatz = t.anker === "middle" ? b / 2 : t.anker === "end" ? b : 0
			const matrix = t.dreh
				? `0 -1 -1 0 ${zahl(t.x)} ${zahl(t.y + versatz)}`
				: `1 0 0 -1 ${zahl(t.x - versatz)} ${zahl(t.y)}`
			inhalt.push(`0 0 0 rg BT /${t.fett ? "F2" : "F1"} ${zahl(t.groesse)} Tf ${matrix} Tm (${kodiert(t.text)}) Tj ET`)
		}
	}
	const strom = inhalt.join("\n")
	const schrift = name => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`
	const objekte = [
		"<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>",
		"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
		`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${zahl(breite * PT)} ${zahl(hoehe * PT)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
		`<< /Length ${strom.length} >>\nstream\n${strom}\nendstream`,
		schrift("Helvetica"),
		schrift("Helvetica-Bold"),
	]
	let datei = "%PDF-1.4\n"
	const stellen = objekte.map((objekt, i) => {
		const stelle = datei.length
		datei += `${i + 1} 0 obj\n${objekt}\nendobj\n`
		return stelle
	})
	const xref = datei.length
	datei += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n`
	datei += stellen.map(s => `${String(s).padStart(10, "0")} 00000 n \n`).join("")
	datei += `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
	return Uint8Array.from(datei, z => z.charCodeAt(0))
}
