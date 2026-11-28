import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ActiveWorkoutSession,
  ExerciseResponse,
  WorkoutExerciseItem,
  WorkoutRequest,
  WorkoutResponse,
  WorkoutSet
} from '../models';

const ACTIVE_WORKOUT_STORAGE_KEY = 'gymapp_active_workout';

@Injectable({
  providedIn: 'root'
})
export class WorkoutService {
  private readonly apiUrl = `${environment.apiUrl}/api/workouts`;

  private activeWorkoutSubject = new BehaviorSubject<ActiveWorkoutSession | null>(this.loadActiveWorkoutFromStorage());
  public activeWorkout$ = this.activeWorkoutSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * POST /api/workouts
   */
  addWorkout(request: WorkoutRequest): Observable<WorkoutResponse> {
    return this.http.post<WorkoutResponse>(this.apiUrl, request);
  }

  /**
   * POST /api/workouts/batch
   */
  addWorkoutsBatch(requests: WorkoutRequest[]): Observable<WorkoutResponse[]> {
    return this.http.post<WorkoutResponse[]>(`${this.apiUrl}/batch`, requests);
  }

  /**
   * GET /api/workouts
   */
  getAllWorkouts(): Observable<WorkoutResponse[]> {
    return this.http.get<WorkoutResponse[]>(this.apiUrl).pipe(
      catchError(() => of([]))
    );
  }

  /**
   * GET /api/workouts/latest
   */
  getLatestWorkout(): Observable<WorkoutResponse | null> {
    return this.http.get<WorkoutResponse>(`${this.apiUrl}/latest`).pipe(
      catchError(() => of(null))
    );
  }

  /**
   * DELETE /api/workouts/{id}
   */
  deleteWorkout(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // ===================== ACTIVE WORKOUT SESSION MANAGEMENT =====================

  public getActiveWorkout(): ActiveWorkoutSession | null {
    return this.activeWorkoutSubject.value;
  }

  public startWorkout(name: string, initialExercises: ExerciseResponse[] = [], planId?: string): ActiveWorkoutSession {
    const items: WorkoutExerciseItem[] = initialExercises.map(ex => ({
      exercise: ex,
      sets: [
        { setNumber: 1, weight: 40, reps: 10, completed: false },
        { setNumber: 2, weight: 40, reps: 10, completed: false },
        { setNumber: 3, weight: 40, reps: 10, completed: false }
      ]
    }));

    const session: ActiveWorkoutSession = {
      name: name || 'Nowy Trening',
      planId,
      startTime: Date.now(),
      items
    };

    this.saveActiveWorkoutState(session);
    return session;
  }

  public saveActiveWorkoutState(session: ActiveWorkoutSession | null): void {
    if (session) {
      localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
    }
    this.activeWorkoutSubject.next(session);
  }

  public clearActiveWorkout(): void {
    this.saveActiveWorkoutState(null);
  }

  public addExerciseToActiveWorkout(exercise: ExerciseResponse): void {
    const current = this.getActiveWorkout();
    if (!current) return;

    // Check if exercise already in workout
    const exists = current.items.some(i => i.exercise.id === exercise.id);
    if (!exists) {
      current.items.push({
        exercise,
        sets: [
          { setNumber: 1, weight: 40, reps: 10, completed: false },
          { setNumber: 2, weight: 40, reps: 10, completed: false },
          { setNumber: 3, weight: 40, reps: 10, completed: false }
        ]
      });
      this.saveActiveWorkoutState(current);
    }
  }

  private loadActiveWorkoutFromStorage(): ActiveWorkoutSession | null {
    try {
      const data = localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  /**
   * Plays a pleasant rest completion chime using HTML5 Web Audio API
   */
  public playTimerCompletionSound(): void {
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Audio autoplay policy fallback
    }
  }
}
