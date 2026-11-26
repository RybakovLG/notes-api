import { beforeEach, describe, expect, it } from 'vitest'
import { VALID_TEXTS } from '../fixtures.ts'
import {
	expectNotFound,
	expectStoredNotes,
	expectValidationError,
	getNotes,
	req,
	seedNote,
} from '../helpers.ts'

const NOTES_COUNT_FOR_PAGINATE = 100
const VALID_QUERY_GET_ALL = [
	[],
	[5],
	[5, 0],
	[50, 0],
	[100],
	[5, 1],
	[25, 3],
	[undefined, 1],
] satisfies [limit?: number, offset?: number][]
const INVALID_QUERY_LIMIT_GET_ALL = [0, -1, -5, 1.5, 101, 'asd']
const INVALID_QUERY_OFFSET_GET_ALL = [-1, -5, 1.5, 'asd']
const SHORT_PAGE_QUERY_GET_ALL = [
	[11, undefined, 10],
	[11, 0, 10],
	[5, 8, 2],
] satisfies [limit: number, offset: number | undefined, expectedCount: number][]
const OUT_OF_RANGE_OFFSETS = [10, 15]

describe('GET /notes', () => {
	it('возвращает все созданные заметки', async () => {
		const created = await Promise.all(VALID_TEXTS.map(seedNote))

		await expectStoredNotes(created)
	})

	it('пропускает две заметки и возвращает третью и четвёртую', async () => {
		await seedNote('first')
		await seedNote('second')
		const third = await seedNote('third')
		const fourth = await seedNote('fourth')

		const { status, body } = await getNotes({ limit: 2, offset: 2 })

		expect(status).toBe(200)
		expect(body).toEqual({ items: [third, fourth], total: 4 })
	})

	describe('проверка пагинации на валидных limit offset', () => {
		beforeEach(async () => {
			await Promise.all(
				Array.from({ length: NOTES_COUNT_FOR_PAGINATE }, (_, i) => seedNote(`${i}-note`)),
			)
		})

		it.for(VALID_QUERY_GET_ALL)(
			'возвращает страницу для параметров %j',
			async ([limit, offset]) => {
				const { status, body } = await getNotes({ limit, offset })
				expect(status).toBe(200)
				expect(body.total).toBe(NOTES_COUNT_FOR_PAGINATE)
				expect(body.items).toHaveLength(limit ?? 10)
			},
		)
	})

	describe('проверка пагинации на невалидных limit offset', () => {
		it.for(INVALID_QUERY_LIMIT_GET_ALL)('400 на невалидный limit %j', async (limit) => {
			const res = await req().get('/notes').query({ limit })
			expectValidationError(res, 'query', 'limit')
		})

		it.for(INVALID_QUERY_OFFSET_GET_ALL)('400 на невалидный offset %j', async (offset) => {
			const res = await req().get('/notes').query({ limit: 5, offset })
			expectValidationError(res, 'query', 'offset')
		})
	})

	it('возвращает пустую первую страницу и 404 на следующую без заметок', async () => {
		const { status, body } = await getNotes()
		expect(status).toBe(200)
		expect(body).toEqual({ items: [], total: 0 })

		const res = await req().get('/notes').query({ offset: 1 })
		expectNotFound(res)
	})

	describe('проверка границ пагинации', () => {
		beforeEach(async () => {
			await Promise.all(Array.from({ length: 10 }, (_, i) => seedNote(`${i}-note`)))
		})

		it.for(SHORT_PAGE_QUERY_GET_ALL)(
			'возвращает страницу для параметров %j',
			async ([limit, offset, expectedCount]) => {
				const { status, body } = await getNotes({ limit, offset })
				expect(status).toBe(200)
				expect(body.total).toBe(10)
				expect(body.items).toHaveLength(expectedCount)
			},
		)

		it.for(OUT_OF_RANGE_OFFSETS)('404 при смещении %i за пределами списка', async (offset) => {
			const res = await req().get('/notes').query({ limit: 5, offset })
			expectNotFound(res)
		})
	})
})
