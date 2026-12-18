package com.techbridge.directory.repository;

import com.techbridge.directory.model.LeadEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeadRepository extends JpaRepository<LeadEntity, String> {
    List<LeadEntity> findByConsultantIdOrderByCreatedAtDesc(String consultantId);
    List<LeadEntity> findByClientIdOrderByCreatedAtDesc(String clientId);
}
