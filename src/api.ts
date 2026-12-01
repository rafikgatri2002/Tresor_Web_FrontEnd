import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// URL du backend, par ordre de priorité :
//  1. variable EXPO_PUBLIC_API_URL (ex. l'URL Azure en production) ;
//  2. en développement avec Expo Go : l'IP du PC qui fait tourner "expo start", port 8000
//     (le téléphone ne peut pas joindre "localhost", qui désigne le téléphone lui-même) ;
//  3. "extra.apiUrl" dans app.json (http://localhost:8000, utile pour le web).
function devServerApiUrl(): string | null {
  const hostUri = Constants.expoConfig?.hostUri; // ex. "192.168.1.20:8081"
  const host = hostUri?.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return `http://${host}:8000`;
}

export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ||
  devServerApiUrl() ||
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ||
  'http://localhost:8000'
).replace(/\/$/, '');

const KEYS = { teacher: 'thugga.teacherToken', student: 'thugga.studentToken', device: 'thugga.deviceId' };

export const storage = {
  getTeacherToken: () => AsyncStorage.getItem(KEYS.teacher),
  setTeacherToken: (t: string | null) =>
    t ? AsyncStorage.setItem(KEYS.teacher, t) : AsyncStorage.removeItem(KEYS.teacher),
  getStudentToken: () => AsyncStorage.getItem(KEYS.student),
  setStudentToken: (t: string | null) =>
    t ? AsyncStorage.setItem(KEYS.student, t) : AsyncStorage.removeItem(KEYS.student),
  /** Identifiant stable de l'appareil : la participation y est liée à la première ouverture. */
  async getDeviceId(): Promise<string> {
    let id = await AsyncStorage.getItem(KEYS.device);
    if (!id) {
      id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      await AsyncStorage.setItem(KEYS.device, id);
    }
    return id;
  },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Role = 'teacher' | 'student' | 'none';

async function request<T>(role: Role, method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token =
    role === 'teacher' ? await storage.getTeacherToken() : role === 'student' ? await storage.getStudentToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, `Serveur injoignable (${API_URL}). Vérifiez votre connexion.`);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    let msg = 'Erreur inattendue';
    if (typeof data.detail === 'string') msg = data.detail;
    else if (Array.isArray(data.detail)) msg = data.detail.map((d: { msg: string }) => d.msg.replace(/^Value error, /, '')).join('\n');
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

const make = (role: Role) => ({
  get: <T>(p: string) => request<T>(role, 'GET', p),
  post: <T>(p: string, b?: unknown) => request<T>(role, 'POST', p, b ?? {}),
  put: <T>(p: string, b: unknown) => request<T>(role, 'PUT', p, b),
  patch: <T>(p: string, b: unknown) => request<T>(role, 'PATCH', p, b),
  del: <T>(p: string) => request<T>(role, 'DELETE', p),
});

export const publicApi = make('none');
export const teacherApi = make('teacher');
export const studentApi = make('student');

// ----------------------------------------------------------------- types
export type Game = {
  id: string;
  title: string;
  description: string;
  course_text: string;
  treasure_message: string;
  summaries?: Record<string, string>;
  question_count?: number;
  participant_count?: number;
};

export type Question = {
  id: string;
  text: string;
  type: 'mcq' | 'text';
  choices: string[];
  correct_index: number | null;
  accepted_answers: string[];
  explanation: string;
};

export type Student = { id: string; name: string; email: string; participations: number };

export type Report = {
  student_name: string;
  total_questions: number;
  correct: number;
  incorrect: number;
  percent: number;
  total_time_seconds: number | null;
  treasure_unlocked: boolean;
  treasure_status: string;
  threshold_percent: number;
  required_correct: number;
  message: string;
};

export type Participation = {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  code: string;
  link: string;
  status: 'invited' | 'in_progress' | 'finished';
  answered: number;
  total: number;
  report: Report | null;
};

export type PlayState = {
  student_name: string;
  game: { title: string; description: string; has_course: boolean };
  status: 'in_progress' | 'finished';
  max_attempts: number;
  threshold_percent: number;
  total: number;
  index?: number;
  question?: { id: string; text: string; type: 'mcq' | 'text'; choices: string[] };
  attempts_left?: number;
  previous_attempts?: (string | number)[];
  report?: Report;
};

export type AnswerResult = {
  correct: boolean;
  attempts_used: number;
  attempts_left: number;
  question_done: boolean;
  correct_answer: string | null;
  explanation: string;
  finished: boolean;
};

export function formatDuration(
  seconds: number | null | undefined,
  units: { min: string; sec: string; none: string } = { min: 'min', sec: 's', none: '—' },
): string {
  if (seconds == null) return units.none;
  const s = Math.round(seconds);
  const m = Math.floor(s / 60);
  return m ? `${m} ${units.min} ${String(s % 60).padStart(2, '0')} ${units.sec}` : `${s} ${units.sec}`;
}
