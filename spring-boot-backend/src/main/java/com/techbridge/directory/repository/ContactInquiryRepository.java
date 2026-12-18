package com.techbridge.directory.repository;

import com.techbridge.directory.model.ContactInquiryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactInquiryRepository extends JpaRepository<ContactInquiryEntity, String> {
}
