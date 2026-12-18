package com.techbridge.directory.repository;

import com.techbridge.directory.model.BannerEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BannerRepository extends JpaRepository<BannerEntity, String> {
    List<BannerEntity> findByActiveTrue();
}
