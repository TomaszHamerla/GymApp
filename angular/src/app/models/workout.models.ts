import { ExerciseResponse } from './exercise.models';

export interface WorkoutRequest {
  exerciseId: number;
  sets: number;
  reps: number;
  weight: number;
}

export interface WorkoutResponse {
  id: number;
  exercise: ExerciseResponse;
  sets: number;
  reps: number;
  weight: number;
  createdAt: string;
}

export interface WorkoutSet {
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface WorkoutExerciseItem {
  exercise: ExerciseResponse;
  sets: WorkoutSet[];
}

export interface ActiveWorkoutSession {
  name: string;
  planId?: string;
  startTime: number;
  items: WorkoutExerciseItem[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  tagline: string;
  description: string;
  level: string;
  badgeColor: string;
  estimatedMinutes: number;
  exerciseNames: string[];
}
