import { getInclusionsFromParam } from '#server/utils/activityInclusionsFromParam'
import { augmentActivityPasses } from '#server/utils/augmentActivityPasses'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)

  const inclusion = getInclusionsFromParam(event)

  try {
    const activity = await ActivitySchema.findOne(
      { garminid: event.context.params?.id, athlete: user.id },
      inclusion
    ).lean()

    if (!activity) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Not found',
        message: 'Activity not found',
      })
    }

    if (inclusion.passes === 1) {
      return { ...activity, passes: augmentActivityPasses(activity.passes ?? []) }
    }

    return activity
  } catch (error) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not found',
      message: 'Activity not found',
    })
  }
})
