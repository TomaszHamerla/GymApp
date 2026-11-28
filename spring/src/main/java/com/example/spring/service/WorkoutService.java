package com.example.spring.service;

import com.example.spring.dto.ExerciseResponse;
import com.example.spring.dto.WorkoutRequest;
import com.example.spring.dto.WorkoutResponse;
import com.example.spring.model.Exercise;
import com.example.spring.model.User;
import com.example.spring.model.Workout;
import com.example.spring.repository.ExerciseRepository;
import com.example.spring.repository.UserRepository;
import com.example.spring.repository.WorkoutRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkoutService {

    private final WorkoutRepository workoutRepository;
    private final ExerciseRepository exerciseRepository;
    private final UserRepository userRepository;

    public WorkoutResponse addWorkout(WorkoutRequest request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono użytkownika"));

        Exercise exercise = exerciseRepository.findById(request.getExerciseId())
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono wybranego ćwiczenia"));

        Workout workout = Workout.builder()
                .user(user)
                .exercise(exercise)
                .sets(request.getSets())
                .reps(request.getReps())
                .weight(request.getWeight())
                .build();

        workoutRepository.save(workout);

        return mapToResponse(workout);
    }

    public List<WorkoutResponse> addWorkouts(List<WorkoutRequest> requests) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono użytkownika"));

        List<Workout> workoutsToSave = new ArrayList<>();
        for (WorkoutRequest request : requests) {
            Exercise exercise = exerciseRepository.findById(request.getExerciseId())
                    .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono ćwiczenia o ID: " + request.getExerciseId()));
            Workout workout = Workout.builder()
                    .user(user)
                    .exercise(exercise)
                    .sets(request.getSets())
                    .reps(request.getReps())
                    .weight(request.getWeight())
                    .build();
            workoutsToSave.add(workout);
        }

        return workoutRepository.saveAll(workoutsToSave).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<WorkoutResponse> getUserWorkouts() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono użytkownika"));

        return workoutRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public Optional<WorkoutResponse> getLatestWorkout() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono użytkownika"));

        return workoutRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .map(this::mapToResponse);
    }

    public void deleteWorkout(Long id) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono użytkownika"));

        Workout workout = workoutRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Nie odnaleziono wpisu treningowego"));

        if (!workout.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Brak uprawnień do usunięcia tego treningu");
        }

        workoutRepository.delete(workout);
    }

    private WorkoutResponse mapToResponse(Workout workout) {
        Exercise ex = workout.getExercise();
        return WorkoutResponse.builder()
                .id(workout.getId())
                .exercise(ExerciseResponse.builder()
                        .id(ex.getId())
                        .name(ex.getName())
                        .nameEn(ex.getNameEn())
                        .category(ex.getCategory())
                        .muscleGroup(ex.getMuscleGroup())
                        .equipment(ex.getEquipment())
                        .gifUrl(ex.getGifUrl())
                        .instructions(ex.getInstructions())
                        .build())
                .sets(workout.getSets())
                .reps(workout.getReps())
                .weight(workout.getWeight())
                .createdAt(workout.getCreatedAt())
                .build();
    }
}
