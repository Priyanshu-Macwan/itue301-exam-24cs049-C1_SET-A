export default function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint()
  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6
    console.log(`[${req.method}] [${req.originalUrl.split('?')[0]}] [${res.statusCode}] [${elapsedMs.toFixed(2)}ms]`)
  })
  next()
}
