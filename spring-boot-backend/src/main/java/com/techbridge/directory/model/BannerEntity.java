package com.techbridge.directory.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "banners")
@Data
@NoArgsConstructor
public class BannerEntity {
    @Id
    private String id;

    @Column(nullable = false)
    private String slot; // HOMEPAGE_MID or DIRECTORY_TOP

    @NotBlank
    private String title;

    private String subtitle = "";

    @NotBlank
    @Column(name = "cta_label")
    private String ctaLabel;

    @Column(name = "target_url")
    private String targetUrl = "/directory";

    @Column(nullable = false)
    private boolean active = true;
}
