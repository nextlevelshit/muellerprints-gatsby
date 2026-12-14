// Google-Karte erst auf Wunsch laden: vorher geht nichts an Google
import React, { useState } from "react"

export default function Karte({ src, titel }) {
	const [geladen, setGeladen] = useState(false)

	if (geladen) {
		return <iframe width="100%" height="500px" frameBorder="0" scrolling="no" title={titel} src={src} />
	}

	return (
		<div style={{ height: 500, display: "flex", flexDirection: "column", alignItems: "center",
			justifyContent: "center", textAlign: "center", padding: 20, border: "1px solid" }}>
			<p style={{ maxWidth: 460 }}>Beim Laden der Karte werden Daten (z.B. Ihre IP-Adresse) an Google übertragen,
				und Google kann Cookies setzen. <a href="/disclaimer">Datenschutzerklärung</a></p>
			<button type="button" className="btn btn-primary" onClick={() => setGeladen(true)}>
				Karte von Google Maps laden
			</button>
		</div>
	)
}
