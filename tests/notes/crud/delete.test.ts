import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { INVALID_ID } from '../fixtures.ts'
import { deleteNote, expectNotFound, expectValidationError, getNote, seedNote } from '../helpers.ts'

describe('DELETE /notes/:id', () => {
	it('удаляет заметку', async () => {
		const note = await seedNote()

		const res = await deleteNote(note.id)

		expect(res.status).toBe(204)
		expect(res.body).toStrictEqual({})
		expectNotFound(await getNote(note.id))
	})

	it('404 на несуществующий id', async () => {
		expectNotFound(await deleteNote(randomUUID()))
	})

	it('404 на повторное удаление', async () => {
		const note = await seedNote()
		await deleteNote(note.id)

		expectNotFound(await deleteNote(note.id))
	})

	it('400 на невалидный id', async () => {
		expectValidationError(await deleteNote(INVALID_ID), 'params', 'id')
	})
})
