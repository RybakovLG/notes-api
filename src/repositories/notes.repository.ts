import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import type { Note, NoteBodyCreate, NoteGetAllQuery, PaginateQuery } from '#models/notes.models.ts'
import { env } from '../config.ts'

let writeQueue: Promise<unknown> = Promise.resolve()

async function safeTask<T>(task: () => Promise<T>): Promise<T> {
	const result = writeQueue.then(task)
	writeQueue = result.catch(() => {})
	return result
}

const NOTES_ENCODING = 'utf-8'

// Атомарная запись: пишем во временный файл и переименовываем поверх основного.
// На месте notes.json всегда целый файл — старый или новый, недописанного не бывает.
async function writeNotes(notes: Note[]) {
	const tmpPath = `${env.NOTES_PATH}.tmp`

	await fs.writeFile(tmpPath, JSON.stringify(notes), NOTES_ENCODING)
	await fs.rename(tmpPath, env.NOTES_PATH)
}

function paginated<T>(data: T[], { limit, offset }: PaginateQuery) {
	return {
		notes: data.slice(offset, offset + limit),
		total: data.length,
	}
}

async function getPaginatedNotes(
	query: NoteGetAllQuery,
): Promise<{ total: number; notes: Note[] }> {
	let notes = await readAllNotes()
	const { limit, offset, q } = query

	if (q) {
		notes = notes.filter((note) => note.text.toLowerCase().includes(q))
	}

	return paginated(notes, { limit, offset })
}

async function readAllNotes(): Promise<Note[]> {
	try {
		const notesJson = await fs.readFile(env.NOTES_PATH, NOTES_ENCODING)
		return JSON.parse(notesJson)
	} catch (e) {
		if (isFileNotFound(e)) return []
		throw e
	}
}

function isFileNotFound(e: unknown) {
	return e instanceof Error && 'code' in e && e.code === 'ENOENT'
}

async function addNote(text: NoteBodyCreate['text']) {
	const notes = await readAllNotes()
	const newNote: Note = { text, id: randomUUID() }
	notes.push(newNote)

	await writeNotes(notes)
	return newNote
}

async function findNoteById(id: Note['id']) {
	const notes = await readAllNotes()
	return notes.find((note) => note.id === id) ?? null
}

async function updateNote(note: Note): Promise<Note | null> {
	const notes = await readAllNotes()
	const foundNote = notes.find((_note) => _note.id === note.id)

	if (!foundNote) {
		return null
	}

	foundNote.text = note.text
	await writeNotes(notes)

	return foundNote
}

async function deleteNote(id: Note['id']): Promise<boolean> {
	const notes = await readAllNotes()
	const foundIndex = notes.findIndex((_note) => _note.id === id)

	if (foundIndex === -1) {
		return false
	}

	notes.splice(foundIndex, 1)
	await writeNotes(notes)

	return true
}

async function readAllCount(): Promise<number> {
	return await readAllNotes().then((n) => n.length)
}

export const noteRepo = {
	write: async (note: NoteBodyCreate) => safeTask(() => addNote(note.text)),
	readPaginated: async (query: NoteGetAllQuery) => safeTask(() => getPaginatedNotes(query)),
	readAll: async () => safeTask(() => readAllNotes()),
	readAllCount: async () => safeTask(() => readAllCount()),
	findById: async (id: Note['id']) => safeTask(() => findNoteById(id)),
	update: async (note: Note) => safeTask(() => updateNote(note)),
	delete: async (id: Note['id']) => safeTask(() => deleteNote(id)),
}
