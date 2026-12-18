package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "reviews")
@Data
@NoArgsConstructor
public class ReviewEntity {
    @Id
    private String id;

    @Column(name = "consultant_id", nullable = false)
    private String consultantId;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "client_name", nullable = false)
    private String clientName;

    @Min(1)
    @Max(5)
    private int rating;

    @NotBlank
    @Size(min = 10)
    @Column(columnDefinition = "TEXT")
    private String comment;

    @Column(name = "verified_via", nullable = false)
    private String verifiedVia; // BOOKING or PROJECT

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
