package com.example.spring.config;

import com.example.spring.model.Exercise;
import com.example.spring.repository.ExerciseRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final ExerciseRepository exerciseRepository;
    private final ObjectMapper objectMapper;

    @Override
    public void run(String... args) {
        try {
            ClassPathResource resource = new ClassPathResource("exercises.json");
            if (resource.exists()) {
                try (InputStream inputStream = resource.getInputStream()) {
                    List<Map<String, Object>> list = objectMapper.readValue(inputStream, new TypeReference<>() {});
                    for (Map<String, Object> item : list) {
                        String name = (String) item.get("name");
                        String nameEn = (String) item.get("nameEn");
                        String category = (String) item.get("category");
                        String muscleGroup = (String) item.get("muscleGroup");
                        String equipment = (String) item.get("equipment");
                        String gifUrl = (String) item.get("gifUrl");
                        String instructions = (String) item.get("instructions");

                        exerciseRepository.findByName(name).ifPresentOrElse(
                                existing -> {
                                    existing.setNameEn(nameEn);
                                    existing.setCategory(category);
                                    existing.setMuscleGroup(muscleGroup);
                                    existing.setEquipment(equipment);
                                    existing.setGifUrl(gifUrl);
                                    existing.setInstructions(instructions);
                                    exerciseRepository.save(existing);
                                },
                                () -> {
                                    Exercise newEx = Exercise.builder()
                                            .name(name)
                                            .nameEn(nameEn)
                                            .category(category)
                                            .muscleGroup(muscleGroup)
                                            .equipment(equipment)
                                            .gifUrl(gifUrl)
                                            .instructions(instructions)
                                            .build();
                                    exerciseRepository.save(newEx);
                                }
                        );
                    }
                    log.info("Zainicjalizowano/zaktualizowano {} cwiczen w bazie danych.", list.size());
                }
            }
        } catch (Exception e) {
            log.error("Blad podczas inicjalizacji bazy cwiczen: {}", e.getMessage(), e);
        }
    }
}
