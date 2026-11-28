import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { MessageService } from 'primeng/api';

import { AuthService, ExerciseService, WorkoutService } from '../../services';
import { ActiveWorkoutSession, ExerciseResponse } from '../../models';
import { ExerciseGifComponent } from '../../components/exercise-gif/exercise-gif.component';

interface CategoryOption {
  label: string;
  value: string;
  icon?: string;
}

@Component({
  selector: 'app-exercises',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CardModule,
    InputTextModule,
    DropdownModule,
    DialogModule,
    TagModule,
    ProgressSpinnerModule,
    ToastModule,
    ToolbarModule,
    ExerciseGifComponent
  ],
  providers: [MessageService],
  templateUrl: './exercises.component.html',
  styleUrl: './exercises.component.scss'
})
export class ExercisesComponent implements OnInit {
  exercises: ExerciseResponse[] = [];
  filteredExercises: ExerciseResponse[] = [];
  loading = true;

  searchQuery = '';
  selectedCategory = 'Wszystkie';
  selectedEquipment = 'Wszystkie';

  categories: CategoryOption[] = [
    { label: 'Wszystkie partie', value: 'Wszystkie' },
    { label: 'Klatka piersiowa', value: 'Klatka piersiowa' },
    { label: 'Plecy', value: 'Plecy' },
    { label: 'Nogi', value: 'Nogi' },
    { label: 'Barki', value: 'Barki' },
    { label: 'Biceps', value: 'Biceps' },
    { label: 'Triceps', value: 'Triceps' },
    { label: 'Brzuch / Core', value: 'Brzuch / Core' }
  ];

  equipmentOptions: CategoryOption[] = [
    { label: 'Dowolny sprzęt', value: 'Wszystkie' },
    { label: 'Sztanga', value: 'Sztanga' },
    { label: 'Hantle', value: 'Hantle' },
    { label: 'Wyciąg', value: 'Wyciąg' },
    { label: 'Masa ciała', value: 'Masa ciała' },
    { label: 'Maszyna', value: 'Maszyna' }
  ];

  selectedExerciseForModal: ExerciseResponse | null = null;
  displayDetailsModal = false;

  activeWorkout: ActiveWorkoutSession | null = null;

  constructor(
    private exerciseService: ExerciseService,
    private workoutService: WorkoutService,
    private authService: AuthService,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.workoutService.activeWorkout$.subscribe(w => {
      this.activeWorkout = w;
    });

    this.loadExercises();
  }

  loadExercises(): void {
    this.loading = true;
    this.exerciseService.getAllExercises().subscribe({
      next: (data) => {
        this.exercises = data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Błąd',
          detail: 'Nie udało się pobrać listy ćwiczeń.'
        });
      }
    });
  }

  applyFilter(): void {
    const q = this.searchQuery.trim().toLowerCase();

    this.filteredExercises = this.exercises.filter(ex => {
      // Category filter
      const matchCategory =
        this.selectedCategory === 'Wszystkie' ||
        (ex.category && ex.category.toLowerCase().includes(this.selectedCategory.toLowerCase())) ||
        (ex.muscleGroup && ex.muscleGroup.toLowerCase().includes(this.selectedCategory.toLowerCase()));

      // Equipment filter
      const matchEquipment =
        this.selectedEquipment === 'Wszystkie' ||
        (ex.equipment && ex.equipment.toLowerCase() === this.selectedEquipment.toLowerCase());

      // Search query
      const matchSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        (ex.nameEn && ex.nameEn.toLowerCase().includes(q)) ||
        (ex.category && ex.category.toLowerCase().includes(q)) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q));

      return matchCategory && matchEquipment && matchSearch;
    });
  }

  onCategorySelect(catValue: string): void {
    this.selectedCategory = catValue;
    this.applyFilter();
  }

  openDetails(exercise: ExerciseResponse): void {
    this.selectedExerciseForModal = exercise;
    this.displayDetailsModal = true;
  }

  closeDetails(): void {
    this.displayDetailsModal = false;
    this.selectedExerciseForModal = null;
  }

  startWorkoutWithExercise(exercise: ExerciseResponse): void {
    if (this.activeWorkout) {
      this.workoutService.addExerciseToActiveWorkout(exercise);
      this.messageService.add({
        severity: 'success',
        summary: 'Dodano do treningu',
        detail: `Ćwiczenie "${exercise.name}" zostało dodane do trwającego treningu.`
      });
      setTimeout(() => {
        this.router.navigate(['/workout']);
      }, 500);
    } else {
      this.workoutService.startWorkout(`Trening - ${exercise.name}`, [exercise]);
      this.messageService.add({
        severity: 'success',
        summary: 'Rozpoczęto trening',
        detail: `Rozpoczęto nowy trening z ćwiczeniem "${exercise.name}".`
      });
      setTimeout(() => {
        this.router.navigate(['/workout']);
      }, 500);
    }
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

  onImageError(event: Event, exercise: ExerciseResponse): void {
    const target = event.target as HTMLImageElement | null;
    if (target) {
      target.src = exercise.gifUrl || 'assets/exercises/exercise_1.gif';
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth']);
  }
}
