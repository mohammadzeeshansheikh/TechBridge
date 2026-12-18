package com.techbridge.directory.repository;

import com.techbridge.directory.model.BookingEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BookingRepository extends JpaRepository<BookingEntity, String> {
    List<BookingEntity> findByConsultantIdOrderByCreatedAtDesc(String consultantId);
    List<BookingEntity> findByClientIdOrderByCreatedAtDesc(String clientId);
    boolean existsByConsultantIdAndClientIdAndStatus(String consultantId, String clientId, String status);
}
