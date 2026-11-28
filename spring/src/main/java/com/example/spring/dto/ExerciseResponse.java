package com.example.spring.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ExerciseResponse {
    private Long id;
    private String name;
    private String nameEn;
    private String category;
    private String muscleGroup;
    private String equipment;
    private String gifUrl;
    private String instructions;
}
