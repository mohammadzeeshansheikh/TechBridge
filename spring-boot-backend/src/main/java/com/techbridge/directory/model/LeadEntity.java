package com.techbridge.directory.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "leads")
@Data
@NoArgsConstructor
public class LeadEntity {
    @Id
    private String id;

    @Column(nullable = false)
    private String source; // GET_MATCHED, PROJECT_POST, AI_CHATBOT

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "client_name", nullable = false)
    private String clientName;

    @Column(name = "consultant_id", nullable = false)
    private String consultantId;

    @Column(name = "consultant_name", nullable = false)
    private String consultantName;

    @Column(name = "project_title", nullable = false)
    private String projectTitle;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(name = "match_score", nullable = false)
    private int matchScore;

    @Column(name = "lead_fee_usd", nullable = false)
    private int leadFeeUsd;

    @Column(nullable = false)
    private boolean unlocked = false;

    @Column(nullable = false)
    private String status = "NEW";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
