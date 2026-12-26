#!/usr/bin/env node
/**
 * Draws the city maps trips.yml asks for (mapView: city) that the media host
 * does not have yet, with maptoposter.
 *
 *   node scripts/sync-city-maps.mjs --dry-run      list what is missing, draw nothing
 *   node scripts/sync-city-maps.mjs                draw it into .city-maps/ for review
 *   node scripts/sync-city-maps.mjs --upload       draw it and put it on the media bucket
 *   ... --only=ID,...                              just these trips
 *
 * .github/workflows/city-maps.yml runs it with --upload when trips.yml changes.
 * To draw by hand, point MAPTOPOSTER_DIR at a checkout of maptoposter and
 * MAPTOPOSTER_PYTHON at a Python with its requirements installed.
 *
 * A map is never redrawn once it is on the host: its file name carries a hash
 * of its settings, so changing them asks for a new file.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import sharp from 'sharp'
import YAML from 'yaml'
import { isEntryEnabled } from '../../src/config/entryStatus.ts'
import { CITY_MAP_STYLE, cityMapKey, normalizeCityMap } from '../src/lib/cityMaps.ts'
import { MEDIA_BASE } from '../src/lib/tripCovers.ts'

const BLOGS = path.resolve(import.meta.dirname, '..')
const ROOT = path.resolve(BLOGS, '..')
const TRIPS_PATH = path.join(BLOGS, 'src/content/travel/trips.yml')
const LOCAL_DIR = path.join(BLOGS, '.city-maps')
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

main().catch((error) => {
  console.error(`sync-city-maps: ${error.message}`)
  process.exit(1)
})

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const trips = (YAML.parse(fs.readFileSync(TRIPS_PATH, 'utf8'))?.trips ?? [])
    .filter((trip) => trip?.mapView === 'city' && isEntryEnabled(trip))
    .filter((trip) => !options.only || options.only.includes(trip.id))
  const failed = []
  let current = 0
  let made = 0

  // One at a time, to go easy on OpenStreetMap's shared servers.
  for (const trip of trips) {
    try {
      const key = cityMapKey(trip.id, trip.cityMap)
      if (!key) throw new Error(`cityMap needs place, lat and lng, and a radius up to ${CITY_MAP_STYLE.maxRadius} km`)
      if (await exists(key)) {
        current += 1
        continue
      }
      if (options.dryRun) {
        console.log(`  would draw ${key}`)
        made += 1
        continue
      }
      const image = await draw(normalizeCityMap(trip.cityMap))
      if (options.upload) {
        upload(key, image)
        if (!(await exists(key))) throw new Error('not on the media host after the upload')
      } else {
        fs.mkdirSync(LOCAL_DIR, { recursive: true })
        fs.writeFileSync(path.join(LOCAL_DIR, path.basename(key)), image)
      }
      console.log(`  ${options.upload ? 'uploaded' : 'drew'} ${key} (${Math.round(image.length / 1024)} KB)`)
      made += 1
    } catch (error) {
      console.error(`  FAILED ${trip.id}: ${error.message}`)
      failed.push(trip.id)
    }
  }

  console.log(`sync-city-maps: ${current} already on the host, ${made} ${options.dryRun ? 'to draw' : 'drawn'}, ${failed.length} failed.`)
  if (failed.length) process.exit(1)
}

function parseArgs(args) {
  const options = { dryRun: false, upload: false, only: null }
  for (const arg of args) {
    if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--upload') options.upload = true
    else if (arg.startsWith('--only=')) {
      options.only = arg.slice('--only='.length).split(',').map((id) => id.trim()).filter(Boolean)
    } else throw new Error(`unknown option ${arg}`)
  }
  if (options.dryRun && options.upload) throw new Error('--dry-run and --upload do not go together')
  return options
}

/** Run maptoposter for one city and return its map as WebP. */
async function draw({ place, region, lat, lng, radius }) {
  const generator = process.env.MAPTOPOSTER_DIR
  if (!generator) throw new Error('set MAPTOPOSTER_DIR to a checkout of maptoposter')
  const { theme, widthInches, heightInches, widthPx, quality } = CITY_MAP_STYLE
  const posters = path.join(generator, 'posters')
  const before = new Set(listPngs(posters))

  // maptoposter shows a quarter of its --distance, times the aspect ratio.
  const distance = Math.round((radius * 1000 * 4) / (widthInches / heightInches))
  // The generator is someone else's code; it has no use for the bucket's keys.
  const { CLOUDFLARE_API_TOKEN: _token, CLOUDFLARE_ACCOUNT_ID: _account, ...env } = process.env
  const result = spawnSync(
    process.env.MAPTOPOSTER_PYTHON || 'python3',
    ['create_map_poster.py', `--city=${place}`, '--country=India', `--country-label=${region}`,
      `--latitude=${lat}`, `--longitude=${lng}`, `--distance=${distance}`, `--theme=${theme}`,
      `--width=${widthInches}`, `--height=${heightInches}`],
    { cwd: path.resolve(generator), encoding: 'utf8', timeout: 15 * 60_000, maxBuffer: 64 * 1024 * 1024,
      env: { ...env, MPLBACKEND: 'Agg', PYTHONIOENCODING: 'utf-8' } },
  )
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`maptoposter failed: ${output.trim().split('\n').slice(-3).join(' ')}`)
  // It carries on without water or parks when a download fails. An area that
  // simply has none is fine; anything else would publish a map missing its lake.
  const lost = output.split(/[\r\n]/).find((line) => line.includes('OSMnx error') && !/no matching features/i.test(line))
  if (lost) throw new Error(`incomplete map data: ${lost.trim()}`)

  const file = listPngs(posters).find((name) => !before.has(name))
  if (!file) throw new Error('maptoposter wrote no image')
  return sharp(path.join(posters, file)).resize({ width: widthPx }).webp({ quality, effort: 6 }).toBuffer()
}

function listPngs(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((name) => name.endsWith('.png')) : []
}

// The CDN remembers a missing file for a while; a fresh query string reaches
// the bucket, and keeps this check from being what visitors are then served.
async function exists(key) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${MEDIA_BASE}/${key}?fresh=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      })
      if (response.status === 404) return false
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return true
    } catch (error) {
      if (attempt >= 3) throw new Error(`${key}: ${error.message}`)
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt))
    }
  }
}

function mediaBucketName() {
  const config = fs.readFileSync(path.join(ROOT, 'admin/wrangler.jsonc'), 'utf8')
  const match = config.match(/"binding"\s*:\s*"MEDIA"\s*,\s*"bucket_name"\s*:\s*"([^"]+)"/)
  if (!match) throw new Error('no MEDIA bucket binding in admin/wrangler.jsonc')
  return match[1]
}

function upload(key, buffer) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-city-maps-'))
  const file = path.join(dir, path.basename(key))
  fs.writeFileSync(file, buffer)
  try {
    const result = spawnSync(
      'npx',
      ['--no-install', 'wrangler', 'r2', 'object', 'put', `${mediaBucketName()}/${key}`, '--remote',
        '--file', file, '--content-type', 'image/webp', '--cache-control', CACHE_CONTROL],
      { cwd: BLOGS, encoding: 'utf8' },
    )
    if (result.status !== 0) {
      const detail = `${result.stderr || ''}${result.stdout || ''}`.trim().split('\n').slice(-3).join(' ')
      throw new Error(`wrangler upload failed: ${detail || `exit ${result.status}`}`)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
