import type {
  ProcessActivityPassesData,
  ProcessActivityPassesResult,
  ProcessActivityPassesName,
} from '#server/queues/processActivityPasses'
import type { Athlete, Countries } from '~~/types'

import { defineWorker } from '#processor'
import * as turf from '@turf/turf'
import { AthleteSchema } from '#server/models/athlete.schema'
import { ActivitySchema } from '#server/models/activity.schema'

export default defineWorker<ProcessActivityPassesName, ProcessActivityPassesData, ProcessActivityPassesResult>({
  name: 'processActivityPasses',
  async processor(job) {
    const beginAt = Date.now()

    try {
      const athleteId = job.data.athleteId
      const activityGarminId = job.data.activityGarminId

      let athlete = (await AthleteSchema.findById(athleteId)) as Athlete
      if (!athlete) throw new Error('Athlete was not found')

      const existingActivity = await ActivitySchema.findOne({ garminid: activityGarminId }).lean()

      if (!existingActivity) throw new Error('Activity not found')
      if (existingActivity.passes) throw new Error('Passes already computed')

      const passes = await compute_passes(existingActivity.geojson)

      const dbGeoData = {
        passes: passes,
      }

      await ActivitySchema.updateOne({ garminid: activityGarminId }, dbGeoData)

      return { processedAt: beginAt, finishedProcessingAt: Date.now(), status: 'success' }
    } catch (err) {
      console.error(err)
      return { processedAt: beginAt, finishedProcessingAt: Date.now(), status: 'error' }
    }
  },
  options: {
    lockDuration: 180_000,
    stalledInterval: 60_000,
  },
})

const computeIntersections = (trackGeoJson: any, mapGeoJson: any) => {
  const returnVal = {} as { [key: string]: { distance: number } }

  const chunkSizeKm = 0.01 // 10 m
  const chunks = turf.lineChunk(trackGeoJson, chunkSizeKm) // FeatureCollection<LineString>

  for (const chunk of chunks.features) {
    const firstCord = chunk.geometry.coordinates[0]
    const lastCord = chunk.geometry.coordinates[chunk.geometry.coordinates.length - 1]

    if (!firstCord || !lastCord) continue

    const chunkMidpoint = turf.midpoint(firstCord, lastCord)

    const intersection = mapGeoJson.features.find((poly: any) => turf.booleanPointInPolygon(chunkMidpoint, poly))

    if (!intersection) continue

    const intersectionISO3166 =
      intersection.properties.ISO_3166_2 || intersection.properties.ISO_3166_1 || intersection.properties.ISO_A2_EH

    const chunkLength = turf.length(chunk, { units: 'meters' })

    if (!returnVal[intersectionISO3166]) {
      returnVal[intersectionISO3166] = {
        distance: 0,
      }
    }
    returnVal[intersectionISO3166].distance = returnVal[intersectionISO3166].distance + chunkLength
  }

  return returnVal
}

const compute_passes = async (geojson: any): Promise<string[]> => {
  const passes = []
  const assets = useStorage('assets/server/geofiles')
  // @ts-ignore
  const GEOJSON_COUNTRIES = JSON.parse(Buffer.from(await assets.getItemRaw('countries.geojson')).toString('utf8'))

  const countries = computeIntersections(geojson, GEOJSON_COUNTRIES) as Countries

  for (const countryISO in countries) {
    const country = countries[countryISO]
    if (!country) continue

    if (['AT', 'BE', 'CH', 'DE', 'FR', 'IT'].includes(countryISO)) {
      const GEOJSON_PASSES = JSON.parse(
        // @ts-ignore
        Buffer.from(await assets.getItemRaw(`passes_${countryISO.toLowerCase()}.geo.json`)).toString('utf8')
      )
      passes.push(...computePointIntersections(geojson, GEOJSON_PASSES))
    }
  }

  return [...new Set(passes)]
}

const computePointIntersections = (trackGeoJson: any, mapGeoJson: any): string[] => {
  const crossed_paesse = []

  const tolerance = 10 // metres
  const options = { units: 'meters' } as const

  for (const pt of mapGeoJson.features) {
    const dist = turf.pointToLineDistance(pt, trackGeoJson.features[0], options)
    if (dist <= tolerance) crossed_paesse.push(pt.id)
  }

  return crossed_paesse
}
