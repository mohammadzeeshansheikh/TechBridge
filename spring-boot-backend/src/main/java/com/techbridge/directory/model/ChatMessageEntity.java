package com.techbridge.directory.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_messages")
@Data
@NoArgsConstructor
public class ChatMessageEntity {
    @Id
    private String id;

    @Column(name = "consultant_id", nullable = false)
    private String consultantId;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "sender_role", nullable = false)
    private String senderRole;

    @Column(name = "sender_name", nullable = false)
    private String senderName;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String text;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
