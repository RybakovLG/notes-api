import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { INVALID_BODIES, INVALID_ID, INVALID_TEXTS } from '../fixtures.ts'
import {
	expectNotFound,
	expectStoredNotes,
	expectValidationError,
	putNote,
	seedNote,
} from '../helpers.ts'

describe('PUT /notes/:id', () => {
	it('меняет текст заметки', async () => {
		const note = await seedNote('before put')
		const updated = { id: note.id, text: 'after put' }

		const res = await putNote(note.id, { text: updated.text })

		expect(res.status).toBe(200)
		expect(res.body).toEqual(updated)
		await expectStoredNotes([updated])
	})

	it('404 на несуществующий id и ничего не создаёт', async () => {
		const note = await seedNote()

		expectNotFound(await putNote(randomUUID(), { text: 'not found' }))
		await expectStoredNotes([note])
	})

	it('400 на невалидный id', async () => {
		const note = await seedNote()

		expectValidationError(await putNote(INVALID_ID, { text: 'valid' }), 'params', 'id')
		await expectStoredNotes([note])
	})

	it.for(INVALID_TEXTS)('400 на невалидный текст %j и заметка не меняется', async (text) => {
		const note = await seedNote()

		expectValidationError(await putNote(note.id, { text }), 'body', 'text')
		await expectStoredNotes([note])
	})

	it.for(INVALID_BODIES)('400 на невалидный body %j и заметка не меняется', async (body) => {
		const note = await seedNote()

		expectValidationError(await putNote(note.id, body), 'body', '')
		await expectStoredNotes([note])
	})
})
