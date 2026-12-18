package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
public class UserEntity {
    @Id
    private String id;

    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 120)
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String role; // ADMIN, CONSULTANT, CLIENT

    @NotBlank(message = "Country is required")
    private String country;

    private String city = "Remote";

    @Column(name = "company_name")
    private String companyName;

    @Column(name = "client_plan")
    private String clientPlan; // CLIENT_FREE, CLIENT_VERIFIED, CLIENT_BUSINESS, CLIENT_ENTERPRISE

    @Column(name = "company_verified", nullable = false)
    private boolean companyVerified = false;

    @Column(name = "plan_billing_cycle")
    private String planBillingCycle = "MONTHLY";

    @Column(name = "plan_expires_at")
    private LocalDateTime planExpiresAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
