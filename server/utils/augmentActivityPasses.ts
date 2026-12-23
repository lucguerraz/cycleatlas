import countriesData from '@/assets/dictionaries/countries.json'
import passesAT from '#server/assets/geofiles/passes_at.geo.json'
import passesBE from '#server/assets/geofiles/passes_be.geo.json'
import passesCH from '#server/assets/geofiles/passes_ch.geo.json'
import passesDE from '#server/assets/geofiles/passes_de.geo.json'
import passesFR from '#server/assets/geofiles/passes_fr.geo.json'
import passesIT from '#server/assets/geofiles/passes_it.geo.json'

const countries = countriesData as { [key: string]: string }
const allPasses = {
  AT: passesAT,
  BE: passesBE,
  CH: passesCH,
  DE: passesDE,
  FR: passesFR,
  IT: passesIT,
} as {
  [key: string]: GeoJSON.FeatureCollection<
    GeoJSON.Point,
    {
      '@id': string
      name: string
      name_lang: string
      ele: number
    }
  >
}

export const augmentActivityPasses = (passes: string[]) => {
  const geoJSONpasses: GeoJSON.FeatureCollection<
    GeoJSON.Point,
    {
      '@id': string
      name: string
      name_lang: string
      ele: number
      countries: string[]
    }
  > = { type: 'FeatureCollection', features: [] }

  passes.forEach((pass) => {
    let fullPass:
      | undefined
      | GeoJSON.Feature<
          GeoJSON.Point,
          { '@id': string; name: string; name_lang: string; ele: number; countries: string[] }
        >

    for (const countryISO in allPasses) {
      const countryPasses = allPasses[countryISO]
      if (!countryPasses) continue

      const match = countryPasses.features.find((p) => p.properties['@id'] === pass)
      if (!match) continue

      if (fullPass === undefined) {
        fullPass = { ...match, properties: { ...match.properties, countries: [] as string[] } }
      }
      if (fullPass !== undefined) {
        fullPass.properties.countries.push(countries[countryISO] || '')
      }
    }
    if (fullPass) geoJSONpasses.features.push(fullPass)
  })

  return geoJSONpasses
}
