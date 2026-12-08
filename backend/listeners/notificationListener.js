import parcelEvents from '../events/parcelEvents.js'

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} tracking=${trackingId} destination=${destinationCity} email=${customerEmail}`)
    await delay(2000)
    console.log(`[NOTIFY] done ${new Date().toISOString()} tracking=${trackingId}`)
  } catch (error) {
    console.error(`[NOTIFY] error ${new Date().toISOString()} ${error.message}`)
  }
})
