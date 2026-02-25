const cheerio = require('cheerio')
const XLSX = require('xlsx')
const fs = require('fs-extra')
const { execSync } = require('child_process')
const { fetch, Agent } = require('undici')

/* ================= CONFIG ================= */

const BASE = 'https://www.safe.ru'
const START_URL = `${BASE}/catalog/mobilnyy-arkhiv/` // ← меняешь только это
const CATEGORY_NAME = 'Каталог'

const IMAGE_DIR = 'images'
const DOC_DIR = 'documents'

const visitedCategories = new Set()
const visitedProducts = new Set()

let parsedCount = 0

/* ================= NETWORK ================= */

const dispatcher = new Agent({ connect: { family: 4 } })

/* ================= HELPERS ================= */

const delay = ms => new Promise(r => setTimeout(r, ms))

const cleanText = s => (s || '').replace(/\s+/g, ' ').trim()

const cleanValue = s => cleanText((s || '').replace(/\(.*?\)/g, ''))

const slug = s =>
	cleanText(s)
		.toLowerCase()
		.replace(/[^a-z0-9а-я]+/gi, '-')
		.replace(/^-+|-+$/g, '')

const normalize = url => url.split('?')[0].replace(/\/+$/, '/')

function normalizeCategoryUrl(url) {
	return normalize(url).replace(/\?.*$/, '/')
}

const CATEGORY_PREFIX = normalizeCategoryUrl(START_URL)
const CATEGORY_PATH = CATEGORY_PREFIX.replace(BASE, '')

const parsePrice = s => (s || '').replace(/\D/g, '') || '-'

/* ================= LOAD ================= */

async function load(url) {
	console.log('LOAD:', url)

	try {
		const html = execSync(
			`curl -L --http1.1 --compressed \
		 -H "User-Agent: Mozilla/5.0" \
		 --silent "${url}"`,
			{ encoding: 'utf8', maxBuffer: 1024 * 1024 * 20 },
		)

		return cheerio.load(html || '')
	} catch {
		return cheerio.load('')
	}
}

/* ================= PRODUCT DETECT ================= */

function isProductPage($) {
	return (
		$('a.link-download').length > 0 ||
		$('.card-slider__main').length > 0 ||
		$('.tabs-category-inner').length > 0
	)
}

/* ================= DIMENSIONS ================= */

function parseDimensions(val = '') {
	val = val.replace(/[х×]/gi, 'x').replace(/\s+/g, '')
	const m = val.match(/(\d+)x(\d+)x(\d+)/i)

	if (!m) return { Высота: '', Ширина: '', Глубина: '' }

	return {
		Высота: m[1],
		Ширина: m[2],
		Глубина: m[3],
	}
}

/* ================= DOWNLOAD ================= */

async function downloadFile(url, folder, filename) {
	try {
		await fs.ensureDir(folder)

		const res = await fetch(url, { dispatcher })
		const buffer = Buffer.from(await res.arrayBuffer())

		const path = `${folder}/${filename}`
		await fs.writeFile(path, buffer)

		return path
	} catch {
		return ''
	}
}

/* ================= PRODUCT ================= */

async function parseProduct(url, subcategory, $) {
	if (!isProductPage($)) return null

	const name = cleanText($('h1').first().text())
	if (!name) return null

	/* IMAGES */

	const images = new Set()

	$('.card-slider__main a.card-slide__img-inner').each((i, el) => {
		let href = $(el).attr('href')
		if (!href) return
		if (!href.startsWith('http')) href = BASE + href
		images.add(href)
	})

	const imagePaths = []
	let i = 1

	for (const img of images) {
		if (!/\.(jpg|jpeg|png|webp)$/i.test(img)) continue

		const ext = img.split('.').pop().split('?')[0]
		const file = await downloadFile(img, IMAGE_DIR, `${slug(name)}-${i}.${ext}`)

		if (file) imagePaths.push(file)
		i++
	}

	/* PRICE */

	const price = parsePrice($('.price').first().text())

	/* CHARACTERISTICS */

	const characteristics = {}

	/* стандартные характеристики */

	$('.card__characteristics table tr').each((i, row) => {
		const tds = $(row).find('td')
		if (tds.length < 2) return

		const key = cleanValue($(tds[0]).text())
		const val = cleanValue($(tds[1]).text()) || '-'

		if (key) characteristics[key] = val
	})

	/* ✅ complect-table (доп. характеристики) */

	$('table.complect-table tbody tr').each((i, row) => {
		const tds = $(row).find('td')
		if (tds.length < 2) return

		const key = cleanValue($(tds[0]).text())
		const val = cleanValue($(tds[1]).text()) || '-'

		if (key && !characteristics[key]) {
			characteristics[key] = val
		}
	})

	let dims = parseDimensions(
		characteristics['Размеры внешние, мм'] ||
			characteristics['Размеры внешние, мм (ВхШхГ)'] ||
			'',
	)

	/* ===== fallback из complect-table ===== */

	/* ===== универсальный fallback размеров ===== */

	const findCharacteristic = keyword => {
		const key = Object.keys(characteristics).find(k =>
			k.toLowerCase().includes(keyword),
		)
		return key ? characteristics[key] : ''
	}

	if (!dims.Высота) {
		dims.Высота = findCharacteristic('высот')
	}

	if (!dims.Ширина) {
		dims.Ширина = findCharacteristic('ширин')
	}

	if (!dims.Глубина) {
		dims.Глубина = findCharacteristic('глубин')
	}

	/* DOCUMENTS */

	const docs = new Set()

	$('a.link-download').each((i, el) => {
		let href = $(el).attr('href')
		if (!href) return
		if (!href.startsWith('http')) href = BASE + href
		docs.add(href)
	})

	const docPaths = []
	let d = 1

	for (const doc of docs) {
		const ext = doc.split('.').pop().split('?')[0]
		const file = await downloadFile(doc, DOC_DIR, `${slug(name)}-${d}.${ext}`)

		if (file) docPaths.push(file)
		d++
	}

	return {
		URL: url,
		Подкатегория: subcategory,
		Товар: name,
		Цена: price,
		Фото: imagePaths.join('; '),
		Документы: docPaths.join('; '),
		...dims,
		...characteristics,
	}
}

/* ================= CATEGORY ================= */

async function crawlCategory(url, results) {
	url = normalizeCategoryUrl(url)

	if (!url.startsWith(CATEGORY_PREFIX)) return
	if (visitedCategories.has(url)) return

	visitedCategories.add(url)

	console.log('\nCATEGORY:', url)

	const $ = await load(url)

	const links = new Set()

	/* карточки каталога */

	$('.catalog__cards--main .tile-card__img').each((i, el) => {
		let href = $(el).attr('href')
		if (!href) return

		if (!href.startsWith('http')) href = BASE + href

		links.add(normalize(href))
	})

	for (const link of links) {
		if (link === url) continue
		if (visitedProducts.has(link)) continue

		visitedProducts.add(link)

		await delay(120)

		const $page = await load(link)

		if (isProductPage($page)) {
			const data = await parseProduct(
				link,
				cleanText($('h1').first().text()),
				$page,
			)

			if (data) {
				results.push(data)
				parsedCount++
				console.log(`✅ ${parsedCount}:`, data.Товар)
			}
		} else {
			await crawlCategory(link, results)
		}
	}
}

/* ================= START ================= */

async function start(results) {
	await crawlCategory(START_URL, results)
}

/* ================= EXCEL ================= */

function saveExcel(data) {
	const ws = XLSX.utils.json_to_sheet(data)
	const wb = XLSX.utils.book_new()

	XLSX.utils.book_append_sheet(wb, ws, 'Товары')
	XLSX.writeFile(wb, 'result.xlsx')

	console.log(`✅ Excel saved (rows: ${data.length})`)
}

/* ================= MAIN ================= */

;(async () => {
	await fs.ensureDir(IMAGE_DIR)
	await fs.ensureDir(DOC_DIR)

	console.log('\n===== SAFE.RU UNIVERSAL PARSER =====')

	const results = []

	await start(results)

	saveExcel(results)

	console.log('\nALL DONE ✅')
})()
