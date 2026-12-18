package com.techbridge.directory.repository;

import com.techbridge.directory.model.ReviewEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<ReviewEntity, String> {
    List<ReviewEntity> findByConsultantIdOrderByCreatedAtDesc(String consultantId);
}
