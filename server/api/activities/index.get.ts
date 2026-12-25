import { getInclusionsFromParam } from '#server/utils/activityInclusionsFromParam'
import { augmentActivityPasses } from '#server/utils/augmentActivityPasses'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)

  const inclusion = getInclusionsFromParam(event)

  try {
    const activities = await ActivitySchema.find(
      { athlete: user.id, geojson: { $exists: true, $not: { $eq: {} } } },
      inclusion
    )
      .sort({ start_date: -1 })
      .lean()

    if (!activities) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Bad request',
        message: 'No activities',
      })
    }

    if (inclusion.passes === 1) {
      return activities.map((activity) => ({ ...activity, passes: augmentActivityPasses(activity?.passes || []) }))
    }

    return activities
  } catch (error) {
    return error
  }
})
