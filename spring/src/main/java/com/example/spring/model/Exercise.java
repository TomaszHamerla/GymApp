package com.example.spring.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "exercises")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Exercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String name;

    @Column
    private String nameEn;

    @Column
    private String category;

    @Column
    private String muscleGroup;

    @Column
    private String equipment;

    @Column
    private String gifUrl;

    @Column(columnDefinition = "TEXT")
    private String instructions;
}
