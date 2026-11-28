import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ToolbarModule } from 'primeng/toolbar';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { DialogModule } from 'primeng/dialog';

import { AuthService, ExerciseService, WorkoutService } from '../../services';
import {
  ActiveWorkoutSession,
  DEFAULT_TRAINING_PLANS,
  ExerciseResponse,
  TrainingPlan,
  WorkoutResponse
} from '../../models';
import { ExerciseGifComponent } from '../../components/exercise-gif/exercise-gif.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CardModule,
    ToolbarModule,
    DropdownModule,
    InputNumberModule,
    ToastModule,
    TagModule,
    ProgressSpinnerModule,
    DialogModule,
    ExerciseGifComponent
  ],
  providers: [MessageService],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  workoutsHistory: WorkoutResponse[] = [];
  filteredHistory: WorkoutResponse[] = [];
  latestWorkout: WorkoutResponse | null = null;
  activeWorkout: ActiveWorkoutSession | null = null;
  exercises: ExerciseResponse[] = [];
  plans: TrainingPlan[] = DEFAULT_TRAINING_PLANS;

  loading = true;
  historySearchQuery = '';

  // Quick stats
  totalWorkouts = 0;
  totalVolume = 0;
  favoriteExercise = '-';
  lastWorkoutDate: string | null = null;

  // Quick Add Set Dialog (optional fast log)
  displayQuickAddDialog = false;
  quickExerciseId: number | null = null;
  quickSets = 3;
  quickReps = 10;
  quickWeight = 50;
  savingQuickWorkout = false;

  constructor(
    private authService: AuthService,
    private exerciseService: ExerciseService,
    private workoutService: WorkoutService,
    private messageService: MessageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.workoutService.activeWorkout$.subscribe(w => {
      this.activeWorkout = w;
    });

    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading = true;

    // Load exercises
    this.exerciseService.getAllExercises().subscribe(exs => {
      this.exercises = exs;
      if (exs.length > 0) {
        this.quickExerciseId = exs[0].id;
      }
    });

    // Load all workouts history
    this.workoutService.getAllWorkouts().subscribe({
      next: (data) => {
        this.workoutsHistory = data || [];
        this.filteredHistory = [...this.workoutsHistory];
        this.computeStats();
        this.loading = false;
      },
      error: () => {
        this.workoutsHistory = [];
        this.filteredHistory = [];
        this.loading = false;
      }
    });
  }

  computeStats(): void {
    if (!this.workoutsHistory || this.workoutsHistory.length === 0) {
      this.totalWorkouts = 0;
      this.totalVolume = 0;
      this.favoriteExercise = '-';
      this.lastWorkoutDate = null;
      this.latestWorkout = null;
      return;
    }

    this.latestWorkout = this.workoutsHistory[0];
    this.totalWorkouts = this.workoutsHistory.length;
    this.lastWorkoutDate = this.workoutsHistory[0].createdAt;

    // Calculate total volume (sets * reps * weight)
    let vol = 0;
    const exerciseCountMap: { [name: string]: number } = {};

    for (const w of this.workoutsHistory) {
      vol += (w.sets || 0) * (w.reps || 0) * (w.weight || 0);

      const name = w.exercise?.name || 'Inne';
      exerciseCountMap[name] = (exerciseCountMap[name] || 0) + 1;
    }

    this.totalVolume = Math.round(vol);

    // Find favorite/most frequent exercise
    let maxCount = 0;
    let topEx = '-';
    for (const [name, count] of Object.entries(exerciseCountMap)) {
      if (count > maxCount) {
        maxCount = count;
        topEx = name;
      }
    }
    this.favoriteExercise = topEx;
  }

  filterHistory(): void {
    const q = this.historySearchQuery.trim().toLowerCase();
    if (!q) {
      this.filteredHistory = [...this.workoutsHistory];
      return;
    }

    this.filteredHistory = this.workoutsHistory.filter(w => {
      const exName = w.exercise?.name?.toLowerCase() || '';
      const cat = w.exercise?.category?.toLowerCase() || '';
      return exName.includes(q) || cat.includes(q);
    });
  }

  deleteHistoryEntry(workout: WorkoutResponse, event: Event): void {
    event.stopPropagation();
    if (confirm(`Czy na pewno chcesz usunąć wpis "${workout.exercise?.name}" z historii?`)) {
      this.workoutService.deleteWorkout(workout.id).subscribe({
        next: () => {
          this.workoutsHistory = this.workoutsHistory.filter(w => w.id !== workout.id);
          this.filterHistory();
          this.computeStats();
          this.messageService.add({
            severity: 'success',
            summary: 'Usunięto',
            detail: 'Wpis treningowy został usunięty.'
          });
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Błąd',
            detail: 'Nie udało się usunąć wpisu.'
          });
        }
      });
    }
  }

  startNewWorkout(): void {
    this.router.navigate(['/workout']);
  }

  startPlanWorkout(plan: TrainingPlan): void {
    const planExercises = this.exercises.filter(ex =>
      plan.exerciseNames.some(name => ex.name.toLowerCase() === name.toLowerCase())
    );

    this.workoutService.startWorkout(plan.name, planExercises, plan.id);
    this.messageService.add({
      severity: 'success',
      summary: 'Rozpoczęto: ' + plan.name,
      detail: `Załadowano ${planExercises.length} ćwiczeń do aktywnego treningu.`
    });
    this.router.navigate(['/workout']);
  }

  openQuickAddModal(): void {
    this.displayQuickAddDialog = true;
  }

  saveQuickWorkout(): void {
    if (!this.quickExerciseId || !this.quickSets || !this.quickReps || this.quickWeight === null) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Uwaga',
        detail: 'Wypełnij wszystkie pola formularza.'
      });
      return;
    }

    this.savingQuickWorkout = true;
    this.workoutService.addWorkout({
      exerciseId: this.quickExerciseId,
      sets: this.quickSets,
      reps: this.quickReps,
      weight: this.quickWeight
    }).subscribe({
      next: (saved) => {
        this.savingQuickWorkout = false;
        this.displayQuickAddDialog = false;
        this.workoutsHistory.unshift(saved);
        this.filterHistory();
        this.computeStats();
        this.messageService.add({
          severity: 'success',
          summary: 'Sukces',
          detail: 'Trening został pomyślnie dodany do historii!'
        });
      },
      error: () => {
        this.savingQuickWorkout = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Błąd',
          detail: 'Nie udało się zapisać wpisu treningowego.'
        });
      }
    });
  }

  getCategoryColor(category?: string): string {
    if (!category) return '#64748b';
    const c = category.toLowerCase();
    if (c.includes('klatka')) return '#ef4444';
    if (c.includes('plecy')) return '#0284c7';
    if (c.includes('nogi')) return '#10b981';
    if (c.includes('barki')) return '#f59e0b';
    if (c.includes('biceps')) return '#8b5cf6';
    if (c.includes('triceps')) return '#ec4899';
    if (c.includes('brzuch')) return '#06b6d4';
    return '#6366f1';
  }

  onImageError(event: Event, workout: WorkoutResponse): void {
    const target = event.target as HTMLImageElement | null;
    if (target) {
      target.src = workout.exercise?.gifUrl || 'assets/exercises/exercise_1.gif';
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth']);
  }
}
