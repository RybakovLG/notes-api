import { describe, expect, it } from 'vitest'
import { getNotesCount, postNote } from '../helpers.ts'

describe('количество заметок', () => {
	const COUNTS = [0, 1, 25]

	it.for(COUNTS)('на $0 созданных заметок count вернул $0', async (count) => {
		const responses = await Promise.all(
			Array.from({ length: count }, (_, i) => postNote({ text: `note-${i}` })),
		)
		for (const res of responses) expect(res.status).toBe(201)

		const {
			status,
			body: { total },
		} = await getNotesCount()
		expect(status).toBe(200)
		expect(total).toBe(count)
	})
})
