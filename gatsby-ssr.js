import React from "react"

export const onRenderBody = ({ setPostBodyComponents }) => {
	// jQuery kommt aus src/components/meta.js; beide Dateien liegen auf dem eigenen Server
	setPostBodyComponents([
		<script key={0} src="/scripts/vendor/bootstrap-3.4.1.min.js" defer></script>
	])
}
