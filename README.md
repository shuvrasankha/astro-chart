# Birth chart reader

An astrology birth chart in the browser. Enter a date, time and place of birth to get a zodiac wheel, Sun, Moon and rising signs, houses and today's transits, plus Vedic astrology: North Indian kundli charts (Rashi, Navamsa, Chandra), nakshatras, Vimshottari dashas, dosha and yoga checks such as Manglik, Kaal Sarp and Sade Sati, and two-person kundli matching (Guna Milan).

Available in English, Hindi, Bengali, Marathi and Tamil. The translations are machine-written and have not been reviewed by native speakers.

Everything is computed in the browser; birth details are not sent anywhere. Place search sends only the text you type to OpenStreetMap's Nominatim.

## Claude reading and questions

On claude.ai the page uses the viewer's own Claude account. On this site, a visitor pastes their own Anthropic API key (from https://console.anthropic.com/settings/keys). The key stays in that browser's local storage and is sent only to api.anthropic.com, using the official Anthropic SDK loaded from jsDelivr (pinned to @anthropic-ai/sdk 1.20.0). Usage is billed to the visitor's Anthropic account.

## Credits

- Planet positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT)
- Street map: [Leaflet](https://leafletjs.com) (BSD-2) with tiles and place search from [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL)
- World outline for the offline map: [Natural Earth](https://www.naturalearthdata.com) (public domain) via world-atlas
- Stars and constellation lines for the birth sky: [d3-celestial](https://github.com/ofrohn/d3-celestial) data (BSD-3)
- Fonts: Fraunces, Inter, Noto Sans and Tiro from Google Fonts (SIL Open Font License)

Interpretations follow traditional astrology and are for reflection and fun, not fact or advice.
