package com.techbridge.directory.repository;

import com.techbridge.directory.model.ProjectEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProjectRepository extends JpaRepository<ProjectEntity, String> {
    List<ProjectEntity> findAllByOrderByIsFeaturedDescCreatedAtDesc();
    long countByClientIdAndCompletionStatusNot(String clientId, String completionStatus);
    boolean existsByAssignedConsultantIdAndClientIdAndCompletionStatus(String consultantId, String clientId, String completionStatus);
}
