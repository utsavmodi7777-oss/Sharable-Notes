import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  encrypted: boolean;
  iv?: string;
  salt?: string;
  createdAt: number;
  updatedAt: number;
  versions?: NoteVersion[];
}

export interface NoteVersion {
  content: string;
  timestamp: number;
}

interface NotesDB extends DBSchema {
  notes: {
    key: string;
    value: Note;
  };
}

let dbInstance: IDBPDatabase<NotesDB> | null = null;
// BroadcastChannel for cross-tab synchronization
let bc: BroadcastChannel | null = null;

function getBroadcastChannel() {
  try {
    if (!bc && typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('notes_channel');
    }
  } catch (e) {
    bc = null;
  }
  return bc;
}

export async function getDB() {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<NotesDB>('notesDB', 1, {
    upgrade(db) {
      db.createObjectStore('notes', { keyPath: 'id' });
    },
  });

  return dbInstance;
}

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAll('notes');
}

export async function getNote(id: string): Promise<Note | undefined> {
  const db = await getDB();
  return db.get('notes', id);
}

export async function saveNote(note: Note): Promise<void> {
  const db = await getDB();
  await db.put('notes', note);
  // notify other tabs
  const channel = getBroadcastChannel();
  try {
    channel?.postMessage({ type: 'note_saved', id: note.id });
  } catch {}
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
  const channel = getBroadcastChannel();
  try {
    channel?.postMessage({ type: 'note_deleted', id });
  } catch {}
}

export async function searchNotes(query: string): Promise<Note[]> {
  const notes = await getAllNotes();
  const lowerQuery = query.toLowerCase();
  
  return notes.filter(note => 
    note.title.toLowerCase().includes(lowerQuery) || 
    note.content.toLowerCase().includes(lowerQuery)
  );
}

// helper for bulk import to notify other tabs
export async function importNotes(notes: Note[]) {
  const db = await getDB();
  const tx = db.transaction('notes', 'readwrite');
  for (const note of notes) {
    tx.store.put(note);
  }
  await tx.done;
  const channel = getBroadcastChannel();
  try { channel?.postMessage({ type: 'notes_imported', count: notes.length }); } catch {}
}
