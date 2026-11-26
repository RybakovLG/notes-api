import request, { type Response } from 'supertest'
import { expect } from 'vitest'
import type { AppErrorWhere } from '#errors/appError.ts'
import type { ResAppError } from '#middlewares/errors/errorHandler.ts'
import type { Note, NoteGetAllQuery } from '#models/notes.models.ts'
import type { Paginated } from '#services/note.service.ts'
import { app } from '../../src/app.ts'

type Body = string | object | undefined
type JsonResponse<T> = Omit<Response, 'body'> & { body: T }

export const req = () => request(app)
export const getNotes = async (
	query: Partial<NoteGetAllQuery> = {},
): Promise<JsonResponse<Paginated<Note[]>>> => req().get('/notes').query(query)
export const postNote = (body?: Body) => req().post('/notes').send(body)
export const getNote = (id: string) => req().get(`/notes/${id}`)
export const putNote = (id: string, body?: Body) => req().put(`/notes/${id}`).send(body)
export const deleteNote = (id: string) => req().delete(`/notes/${id}`)
export const getNotesCount = () => req().get(`/notes/count`)

// Фикстура: создаёт заметку и возвращает её тело
export async function seedNote(text = 'note'): Promise<Note> {
	const { body } = await postNote({ text })
	return body
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const anyText = expect.stringMatching(/\S/)
export const anyId = expect.stringMatching(UUID)

function expectError(res: Response, status: number, error: Partial<ResAppError>) {
	expect(res.status).toBe(status)
	expect(res.body).toMatchObject<Partial<ResAppError>>(error)
}

export const expectNotFound = (res: Response) => expectError(res, 404, { code: 'ENTITY_NOT_FOUND' })

// Ровно одна ошибка валидации в указанном поле
export const expectValidationError = (res: Response, where: AppErrorWhere, field: string) =>
	expectError(res, 400, {
		code: 'VALIDATION_ERROR',
		errors: [{ in: where, field, message: anyText }],
	})

// Порядок методов в Allow не важен — сортируем перед сравнением
export function expectNotAllowed(res: Response, allowed: string[]) {
	expect(res.status).toBe(405)
	expect(res.headers.allow.split(', ').toSorted()).toEqual(allowed.toSorted())
}

// Состояние хранилища: ровно эти заметки, порядок не важен
export async function expectStoredNotes(expected: Note[]) {
	const { status, body } = await getNotes({ limit: 100, offset: 0 })
	expect(status).toBe(200)
	expect(body.total).toBe(expected.length)
	expect(body.items).toHaveLength(expected.length)
	expect(body.items).toEqual(expect.arrayContaining(expected))
}
