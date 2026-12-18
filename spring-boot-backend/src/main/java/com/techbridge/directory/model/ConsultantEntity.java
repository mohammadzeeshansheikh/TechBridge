package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "consultants")
@Data
@NoArgsConstructor
public class ConsultantEntity {
    @Id
    private String id;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @NotBlank(message = "Consultant name is required")
    private String name;

    @NotBlank(message = "Headline is required")
    @Size(min = 8, message = "Headline must be at least 8 characters")
    private String headline;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "avatar_url")
    private String avatarUrl = "";

    @Column(name = "primary_category", nullable = false)
    private String primaryCategory = "Consultants";

    @NotBlank
    private String subcategory;

    @Column(name = "sub_subcategory")
    @NotBlank
    private String subSubcategory;

    @Column(name = "skills_csv", columnDefinition = "TEXT")
    private String skillsCsv = "";

    @Column(name = "programming_languages_csv")
    private String programmingLanguagesCsv = "";

    @Column(name = "languages_spoken_csv")
    private String languagesSpokenCsv = "English";

    @NotBlank
    private String location;

    @NotBlank
    private String country;

    @Column(name = "working_hours")
    private String workingHours = "09:00-18:00";

    private String timezone = "UTC";

    @Column(name = "hourly_rate_usd", nullable = false)
    @Min(5)
    @Max(2000)
    private Integer hourlyRateUsd;

    @Column(name = "budget_bracket", nullable = false)
    private String budgetBracket = "50_100";

    @Column(name = "session_30_fee_usd", nullable = false)
    @Min(5)
    private Integer session30FeeUsd;

    @Column(name = "session_60_fee_usd", nullable = false)
    @Min(10)
    private Integer session60FeeUsd;

    @Column(nullable = false)
    private String availability = "Available Now";

    @Column(name = "github_url")
    private String githubUrl = "";

    @Column(name = "linkedin_url")
    private String linkedinUrl = "";

    @Column(nullable = false)
    private String tier = "STANDARD"; // STANDARD, VERIFIED, PREMIUM, EXCLUSIVE

    @Column(name = "featured_addon", nullable = false)
    private boolean featuredAddon = false;

    @Column(name = "completed_projects", nullable = false)
    private int completedProjects = 0;

    @Column(name = "plan_billing_cycle")
    private String planBillingCycle = "MONTHLY";

    @Column(name = "plan_expires_at")
    private LocalDateTime planExpiresAt = LocalDateTime.now().plusDays(365);

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
