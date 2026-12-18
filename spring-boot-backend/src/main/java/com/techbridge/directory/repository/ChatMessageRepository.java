package com.techbridge.directory.repository;

import com.techbridge.directory.model.ChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, String> {
    List<ChatMessageEntity> findByConsultantIdAndClientIdOrderByCreatedAtAsc(String consultantId, String clientId);
    List<ChatMessageEntity> findByConsultantIdOrderByCreatedAtAsc(String consultantId);
}
