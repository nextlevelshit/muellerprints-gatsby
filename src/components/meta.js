import React from "react"
import Helmet from "react-helmet"
import config from "../../config/site-config"

const Meta = ({ pagePath = "", pageSEO }) => {
	let title
	let description
	let image
	const prefix = config.pathPrefix === "/" ? "" : config.pathPrefix
	const baseUrl = config.siteUrl + prefix
	const url = baseUrl + pagePath

	title = pageSEO?.title ? `${config.siteTitlePrefix} ${pageSEO.title}` : config.siteTitleAlt
	description = pageSEO?.description ?? config.siteDescription
	image = baseUrl + (pageSEO?.image ?? config.siteBanner)

	const schemaOrgJSONLD = {
        "@context": "http://schema.org",
        "@graph": [
			{
				"@context": "https://schema.org",
				"@type": "WebSite",
				"@id": url,
				url,
				name: title,
				description: config.siteDescription,
				alternateName: config.siteTitleAlt ?? "",
				author: {
					"@type": "Person",
					name: config.siteAuthor,
				},
				publisher: {
					"@type": "Organization",
					name: config.siteAuthor,
					logo: {
						"@type": "ImageObject",
						url: baseUrl + config.siteLogo,
					},
				},
				isPartOf: baseUrl,
				mainEntityOfPage: {
					"@type": "WebSite",
					"@id": url,
				},
			},
		]
	}

	return (
		<Helmet>
			<html lang={config.siteLanguage} />
			<title>{title}</title>
			<meta name="description" content={description} />
			<meta name="image" content={image} />
			<script type="application/ld+json">{JSON.stringify(schemaOrgJSONLD)}</script>
			<meta property="og:locale" content={config.siteLanguage} />
			<meta property="og:site_name" content={config.siteBrand ?? ""} />
			<meta property="og:url" content={url} />
			<meta property="og:title" content={title} />
			<meta property="og:type" content={"website"} />
			<meta property="og:description" content={description} />
			<meta property="og:image" content={image} />
			<meta name="twitter:card" content={"summary_large_image"} />
			<meta name="twitter:title" content={title} />
			<meta name="twitter:url" content={url} />
			<meta name="twitter:description" content={description} />
			<meta name="twitter:image" content={image} />
			<script
				src="/scripts/vendor/jquery-3.6.2.min.js"></script>
			<script type="text/javascript" src="/scripts/scroll-top.js" />
			<script type="text/javascript" src="/scripts/anfrage-felder.js?v=2" />
			<script type="text/javascript" src="/scripts/send-inquiry.js?v=2" />
			<script type="text/javascript" src="/scripts/send-checklist.js?v=2" />
		</Helmet>

	)
}

// https://stackoverflow.com/questions/22658015/bootstrap-throws-uncaught-error-bootstraps-javascript-requires-jquery

export default Meta
