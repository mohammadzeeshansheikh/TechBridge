package com.techbridge.directory.repository;

import com.techbridge.directory.model.ConsultantEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ConsultantRepository extends JpaRepository<ConsultantEntity, String> {
    Optional<ConsultantEntity> findByUserId(String userId);
    List<ConsultantEntity> findTop30ByCreatedAtAfterOrderByCreatedAtDesc(LocalDateTime thirtyDaysAgo);
    List<ConsultantEntity> findByFeaturedAddonTrueOrTier(String tier);
}
