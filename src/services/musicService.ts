import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { decryptStudentInfo, encryptStudentInfo } from '../lib/teacherCrypto';
import {
  CLASS_OPTIONS,
  COVER_ARTWORKS,
  GENRES,
  LIMITS,
  type CommentItem,
  type Genre,
  type ReactionKey,
  type Song,
} from '../types/music';

/**
 * 교사 관리 모드 초기 기본 비밀번호 안내:
 * 기본값은 "music1234" 입니다.
 */
export const ADMIN_DEFAULT_PASSCODE = 'music1234';
export const ADMIN_PASSCODE_SHA256 =
  'd2e2430a5733e187c48e7fb36ecf8255020c2b24ed5d9f2a9768cc4962feda11';

const audioBlobCache = new Map<string, string>();

export async function hashPasscode(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyTeacherPasscode(input: string): Promise<boolean> {
  const hash = await hashPasscode(input.trim());
  return hash === ADMIN_PASSCODE_SHA256;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function subscribeSongs(
  onData: (songs: Song[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const songsQuery = query(collection(db, 'songs'), where('status', '==', 'active'));

  return onSnapshot(
    songsQuery,
    (snapshot) => {
      const items: Song[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: String(data.title ?? ''),
          artistName: String(data.artistName ?? ''),
          className: String(data.className ?? ''),
          genre: (GENRES.includes(data.genre) ? data.genre : '기타') as Genre,
          description: String(data.description ?? ''),
          sourceType: data.sourceType === 'file' ? 'file' : 'link',
          audioUrl: String(data.audioUrl ?? ''),
          hasChunks: Boolean(data.hasChunks),
          chunkCount: Number(data.chunkCount ?? 0),
          mimeType: data.mimeType ? String(data.mimeType) : undefined,
          coverIndex: Math.max(0, Math.floor(Number(data.coverIndex ?? 0))),
          views: Number(data.views ?? 0),
          likes: Number(data.likes ?? 0),
          reactions: {
            fire: Number(data.reactions?.fire ?? 0),
            heart: Number(data.reactions?.heart ?? 0),
            headphones: Number(data.reactions?.headphones ?? 0),
            clap: Number(data.reactions?.clap ?? 0),
          },
          status: data.status === 'deleted' ? 'deleted' : 'active',
          createdAt: data.createdAt ?? null,
        };
      });

      items.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return bTime - aTime;
      });

      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'songs');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeComments(
  songId: string,
  onData: (comments: CommentItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const commentsQuery = query(
    collection(db, 'songs', songId, 'comments'),
    where('status', '==', 'active')
  );

  return onSnapshot(
    commentsQuery,
    (snapshot) => {
      const items: CommentItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          authorName: String(data.authorName ?? ''),
          content: String(data.content ?? ''),
          status: data.status === 'deleted' ? 'deleted' : 'active',
          createdAt: data.createdAt ?? null,
        };
      });

      items.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return aTime - bTime;
      });

      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `songs/${songId}/comments`);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface CreateSongInput {
  className: string;
  artistName: string;
  studentInfo: string;
  title: string;
  genre: Genre;
  description: string;
  sourceType: 'link';
  externalUrl: string;
  coverIndex: number;
}

export async function createSong(
  input: CreateSongInput,
  onProgress?: (label: string) => void
): Promise<string> {
  if (!db) {
    throw new Error('Firebase Firestore가 연결되지 않았습니다.');
  }

  const className = input.className.trim();
  const artistName = input.artistName.trim().slice(0, LIMITS.ARTIST_MAX);
  const studentInfo = input.studentInfo.trim().slice(0, LIMITS.STUDENT_INFO_MAX);
  const title = input.title.trim().slice(0, LIMITS.TITLE_MAX);
  const description = input.description.trim().slice(0, LIMITS.DESCRIPTION_MAX);

  if (!CLASS_OPTIONS.includes(className as (typeof CLASS_OPTIONS)[number])) {
    throw new Error('학급은 1학년 1반 ~ 1학년 5반 중에서 선택해 주세요.');
  }

  if (!artistName || !studentInfo || !title || !description) {
    throw new Error('모든 필수 항목을 입력해 주세요.');
  }

  if (!GENRES.includes(input.genre)) {
    throw new Error('유효한 장르를 선택해 주세요.');
  }

  const url = input.externalUrl.trim().slice(0, LIMITS.URL_MAX);
  if (!isValidHttpUrl(url)) {
    throw new Error('올바른 Suno 등 음원 공유 링크(https:// 또는 http://)를 입력해 주세요.');
  }

  onProgress?.('학번/이름 정보 암호화 및 등록 준비 중...');
  const encryptedStudentInfo = await encryptStudentInfo(studentInfo);

  const songPayload: Record<string, unknown> = {
    title,
    artistName,
    className,
    genre: input.genre,
    description,
    sourceType: 'link',
    audioUrl: url,
    hasChunks: false,
    chunkCount: 0,
    coverIndex: Math.max(0, Math.min(COVER_ARTWORKS.length - 1, Math.floor(input.coverIndex))),
    views: 0,
    likes: 0,
    reactions: {
      fire: 0,
      heart: 0,
      headphones: 0,
      clap: 0,
    },
    status: 'active',
    createdAt: serverTimestamp(),
  };

  onProgress?.('Firestore에 곡 정보 저장 중...');

  try {
    const songRef = await addDoc(collection(db, 'songs'), songPayload);
    await setDoc(doc(db, 'songs', songRef.id, 'private', 'info'), {
      encryptedStudentInfo,
      createdAt: serverTimestamp(),
    });
    return songRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'songs');
  }
}

export async function fetchDecryptedStudentInfoMap(
  songIds: string[],
  privateKey: CryptoKey
): Promise<Record<string, string>> {
  if (!db || songIds.length === 0) return {};

  const results = await Promise.allSettled(
    songIds.map(async (songId) => {
      const snap = await getDoc(doc(db!, 'songs', songId, 'private', 'info'));
      if (!snap.exists()) {
        return { songId, value: '(미등록)' };
      }
      const encrypted = String(snap.data().encryptedStudentInfo ?? '');
      if (!encrypted) {
        return { songId, value: '(미등록)' };
      }
      const plain = await decryptStudentInfo(privateKey, encrypted);
      return { songId, value: plain };
    })
  );

  const map: Record<string, string> = {};
  for (const res of results) {
    if (res.status === 'fulfilled') {
      map[res.value.songId] = res.value.value;
    }
  }
  return map;
}

export async function resolveSongAudioUrl(song: Song): Promise<string> {
  if (song.sourceType === 'link') {
    return song.audioUrl;
  }

  if (!song.hasChunks && song.audioUrl.startsWith('data:audio/')) {
    return song.audioUrl;
  }

  const cached = audioBlobCache.get(song.id);
  if (cached) {
    return cached;
  }

  if (!db) {
    throw new Error('Firestore 연결이 필요합니다.');
  }

  try {
    const snapshot = await getDocs(collection(db, 'songs', song.id, 'chunks'));
    const chunks = snapshot.docs
      .map((d) => ({
        index: Number(d.data().index ?? 0),
        data: String(d.data().data ?? ''),
      }))
      .sort((a, b) => a.index - b.index);

    if (chunks.length === 0) {
      throw new Error('오디오 데이터를 찾을 수 없습니다.');
    }

    const fullDataUrl = chunks.map((c) => c.data).join('');
    const response = await fetch(fullDataUrl);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    audioBlobCache.set(song.id, objectUrl);
    return objectUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `songs/${song.id}/chunks`);
  }
}

export async function incrementView(songId: string): Promise<void> {
  if (!db) return;
  try {
    await updateDoc(doc(db, 'songs', songId), {
      views: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${songId}`);
  }
}

export async function toggleLike(songId: string, currentlyLiked: boolean): Promise<void> {
  if (!db) return;
  const songRef = doc(db, 'songs', songId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(songRef);
      if (!snap.exists()) return;
      const currentLikes = Number(snap.data().likes ?? 0);
      const nextLikes = currentlyLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1;
      if (nextLikes !== currentLikes) {
        tx.update(songRef, { likes: nextLikes });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${songId}`);
  }
}

export async function incrementReaction(songId: string, key: ReactionKey): Promise<void> {
  if (!db) return;
  try {
    await updateDoc(doc(db, 'songs', songId), {
      [`reactions.${key}`]: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${songId}`);
  }
}

export async function addComment(
  songId: string,
  authorName: string,
  content: string
): Promise<void> {
  if (!db) {
    throw new Error('Firebase Firestore가 연결되지 않았습니다.');
  }

  const safeAuthor = authorName.trim().slice(0, LIMITS.ARTIST_MAX);
  const safeContent = content.trim().slice(0, LIMITS.COMMENT_MAX);

  if (!safeAuthor || !safeContent) {
    throw new Error('닉네임과 감상평을 모두 입력해 주세요.');
  }

  try {
    await addDoc(collection(db, 'songs', songId, 'comments'), {
      authorName: safeAuthor,
      content: safeContent,
      status: 'active',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `songs/${songId}/comments`);
  }
}

export async function deleteSongAsTeacher(songId: string, passcode: string | null): Promise<void> {
  if (!db) return;
  const songRef = doc(db, 'songs', songId);

  try {
    if (auth?.currentUser?.email === 'yesora81@gmail.com' && auth.currentUser.emailVerified) {
      await deleteDoc(songRef);
      return;
    }

    if (!passcode) {
      throw new Error('교사 관리자 인증이 필요합니다.');
    }

    const modHash = await hashPasscode(passcode);
    await updateDoc(songRef, {
      status: 'deleted',
      modHash,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `songs/${songId}`);
  }
}

export async function deleteCommentAsTeacher(
  songId: string,
  commentId: string,
  passcode: string | null
): Promise<void> {
  if (!db) return;
  const commentRef = doc(db, 'songs', songId, 'comments', commentId);

  try {
    if (auth?.currentUser?.email === 'yesora81@gmail.com' && auth.currentUser.emailVerified) {
      await deleteDoc(commentRef);
      return;
    }

    if (!passcode) {
      throw new Error('교사 관리자 인증이 필요합니다.');
    }

    const modHash = await hashPasscode(passcode);
    await updateDoc(commentRef, {
      status: 'deleted',
      modHash,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `songs/${songId}/comments/${commentId}`);
  }
}
