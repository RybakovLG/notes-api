import { describe, expect, it } from 'vitest'
import { INVALID_BODIES, INVALID_TEXTS, VALID_TEXTS } from '../fixtures.ts'
import { anyId, expectStoredNotes, expectValidationError, postNote } from '../helpers.ts'

describe('POST /notes', () => {
	it.for(VALID_TEXTS)('создаёт заметку с текстом %j', async (text) => {
		const res = await postNote({ text })

		expect(res.status).toBe(201)
		expect(res.body).toEqual({ id: anyId, text })
		await expectStoredNotes([res.body])
	})

	it.for(INVALID_TEXTS)('400 на невалидный текст %j', async (text) => {
		const res = await postNote({ text })

		expectValidationError(res, 'body', 'text')
		await expectStoredNotes([])
	})

	it.for(INVALID_BODIES)('400 на невалидный body %j', async (body) => {
		const res = await postNote(body)

		expectValidationError(res, 'body', '')
		await expectStoredNotes([])
	})
})
