import { describe, it } from 'vitest'
import { expectNotAllowed, req, seedNote } from '../helpers.ts'

describe('405 на неразрешённый метод', () => {
	it('PATCH /notes', async () => {
		expectNotAllowed(await req().patch('/notes'), ['GET', 'POST'])
	})

	it('PATCH /notes/:id', async () => {
		const note = await seedNote()

		expectNotAllowed(await req().patch(`/notes/${note.id}`), ['GET', 'PUT', 'DELETE'])
	})
})
