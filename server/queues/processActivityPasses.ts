import { defineQueue } from '#processor'
import type { ObjectId } from 'mongoose'

export type ProcessActivityPassesName = 'processActivityPasses'
export type ProcessActivityPassesData = { athleteId: ObjectId; activityGarminId: number; garminActivity: object | null }
export type ProcessActivityPassesResult = {
  processedAt: number
  finishedProcessingAt: number
  status: 'success' | 'error'
}

export default defineQueue<ProcessActivityPassesData, ProcessActivityPassesResult, ProcessActivityPassesName>({
  name: 'processActivityPasses',
  options: {},
})
