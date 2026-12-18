package com.techbridge.directory.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Data
@NoArgsConstructor
public class BookingEntity {
    @Id
    private String id;

    @Column(name = "consultant_id", nullable = false)
    private String consultantId;

    @Column(name = "consultant_name", nullable = false)
    private String consultantName;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "client_name", nullable = false)
    private String clientName;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "scheduled_for", nullable = false)
    private String scheduledFor;

    @Column(nullable = false)
    private String topic;

    @Column(name = "amount_usd", nullable = false)
    private int amountUsd;

    @Column(nullable = false)
    private String currency; // INR or USD

    @Column(name = "charged_amount", nullable = false)
    private int chargedAmount;

    @Column(nullable = false)
    private String gateway; // RAZORPAY or STRIPE

    @Column(name = "payment_ref", nullable = false)
    private String paymentRef;

    @Column(nullable = false)
    private String status = "CONFIRMED"; // CONFIRMED or COMPLETED

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
