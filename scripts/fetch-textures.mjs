import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dir = join(root, 'public', 'textures')

/**
 * Planet surfaces target 4K (4096x2048): sharper than the previous 2K maps,
 * without the VRAM cost of eight 8K textures. When Wikimedia only has an 8K
 * Solar System Scope upload, the script downloads that original and Lanczos-
 * resizes it to 4K. Jupiter and Saturn SSS files labelled "8K" are already
 * 4096x2048. Uranus and Neptune are only published at 2K by SSS, so those
 * two use ESO Supernova 10K equirectangular maps reduced to 4K. Saturn's
 * ring map stays at native 8K width because the file is tiny.
 *
 * uranus_rings.png is generated (scripts/generate-uranus-rings.py) from
 * official ring radii; it is not downloaded here.
 */
const files = {
  'stars.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/0e/Solarsystemscope_texture_2k_stars_milky_way.jpg',
    minWidth: 2048,
  },
  'sun.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/c/cb/Solarsystemscope_texture_2k_sun.jpg',
    minWidth: 2048,
  },
  'mercury.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/2/27/Solarsystemscope_texture_8k_mercury.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'venus.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/57/Solarsystemscope_texture_4k_venus_atmosphere.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'earth.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/04/Solarsystemscope_texture_8k_earth_daymap.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'earth_clouds.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7a/Solarsystemscope_texture_8k_earth_clouds.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'moon.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/2/26/Solarsystemscope_texture_2k_moon.jpg',
    minWidth: 2048,
  },
  'mars.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Solarsystemscope_texture_8k_mars.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'jupiter.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Solarsystemscope_texture_8k_jupiter.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'saturn.jpg': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Solarsystemscope_texture_8k_saturn.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'saturn_rings.png': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Solarsystemscope_texture_8k_saturn_ring_alpha.png',
    minWidth: 8192,
  },
  'uranus.jpg': {
    url: 'https://supernova.eso.org/static/archives/exhibitionimages/large/uranusmap-10x5k-CC.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  'neptune.jpg': {
    url: 'https://supernova.eso.org/static/archives/exhibitionimages/large/NEP0VTT1-CC-10x5k.jpg',
    minWidth: 4096,
    targetWidth: 4096,
    targetHeight: 2048,
  },
  // Pluto and Charon: committed JPEGs were resized from the official USGS
  // New Horizons 300 m 8-bit mosaics (public domain). The source TIFs are
  // ~296 MB and ~77 MB, so they are not fetched here. See CREDITS.txt.
  'phobos.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/85290c2c-7524-44ba-9251-61ea69fcd9dd/resource/876ae3aa-ac7b-434c-86f4-a2e50cc9826d/download/phobos_viking_mosaic_dlrcontrol_1024.jpg',
    minWidth: 1024,
  },
  'deimos.jpg': {
    url: 'https://solarviews.com/raw/mars/deimoscyl4.jpg',
    minWidth: 2048,
    targetWidth: 2048,
    targetHeight: 1024,
  },
  'io.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/f6924861-ce9c-490d-8a4b-7812a20f2de5/resource/a9fab679-8081-4144-9f58-45848836c8f5/download/full.jpg',
    minWidth: 1024,
  },
  'europa.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/4080036f-afc5-422e-abe9-1c0c8e4f98ea/resource/3647e7b3-425e-4dcf-951b-cc4a22fb0129/download/europa_voyager_galileossi_global_mosaic_500m_1024.jpg',
    minWidth: 1024,
  },
  'ganymede.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/e1422336-3291-4b65-b903-c942d53de073/resource/eb32abd7-fee2-47d1-9f96-9d7d8824cc3a/download/ganymede_voyager_galileossi_global_clrmosaic_1024.jpg',
    minWidth: 1024,
  },
  'callisto.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/a80abd68-7ed9-440e-829a-76376779164f/resource/ac628525-cb1c-4742-928b-5a0a60f372cd/download/callisto_voyager_galileossi_global_mosaic_1024.jpg',
    minWidth: 1024,
  },
  'enceladus.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/30bff65e-56bb-4fd1-bd04-edd9bc2e77d0/resource/19ba2e14-9ceb-45e6-8cc8-e784e36ed4f0/download/full.jpg',
    minWidth: 1024,
  },
  'tethys.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/e40296c1-b4bf-46d8-86af-4b6cf0301b0c/resource/36d40203-d9b3-447e-9004-c3dc100bde04/download/full.jpg',
    minWidth: 1024,
  },
  'dione.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/acb98ae6-ec50-42df-9a74-142d177bbe6d/resource/8a6a8ada-42e1-4b92-b13e-c63493133efc/download/full.jpg',
    minWidth: 1024,
  },
  'rhea.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/22bc1015-d9c9-4212-86c3-e42061b204d4/resource/77fa77f8-6d6b-4072-9360-17138caa6e7d/download/full.jpg',
    minWidth: 1024,
  },
  'titan.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/8ee17e4e-26c6-4e22-9c23-bc9a4c7ed35e/resource/c3f3006c-3174-4716-920f-44f5dc749a4a/download/titan_iss_p19658_mosaic_global_1024.jpg',
    minWidth: 1024,
  },
  'iapetus.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/6ac8ecfb-36e7-4113-8d16-c92ba857c3d7/resource/141c2d1e-aa01-4e2f-969a-e46a581db4b9/download/full.jpg',
    minWidth: 1024,
  },
  'triton.jpg': {
    url: 'https://astrogeology.usgs.gov/ckan/dataset/445b4c39-e87a-4e4d-88a8-e48d8e755c5c/resource/de0ba9f1-303e-4e5f-a99a-3201fba9a764/download/triton_voyager2_clrmosaic_1024.jpg',
    minWidth: 1024,
  },
}

const OPTIONAL = new Set([
  'stars.jpg',
  'phobos.jpg',
  'deimos.jpg',
  'io.jpg',
  'europa.jpg',
  'ganymede.jpg',
  'callisto.jpg',
  'enceladus.jpg',
  'tethys.jpg',
  'dione.jpg',
  'rhea.jpg',
  'titan.jpg',
  'iapetus.jpg',
  'triton.jpg',
])

// After a fresh moon-map download, optional polar-gap fills can be applied with:
//   python3 scripts/fill-moon-texture-gaps.py


const headers = {
  'User-Agent': 'SolarSystemApp/1.0 (educational 3D preview; texture prefetch)',
  Accept: 'image/*,*/*',
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function isValidImage(data, name) {
  if (!data || data.length < 2048) return false
  if (name.endsWith('.png')) {
    return data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47
  }
  return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff
}

export function imageSize(data, name) {
  if (!isValidImage(data, name)) return null
  if (name.endsWith('.png')) {
    if (data.length < 24) return null
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
  }
  let offset = 2
  while (offset + 9 <= data.length) {
    if (data[offset] !== 0xff) return null
    const marker = data[offset + 1]
    const sof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    if (sof) {
      return { width: data.readUInt16BE(offset + 7), height: data.readUInt16BE(offset + 5) }
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    if (offset + 4 > data.length) return null
    offset += 2 + data.readUInt16BE(offset + 2)
  }
  return null
}

function sourceNameFor(name) {
  return name.endsWith('.png') ? name : 'source.jpg'
}

function meetsSpec(data, name, spec) {
  if (!isValidImage(data, name)) return false
  const size = imageSize(data, name)
  if (!size) return false
  if (size.width < (spec.minWidth ?? 0)) return false
  if (spec.targetWidth && size.width < spec.targetWidth) return false
  if (spec.targetHeight && size.height < spec.targetHeight) return false
  return true
}

async function hasValidFile(dest, name, spec) {
  try {
    const data = await readFile(dest)
    return meetsSpec(data, name, spec)
  } catch {
    return false
  }
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${command} exited with code ${code}${stderr ? `: ${stderr.trim()}` : ''}`))
    })
  })
}

let pythonResize = null
async function pythonCanResize() {
  if (pythonResize !== null) return pythonResize
  pythonResize = await new Promise((resolve) => {
    const child = spawn('python3', ['-c', 'from PIL import Image'], { stdio: 'ignore' })
    child.on('error', () => resolve(false))
    child.on('exit', (code) => resolve(code === 0))
  })
  return pythonResize
}

async function resizeImage(data, name, width, height) {
  const ext = name.endsWith('.png') ? '.png' : '.jpg'
  const tempDir = await mkdtemp(join(tmpdir(), 'solar-textures-'))
  const input = join(tempDir, `in${ext}`)
  const output = join(tempDir, `out.jpg`)
  try {
    await writeFile(input, data)
    if (await pythonCanResize()) {
      const py = `
from PIL import Image
im = Image.open(${JSON.stringify(input)})
if im.mode not in ("RGB", "L"):
    im = im.convert("RGB")
im = im.resize((${width}, ${height}), Image.Resampling.LANCZOS)
im.save(${JSON.stringify(output)}, format="JPEG", quality=90, optimize=True, subsampling=0)
`
      await runCommand('python3', ['-c', py])
    } else {
      try {
        await runCommand('sips', [
          '-z',
          String(height),
          String(width),
          '-s',
          'format',
          'jpeg',
          '-s',
          'formatOptions',
          '90',
          input,
          '--out',
          output,
        ])
      } catch (sipsError) {
        try {
          await runCommand('ffmpeg', [
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            '-i',
            input,
            '-vf',
            `scale=${width}:${height}:flags=lanczos`,
            '-q:v',
            '2',
            output,
          ])
        } catch (ffmpegError) {
          const sipsMessage = sipsError instanceof Error ? sipsError.message : String(sipsError)
          const ffmpegMessage = ffmpegError instanceof Error ? ffmpegError.message : String(ffmpegError)
          throw new Error(`could not resize ${name}; sips failed (${sipsMessage}); ffmpeg failed (${ffmpegMessage})`)
        }
      }
    }
    const result = await readFile(output)
    const resultName = 'out.jpg'
    if (!isValidImage(result, resultName)) {
      throw new Error(`resized ${name} is not a valid image`)
    }
    const size = imageSize(result, resultName)
    if (!size || size.width !== width || size.height !== height) {
      throw new Error(
        `resized ${name} is ${size ? `${size.width}x${size.height}` : 'unknown size'}, expected ${width}x${height}`,
      )
    }
    return result
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
}

async function download(url) {
  let delay = 1500
  let lastError = 'unknown error'
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await fetch(url, { headers })
      if (res.ok) {
        const data = Buffer.from(await res.arrayBuffer())
        const contentType = res.headers.get('content-type') ?? ''
        if (contentType && !contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
          throw new Error(`unexpected content-type ${contentType} for ${url}`)
        }
        return data
      }
      lastError = `HTTP ${res.status}`
      if (res.status !== 429 && res.status < 500) {
        throw new Error(`Failed to download ${url}: ${res.status}`)
      }
      const retryAfter = Number(res.headers.get('retry-after'))
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : delay
      console.warn(`retry ${attempt} for ${url} after ${res.status}, waiting ${wait}ms`)
      await sleep(wait)
      delay = Math.min(delay * 2, 20000)
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      if (attempt === 6) break
      console.warn(`retry ${attempt} for ${url} after ${lastError}, waiting ${delay}ms`)
      await sleep(delay)
      delay = Math.min(delay * 2, 20000)
    }
  }
  throw new Error(`Failed to download ${url} after retries: ${lastError}`)
}

export async function fetchTextures() {
  await mkdir(dir, { recursive: true })
  const missingRequired = []

  for (const [name, spec] of Object.entries(files)) {
    const dest = join(dir, name)
    if (await hasValidFile(dest, name, spec)) {
      console.log('ok', name)
      continue
    }
    try {
      await access(dest)
      console.warn('replacing outdated or invalid', name)
    } catch {
      // missing
    }
    try {
      let data = await download(spec.url)
      const sourceName = sourceNameFor(name)
      if (!isValidImage(data, sourceName)) {
        throw new Error(`downloaded ${name} is not a valid image (${data.length} bytes)`)
      }
      const sourceSize = imageSize(data, sourceName)
      if (
        spec.targetWidth &&
        spec.targetHeight &&
        sourceSize &&
        (sourceSize.width > spec.targetWidth || sourceSize.height > spec.targetHeight)
      ) {
        console.log(
          'resizing',
          name,
          `${sourceSize.width}x${sourceSize.height}`,
          '->',
          `${spec.targetWidth}x${spec.targetHeight}`,
        )
        data = await resizeImage(data, name, spec.targetWidth, spec.targetHeight)
      }
      if (!meetsSpec(data, name, spec)) {
        const size = imageSize(data, name)
        throw new Error(
          `processed ${name} does not meet size requirements (${size ? `${size.width}x${size.height}` : `${data.length} bytes`})`,
        )
      }
      await writeFile(dest, data)
      const size = imageSize(data, name)
      console.log('downloaded', name, `${data.length} bytes`, size ? `${size.width}x${size.height}` : '')
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (OPTIONAL.has(name)) {
        console.warn(`optional texture ${name} unavailable (${message}); the app will use a procedural fallback`)
      } else {
        console.error(`required texture ${name} failed: ${message}`)
        missingRequired.push(name)
      }
      continue
    }
    await sleep(1000)
  }

  if (missingRequired.length > 0) {
    throw new Error(`Missing required textures: ${missingRequired.join(', ')}`)
  }
}

const isDirect = Boolean(
  process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href,
)

if (isDirect) {
  await fetchTextures()
}
