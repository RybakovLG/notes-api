import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { INVALID_ID } from '../fixtures.ts'
import { expectNotFound, expectValidationError, getNote, seedNote } from '../helpers.ts'

describe('GET /notes/:id', () => {
	it('возвращает созданную заметку', async () => {
		const note = await seedNote()
		const res = await getNote(note.id)

		expect(res.status).toBe(200)
		expect(res.body).toEqual(note)
	})

	it('404 на несуществующий id', async () => {
		expectNotFound(await getNote(randomUUID()))
	})

	it('400 на невалидный id', async () => {
		expectValidationError(await getNote(INVALID_ID), 'params', 'id')
	})
})
