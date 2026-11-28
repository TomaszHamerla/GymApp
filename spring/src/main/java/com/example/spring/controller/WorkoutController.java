package com.example.spring.controller;

import com.example.spring.dto.WorkoutRequest;
import com.example.spring.dto.WorkoutResponse;
import com.example.spring.service.WorkoutService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workouts")
@RequiredArgsConstructor
@Tag(name = "Treningi", description = "Operacje dodawania i przeglądania historii treningów zalogowanego użytkownika.")
@SecurityRequirement(name = "bearerAuth")
public class WorkoutController {

    private final WorkoutService workoutService;

    @PostMapping
    @Operation(
            summary = "Dodanie nowego wpisu treningowego",
            description = "Zapisuje nowy wpis treningowy przypisany do aktualnie zalogowanego użytkownika (rozpoznawanego na podstawie tokenu JWT). Wymaga przekazania identyfikatora ćwiczenia, liczby serii, liczby powtórzeń oraz podniesionego ciężaru w kilogramach. Data i czas wykonania treningu rejestrowane są automatycznie na moment wywołania."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Trening został pomyślnie zapisany w bazie danych."),
            @ApiResponse(responseCode = "400", description = "Nieprawidłowe dane treningowe (np. ujemny ciężar, brakujące ID ćwiczenia)."),
            @ApiResponse(responseCode = "401", description = "Brak autoryzacji – użytkownik nie jest zalogowany lub token JWT jest niepoprawny.")
    })
    public ResponseEntity<WorkoutResponse> addWorkout(@RequestBody WorkoutRequest request) {
        return ResponseEntity.ok(workoutService.addWorkout(request));
    }

    @PostMapping("/batch")
    @Operation(
            summary = "Zapis całej sesji treningowej (wiele ćwiczeń)",
            description = "Zapisuje listę serii/ćwiczeń z zakończonej sesji treningowej."
    )
    public ResponseEntity<List<WorkoutResponse>> addWorkoutsBatch(@RequestBody List<WorkoutRequest> requests) {
        return ResponseEntity.ok(workoutService.addWorkouts(requests));
    }

    @GetMapping
    @Operation(
            summary = "Pobranie pełnej historii treningów użytkownika",
            description = "Zwraca wszystkie wykonane treningi zalogowanego użytkownika posortowane malejąco według daty."
    )
    public ResponseEntity<List<WorkoutResponse>> getAllWorkouts() {
        return ResponseEntity.ok(workoutService.getUserWorkouts());
    }

    @GetMapping("/latest")
    @Operation(
            summary = "Pobranie ostatniego wykonanego treningu",
            description = "Zwraca szczegóły ostatnio zarejestrowanego treningu dla aktualnie uwierzytelnionego użytkownika na podstawie daty wpisu. Jeśli brak, zwraca 204 No Content."
    )
    public ResponseEntity<WorkoutResponse> getLatestWorkout() {
        return workoutService.getLatestWorkout()
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Usunięcie wpisu treningowego",
            description = "Usuwa pojedynczy wpis treningowy o podanym identyfikatorze."
    )
    public ResponseEntity<Void> deleteWorkout(@PathVariable Long id) {
        workoutService.deleteWorkout(id);
        return ResponseEntity.noContent().build();
    }
}
