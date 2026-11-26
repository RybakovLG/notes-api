import { beforeEach, describe, expect, it } from 'vitest'
import { expectValidationError, getNotes, seedNote } from '../helpers.ts'

const NOTES_FOR_QUERY_Q = Array.from({ length: 25 }, (_, i) => `${i}-note`)
const VALID_QUERY_Q_AND_EXPECTED_GET_ALL = [
	['NoTe', 25],
	['N', 25],
	[undefined, 25],
	['ASd', 0],
	['11-', 1],
	['1-', 3],
] satisfies [q: string | undefined, expected: number][]

const INVALID_QUERY_Q_AND_EXPECTED_GET_ALL = ['  '] satisfies (string | undefined)[]

describe('GET /notes', () => {
	describe('проверка поиска q', () => {
		beforeEach(async () => {
			await Promise.all(NOTES_FOR_QUERY_Q.map(seedNote))
		})

		it.for(VALID_QUERY_Q_AND_EXPECTED_GET_ALL)(
			'поиск $0 находит нужное количество - $1',
			async ([q, expectedCount]) => {
				const { body, status } = await getNotes({ q, limit: NOTES_FOR_QUERY_Q.length })

				expect(status).toBe(200)
				expect(body.total).toBe(expectedCount)

				expect(body.items.map((item) => item.text)).toEqual(
					q
						? NOTES_FOR_QUERY_Q.filter((note) => note.toLowerCase().includes(q.toLocaleLowerCase()))
						: NOTES_FOR_QUERY_Q,
				)
			},
		)

		it('считает все совпадения и возвращает запрошенную страницу', async () => {
			const { body, status } = await getNotes({ q: '1-', limit: 1, offset: 1 })

			expect(status).toBe(200)
			expect(body.total).toBe(3)
			expect(body.items.map((item) => item.text)).toEqual(['11-note'])
		})

		it.for(INVALID_QUERY_Q_AND_EXPECTED_GET_ALL)('ошибка query Q - $0', async (q) => {
			const res = await getNotes({ q, limit: NOTES_FOR_QUERY_Q.length })
			expectValidationError(res, 'query', 'q')
		})
	})
})
