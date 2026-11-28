import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ExerciseResponse } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ExerciseService {
  private readonly apiUrl = `${environment.apiUrl}/api/exercises`;
  private cachedExercises$: Observable<ExerciseResponse[]> | null = null;
  private memoryCache: ExerciseResponse[] = [];

  constructor(private http: HttpClient) {}

  /**
   * GET /api/exercises
   * Retrieves all available exercises (cached in memory for high performance).
   */
  getAllExercises(forceRefresh = false): Observable<ExerciseResponse[]> {
    if (!this.cachedExercises$ || forceRefresh) {
      this.cachedExercises$ = this.http.get<ExerciseResponse[]>(this.apiUrl).pipe(
        tap(data => {
          this.memoryCache = data;
        }),
        catchError(() => {
          // If offline or initial fallback
          return of(this.memoryCache);
        }),
        shareReplay(1)
      );
    }
    return this.cachedExercises$;
  }

  getExerciseById(id: number): ExerciseResponse | undefined {
    return this.memoryCache.find(e => e.id === id);
  }
}
