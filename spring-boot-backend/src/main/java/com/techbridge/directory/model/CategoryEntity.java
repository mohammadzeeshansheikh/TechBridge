package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "categories")
@Data
@NoArgsConstructor
public class CategoryEntity {
    @Id
    private String id;

    @NotBlank(message = "Subcategory name is required")
    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "sub_subcategories_csv", columnDefinition = "TEXT", nullable = false)
    private String subSubcategoriesCsv;
}
