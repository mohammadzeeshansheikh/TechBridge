package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "projects")
@Data
@NoArgsConstructor
public class ProjectEntity {
    @Id
    private String id;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "client_name", nullable = false)
    private String clientName;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "client_plan", nullable = false)
    private String clientPlan;

    @NotBlank
    @Size(min = 6)
    private String title;

    @NotBlank
    @Size(min = 15)
    @Column(columnDefinition = "TEXT")
    private String description;

    @NotBlank
    private String subcategory;

    @Column(name = "sub_subcategory")
    private String subSubcategory;

    @Column(name = "required_skills_csv")
    private String requiredSkillsCsv = "";

    @Column(name = "budget_bracket", nullable = false)
    private String budgetBracket;

    @Column(name = "preferred_language")
    private String preferredLanguage = "English";

    @Column(name = "preferred_location")
    private String preferredLocation = "Remote";

    @Column(name = "is_featured", nullable = false)
    private boolean isFeatured = false;

    @Column(name = "payment_gateway")
    private String paymentGateway;

    @Column(name = "payment_ref")
    private String paymentRef;

    @Column(name = "assigned_consultant_id")
    private String assignedConsultantId;

    @Column(name = "assigned_consultant_name")
    private String assignedConsultantName;

    @Column(name = "completion_status", nullable = false)
    private String completionStatus = "OPEN";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt = LocalDateTime.now().plusDays(30);
}
