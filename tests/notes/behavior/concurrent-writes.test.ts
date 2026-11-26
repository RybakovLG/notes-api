import { describe, expect, it } from 'vitest'
import { getNotes, postNote } from '../helpers.ts'

describe('конкурентность запросов', () => {
	const COUNT = 50

	it(`${COUNT} параллельных POST дают ${COUNT} заметок без потерь`, async () => {
		const texts = Array.from({ length: COUNT }, (_, i) => `note-${i}`)

		const responses = await Promise.all(texts.map((text) => postNote({ text })))

		for (const res of responses) expect(res.status).toBe(201)

		// Ожидание — то, что отправили, а не то, что вернул сервер
		const {
			status,
			body: { items },
		} = await getNotes({ limit: 100, offset: 0 })
		expect(status).toBe(200)
		expect(items.map((note) => note.text).toSorted()).toEqual(texts.toSorted())
	})
})
