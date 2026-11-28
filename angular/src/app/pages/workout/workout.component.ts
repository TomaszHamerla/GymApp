import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService } from 'primeng/api';

import { AuthService, ExerciseService, WorkoutService } from '../../services';
import {
  ActiveWorkoutSession,
  DEFAULT_TRAINING_PLANS,
  ExerciseResponse,
  TrainingPlan,
  WorkoutExerciseItem,
  WorkoutRequest,
  WorkoutSet
} from '../../models';
import { ExerciseGifComponent } from '../../components/exercise-gif/exercise-gif.component';

@Component({
  selector: 'app-workout',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CardModule,
    InputTextModule,
    InputNumberModule,
    DialogModule,
    TagModule,
    ToastModule,
    ToolbarModule,
    CheckboxModule,
    ExerciseGifComponent
  ],
  providers: [MessageService],
  templateUrl: './workout.component.html',
  styleUrl: './workout.component.scss'
})
export class WorkoutComponent implements OnInit, OnDestroy {
  activeSession: ActiveWorkoutSession | null = null;
  plans: TrainingPlan[] = DEFAULT_TRAINING_PLANS;
  availableExercises: ExerciseResponse[] = [];

  // Duration Stopwatch
  durationSeconds = 0;
  private stopwatchInterval: any = null;

  // Rest Timer
  restTimeRemaining = 0;
  restTimerDuration = 90; // default 90s
  restTimerRunning = false;
  autoStartTimerOnSetComplete = true;
  timerCompletedPulse = false;
  private restTimerInterval: any = null;

  // Add Exercise Dialog
  displayAddExerciseDialog = false;
  exerciseSearchQuery = '';
  filteredAddExercises: ExerciseResponse[] = [];

  // Finish Workout Dialog
  displayFinishDialog = false;
  savingWorkout = false;
  summaryTotalWeight = 0;
  summaryTotalSets = 0;
  summaryDurationFormatted = '';

  // Collapsed exercise GIFs map
  gifVisibilityMap: { [exerciseId: number]: boolean } = {};

  constructor(
    private workoutService: WorkoutService,
    private exerciseService: ExerciseService,
    private authService: AuthService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.loadAvailableExercises();

    this.activeSession = this.workoutService.getActiveWorkout();
    if (this.activeSession) {
      this.startDurationStopwatch();
    }
  }

  ngOnDestroy(): void {
    this.stopDurationStopwatch();
    this.stopRestTimer();
  }

  loadAvailableExercises(): void {
    this.exerciseService.getAllExercises().subscribe(data => {
      this.availableExercises = data;
      this.filterAddExercises();
    });
  }

  // ===================== WORKOUT LIFECYCLE =====================

  startEmptyWorkout(): void {
    this.activeSession = this.workoutService.startWorkout('Trening Własny', []);
    this.startDurationStopwatch();
    this.messageService.add({
      severity: 'info',
      summary: 'Trening rozpoczęty',
      detail: 'Możesz teraz dodać ćwiczenia do swojego treningu.'
    });
  }

  startPlanWorkout(plan: TrainingPlan): void {
    const planExercises = this.availableExercises.filter(ex =>
      plan.exerciseNames.some(name => ex.name.toLowerCase() === name.toLowerCase())
    );

    this.activeSession = this.workoutService.startWorkout(plan.name, planExercises, plan.id);
    this.startDurationStopwatch();
    this.messageService.add({
      severity: 'success',
      summary: 'Rozpoczęto plan: ' + plan.name,
      detail: `Załadowano ${planExercises.length} ćwiczeń zgodnie z planem.`
    });
  }

  cancelWorkout(): void {
    if (confirm('Czy na pewno chcesz anulować i odrzucić bieżący trening?')) {
      this.stopDurationStopwatch();
      this.stopRestTimer();
      this.workoutService.clearActiveWorkout();
      this.activeSession = null;
      this.messageService.add({
        severity: 'warn',
        summary: 'Trening anulowany',
        detail: 'Bieżący trening został usunięty.'
      });
    }
  }

  openFinishDialog(): void {
    if (!this.activeSession || this.activeSession.items.length === 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Pusty trening',
        detail: 'Dodaj przynajmniej jedno ćwiczenie przed zakończeniem treningu.'
      });
      return;
    }

    // Calculate summary
    let totalWeight = 0;
    let completedSets = 0;

    for (const item of this.activeSession.items) {
      for (const set of item.sets) {
        if (set.completed) {
          totalWeight += (set.weight || 0) * (set.reps || 0);
          completedSets++;
        }
      }
    }

    if (completedSets === 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Brak ukończonych serii',
        detail: 'Oznacz przynajmniej jedną serię jako ukończoną (ptaszek).'
      });
      return;
    }

    this.summaryTotalWeight = Math.round(totalWeight);
    this.summaryTotalSets = completedSets;
    this.summaryDurationFormatted = this.getFormattedDuration();
    this.displayFinishDialog = true;
  }

  confirmFinishWorkout(): void {
    if (!this.activeSession) return;
    this.savingWorkout = true;

    // Collect all completed sets to save to backend
    const requests: WorkoutRequest[] = [];
    for (const item of this.activeSession.items) {
      const completedSets = item.sets.filter(s => s.completed);
      if (completedSets.length > 0) {
        // Average weight and reps across completed sets for this exercise record
        const totalReps = completedSets.reduce((acc, s) => acc + s.reps, 0);
        const avgWeight = completedSets.reduce((acc, s) => acc + s.weight, 0) / completedSets.length;
        requests.push({
          exerciseId: item.exercise.id,
          sets: completedSets.length,
          reps: Math.round(totalReps / completedSets.length),
          weight: Math.round(avgWeight * 10) / 10
        });
      }
    }

    this.workoutService.addWorkoutsBatch(requests).subscribe({
      next: () => {
        this.savingWorkout = false;
        this.displayFinishDialog = false;
        this.stopDurationStopwatch();
        this.stopRestTimer();
        this.workoutService.clearActiveWorkout();
        this.activeSession = null;

        this.messageService.add({
          severity: 'success',
          summary: 'Trening zapisany!',
          detail: 'Świetna robota! Trening został pomyślnie dodany do Twojej historii.'
        });

        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 1200);
      },
      error: () => {
        this.savingWorkout = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Błąd zapisu',
          detail: 'Nie udało się zapisać treningu w bazie. Spróbuj ponownie.'
        });
      }
    });
  }

  // ===================== DURATION STOPWATCH =====================

  private startDurationStopwatch(): void {
    this.stopDurationStopwatch();
    if (!this.activeSession) return;

    const elapsed = Math.floor((Date.now() - this.activeSession.startTime) / 1000);
    this.durationSeconds = Math.max(0, elapsed);

    this.stopwatchInterval = setInterval(() => {
      this.durationSeconds++;
    }, 1000);
  }

  private stopDurationStopwatch(): void {
    if (this.stopwatchInterval) {
      clearInterval(this.stopwatchInterval);
      this.stopwatchInterval = null;
    }
  }

  getFormattedDuration(): string {
    const mins = Math.floor(this.durationSeconds / 60);
    const secs = this.durationSeconds % 60;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${remMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${remMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  // ===================== REST TIMER =====================

  startRestTimer(seconds?: number): void {
    if (seconds) {
      this.restTimerDuration = seconds;
    }
    this.restTimeRemaining = this.restTimerDuration;
    this.restTimerRunning = true;
    this.timerCompletedPulse = false;

    this.stopRestTimerInterval();
    this.restTimerInterval = setInterval(() => {
      if (this.restTimeRemaining > 0) {
        this.restTimeRemaining--;
      } else {
        this.onRestTimerComplete();
      }
    }, 1000);
  }

  togglePauseRestTimer(): void {
    if (this.restTimerRunning) {
      this.stopRestTimerInterval();
      this.restTimerRunning = false;
    } else {
      if (this.restTimeRemaining <= 0) {
        this.restTimeRemaining = this.restTimerDuration;
      }
      this.restTimerRunning = true;
      this.restTimerInterval = setInterval(() => {
        if (this.restTimeRemaining > 0) {
          this.restTimeRemaining--;
        } else {
          this.onRestTimerComplete();
        }
      }, 1000);
    }
  }

  addTimerSeconds(sec: number): void {
    this.restTimeRemaining = Math.max(0, this.restTimeRemaining + sec);
  }

  resetRestTimer(): void {
    this.stopRestTimer();
    this.restTimeRemaining = 0;
  }

  private stopRestTimer(): void {
    this.stopRestTimerInterval();
    this.restTimerRunning = false;
  }

  private stopRestTimerInterval(): void {
    if (this.restTimerInterval) {
      clearInterval(this.restTimerInterval);
      this.restTimerInterval = null;
    }
  }

  private onRestTimerComplete(): void {
    this.stopRestTimer();
    this.timerCompletedPulse = true;
    this.workoutService.playTimerCompletionSound();
    this.messageService.add({
      severity: 'info',
      summary: 'Koniec przerwy!',
      detail: 'Czas na kolejną serię. Dajesz czadu!'
    });

    setTimeout(() => {
      this.timerCompletedPulse = false;
    }, 4000);
  }

  getFormattedRestTime(): string {
    const mins = Math.floor(this.restTimeRemaining / 60);
    const secs = this.restTimeRemaining % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  getRestProgressPercent(): number {
    if (this.restTimerDuration <= 0) return 0;
    return Math.round(((this.restTimerDuration - this.restTimeRemaining) / this.restTimerDuration) * 100);
  }

  // ===================== SET & EXERCISE MANIPULATION =====================

  onSetCompletedChange(set: WorkoutSet): void {
    this.saveState();
    if (set.completed && this.autoStartTimerOnSetComplete) {
      this.startRestTimer(this.restTimerDuration);
    }
  }

  addSet(item: WorkoutExerciseItem): void {
    const lastSet = item.sets[item.sets.length - 1];
    const newSet: WorkoutSet = {
      setNumber: item.sets.length + 1,
      weight: lastSet ? lastSet.weight : 40,
      reps: lastSet ? lastSet.reps : 10,
      completed: false
    };
    item.sets.push(newSet);
    this.saveState();
  }

  removeSet(item: WorkoutExerciseItem, index: number): void {
    if (item.sets.length <= 1) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Uwaga',
        detail: 'Ćwiczenie musi posiadać co najmniej jedną serię.'
      });
      return;
    }
    item.sets.splice(index, 1);
    // Renumber remaining sets
    item.sets.forEach((s, i) => (s.setNumber = i + 1));
    this.saveState();
  }

  removeExercise(index: number): void {
    if (!this.activeSession) return;
    this.activeSession.items.splice(index, 1);
    this.saveState();
    this.messageService.add({
      severity: 'info',
      summary: 'Ćwiczenie usunięte',
      detail: 'Usunięto ćwiczenie z treningu.'
    });
  }

  toggleGif(exerciseId: number): void {
    this.gifVisibilityMap[exerciseId] = !this.gifVisibilityMap[exerciseId];
  }

  saveState(): void {
    if (this.activeSession) {
      this.workoutService.saveActiveWorkoutState(this.activeSession);
    }
  }

  // ===================== ADD EXERCISE DIALOG =====================

  openAddExerciseDialog(): void {
    this.exerciseSearchQuery = '';
    this.filterAddExercises();
    this.displayAddExerciseDialog = true;
  }

  filterAddExercises(): void {
    const q = this.exerciseSearchQuery.trim().toLowerCase();
    const existingIds = this.activeSession ? this.activeSession.items.map(i => i.exercise.id) : [];

    this.filteredAddExercises = this.availableExercises.filter(ex => {
      const matchSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        (ex.category && ex.category.toLowerCase().includes(q)) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q));
      return matchSearch;
    });
  }

  isExerciseInSession(exId: number): boolean {
    return this.activeSession ? this.activeSession.items.some(i => i.exercise.id === exId) : false;
  }

  addSelectedExercise(exercise: ExerciseResponse): void {
    if (!this.activeSession) return;
    this.workoutService.addExerciseToActiveWorkout(exercise);
    this.displayAddExerciseDialog = false;
    this.messageService.add({
      severity: 'success',
      summary: 'Dodano ćwiczenie',
      detail: `"${exercise.name}" zostało dodane do treningu.`
    });
  }

  getTotalVolume(): number {
    if (!this.activeSession) return 0;
    let vol = 0;
    for (const item of this.activeSession.items) {
      for (const set of item.sets) {
        if (set.completed) {
          vol += (set.weight || 0) * (set.reps || 0);
        }
      }
    }
    return Math.round(vol);
  }

  getCompletedSetsCount(): number {
    if (!this.activeSession) return 0;
    let count = 0;
    for (const item of this.activeSession.items) {
      count += item.sets.filter(s => s.completed).length;
    }
    return count;
  }

  getTotalSetsCount(): number {
    if (!this.activeSession) return 0;
    let total = 0;
    for (const item of this.activeSession.items) {
      total += item.sets.length;
    }
    return total;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth']);
  }
}
