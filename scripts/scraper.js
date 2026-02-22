import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'

const BUSQUEDAS = [
  'restaurantes Sitges',
  'tiendas ropa Sitges',
  'peluquerias Sitges',
  'hoteles Sitges',
]

async function scrapeQuery(query) {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  const negocios = []

  await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(query)}`)
  await page.waitForTimeout(1500)

  // Acepta cookies si aparece
  const acceptBtn = page.locator('button:has-text("Aceptar todo")').first()
  if (await acceptBtn.isVisible()) await acceptBtn.click()
  await page.waitForTimeout(800)

  // Scroll para cargar más resultados
  const panel = page.locator('div[role="feed"]')
  for (let i = 0; i < 3; i++) {
    await panel.evaluate(el => el.scrollBy(0, 1200))
    await page.waitForTimeout(800)
  }

  // Recoge los enlaces de cada negocio
  const enlaces = (await page.locator('a[href*="/maps/place/"]').all()).slice(0, 15)
  console.log(`   → ${enlaces.length} resultados encontrados`)

  for (const enlace of enlaces) {
    console.time('click')
    await enlace.click()
    console.timeEnd('click')

    console.time('waitH1')
    await page.waitForSelector('h1', { timeout: 5000 }).catch(() => { })
    console.timeEnd('waitH1')

    const main = page.locator('div[role="main"]').nth(1)

    console.time('nombre')
    const nombre = await main.locator('h1').first().textContent().catch(() => '')
    console.timeEnd('nombre')

    console.time('direccion')
    const direccion = (await page.locator('button[data-item-id="address"]').textContent().catch(() => '')).replace(/^[^\w\d]+/, '').trim()
    console.timeEnd('direccion')

    console.time('telefono')
    const telefono = (await page.locator('button[data-item-id^="phone"]').textContent().catch(() => '')).replace(/^[^\w\d+]+/, '').trim()
    console.timeEnd('telefono')

    console.time('web')
    const web = await page.locator('a[data-item-id="authority"]').getAttribute('href').catch(() => '')
    console.timeEnd('web')


    console.time('rating')
    const rating = (await main.locator('div.fontBodyMedium span[aria-label*="estrellas"]').first().getAttribute('aria-label', { timeout: 1000 }).catch(() => '')).replace(' estrellas', '').trim()
    console.timeEnd('rating')
    console.log('rating raw:', rating)

    console.time('resenas')
    const resenas = (await main.locator('div.fontBodyMedium span[aria-label*="rese"]').first().getAttribute('aria-label', { timeout: 1000 }).catch(() => '')).replace(' reseñas', '').trim()
    console.timeEnd('resenas')
    console.log('resenas raw:', resenas)

    if (!nombre?.trim()) continue

    const score = calcularScore(web, rating, resenas)

    negocios.push({
      nombre: nombre.trim(),
      direccion: direccion?.trim() ?? '',
      telefono: telefono?.trim() ?? '',
      web: web ?? '',
      rating: parseFloat(rating?.replace(',', '.') ?? '0') || 0,
      resenas: parseInt(resenas?.replace(/\D/g, '') ?? '0') || 0,
      query,
      score,
      estado: 'Pendiente',
      notas: ''
    })
  }

  await browser.close()
  return negocios
}

function calcularScore(web, rating, resenas) {
  let score = 50

  // Sin web
  if (!web) {
    score += 35
  } else {
    // Web en plataforma básica
    const plataformasBasicas = ['wix.com', 'jimdo.com', 'weebly.com', 'webnode', 'strikingly']
    if (plataformasBasicas.some(p => web.includes(p))) score += 20

    // Sin HTTPS
    if (!web.startsWith('https')) score += 15
  }

  // Pocas reseñas
  const numResenas = parseInt(resenas?.replace(/\D/g, '') ?? '0') || 0
  if (numResenas < 10) score += 10

  // Rating bajo
  const r = parseFloat(rating?.replace(',', '.') ?? '0') || 0
  if (r > 0 && r < 3.5) score += 8

  // Muchas reseñas pero rating bajo (negocio establecido con problema de imagen)
  if (numResenas > 50 && r > 0 && r < 4.0) score += 12

  // Sin teléfono
  if (!resenas) score -= 5

  console.log(`   → Score calculado: ${score} (web: ${web ? 'sí' : 'no'}, rating: ${rating}, reseñas: ${resenas})`)
  return Math.min(100, Math.max(0, score))
}

async function main() {
  const todos = []

  for (const query of BUSQUEDAS) {
    console.log(`🔍 ${query}`)
    const resultados = await scrapeQuery(query)
    todos.push(...resultados)
  }

  // Deduplica por nombre + dirección
  const unicos = todos.filter((n, i, arr) =>
    arr.findIndex(x => x.nombre === n.nombre && x.direccion === n.direccion) === i
  )

  unicos.sort((a, b) => b.score - a.score)

  mkdirSync('src/lib/data', { recursive: true })
  writeFileSync('src/lib/data/prospectos.json', JSON.stringify(unicos, null, 2))
  console.log(`\n✅ ${unicos.length} prospectos guardados en src/lib/data/prospectos.json`)
}

main()