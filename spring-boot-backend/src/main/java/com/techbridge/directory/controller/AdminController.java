package com.techbridge.directory.controller;

import com.techbridge.directory.exception.GlobalExceptionHandler.BusinessRuleException;
import com.techbridge.directory.model.*;
import com.techbridge.directory.repository.*;
import com.techbridge.directory.service.BusinessRulesService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final ConsultantRepository consultantRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProjectRepository projectRepository;
    private final LeadRepository leadRepository;
    private final BookingRepository bookingRepository;
    private final BannerRepository bannerRepository;
    private final ContactInquiryRepository contactInquiryRepository;
    private final PasswordEncoder passwordEncoder;
    private final BusinessRulesService rules;

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("consultants", consultantRepository.findAll().stream().map(rules::enrichConsultant).toList());
        res.put("users", userRepository.findAll().stream()
                .filter(u -> !"ADMIN".equals(u.getRole()))
                .map(rules::toUserDto).toList());
        res.put("categories", categoryRepository.findAll().stream().map(rules::toCategoryDto).toList());
        res.put("projects", projectRepository.findAllByOrderByIsFeaturedDescCreatedAtDesc().stream().map(rules::toProjectDto).toList());
        res.put("leads", leadRepository.findAll());
        res.put("bookings", bookingRepository.findAll());
        res.put("banners", bannerRepository.findAll());
        res.put("inquiries", contactInquiryRepository.findAll());
        res.put("emailLogs", rules.getEmailLogs());
        return res;
    }

    // -----------------------------
    // Admin CRUD: Consultants
    // -----------------------------
    @PostMapping("/consultants")
    public ResponseEntity<Map<String, Object>> createConsultant(@RequestBody Map<String, Object> b) {
        String name = str(b.get("name"));
        String email = str(b.get("email")).toLowerCase();
        String headline = str(b.get("headline"));
        String githubUrl = str(b.get("githubUrl"));
        String linkedinUrl = str(b.get("linkedinUrl"));

        if (name.length() < 2) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Name is required.");
        if (!email.contains("@")) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Valid email is required.");
        if (headline.isEmpty()) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Headline is required.");
        if (!rules.isSafeHttpUrl(githubUrl)) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Invalid GitHub URL.");
        if (!rules.isSafeHttpUrl(linkedinUrl)) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Invalid LinkedIn URL.");
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "An account with this email already exists.");
        }

        String country = str(b.get("country")).isEmpty() ? "United States" : str(b.get("country"));
        String city = str(b.get("city")).isEmpty() ? "Remote" : str(b.get("city"));

        UserEntity user = new UserEntity();
        user.setId("usr_" + UUID.randomUUID().toString().substring(0, 8));
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setRole("CONSULTANT");
        user.setCountry(country);
        user.setCity(city);
        user.setCreatedAt(LocalDateTime.now());
        userRepository.save(user);

        int rate = parseInt(b.get("hourlyRateUsd"), 90);
        int completed = Math.max(0, parseInt(b.get("completedProjects"), 0));
        String tier = str(b.get("tier"));
        if (!BusinessRulesService.CONSULTANT_PLANS.containsKey(tier)) tier = "STANDARD";

        ConsultantEntity con = new ConsultantEntity();
        con.setId("con_" + UUID.randomUUID().toString().substring(0, 8));
        con.setUserId(user.getId());
        con.setName(name);
        con.setHeadline(headline);
        con.setBio(str(b.get("bio")).isEmpty() ? "Added by directory administrator." : str(b.get("bio")));
        con.setPrimaryCategory("Consultants");
        con.setSubcategory(str(b.get("subcategory")).isEmpty() ? "Java" : str(b.get("subcategory")));
        con.setSubSubcategory(str(b.get("subSubcategory")).isEmpty() ? "Spring Boot" : str(b.get("subSubcategory")));
        con.setSkillsCsv(rules.joinCsv(b.get("skills")));
        con.setProgrammingLanguagesCsv(str(b.get("programmingLanguages")).isEmpty() ? "Java" : rules.joinCsv(b.get("programmingLanguages")));
        con.setLanguagesSpokenCsv(str(b.get("languagesSpoken")).isEmpty() ? "English" : rules.joinCsv(b.get("languagesSpoken")));
        con.setLocation(city + ", " + country);
        con.setCountry(country);
        con.setWorkingHours(str(b.get("workingHours")).isEmpty() ? "09:00-18:00" : str(b.get("workingHours")));
        con.setTimezone(str(b.get("timezone")).isEmpty() ? "UTC" : str(b.get("timezone")));
        con.setHourlyRateUsd(rate);
        con.setBudgetBracket(rules.determineBudgetBracket(rate));
        con.setSession30FeeUsd(parseInt(b.get("session30FeeUsd"), (int) Math.round(rate * 0.55)));
        con.setSession60FeeUsd(parseInt(b.get("session60FeeUsd"), rate));
        con.setAvailability(str(b.get("availability")).isEmpty() ? "Available Now" : str(b.get("availability")));
        con.setGithubUrl(githubUrl);
        con.setLinkedinUrl(linkedinUrl);
        con.setTier(tier);
        con.setFeaturedAddon(Boolean.TRUE.equals(b.get("featuredAddon")));
        con.setCompletedProjects(completed);
        con.setPlanBillingCycle("MONTHLY");
        con.setPlanExpiresAt(LocalDateTime.now().plusDays(30));
        con.setCreatedAt(LocalDateTime.now());
        consultantRepository.save(con);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("consultant", rules.enrichConsultant(con)));
    }

    @PutMapping("/consultants/{id}")
    public Map<String, Object> updateConsultant(@PathVariable String id, @RequestBody Map<String, Object> b) {
        ConsultantEntity con = consultantRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found."));

        if (!str(b.get("name")).isEmpty()) con.setName(str(b.get("name")));
        if (!str(b.get("headline")).isEmpty()) con.setHeadline(str(b.get("headline")));
        if (b.containsKey("bio") && b.get("bio") != null) con.setBio(String.valueOf(b.get("bio")));
        if (!str(b.get("subcategory")).isEmpty()) con.setSubcategory(str(b.get("subcategory")));
        if (!str(b.get("subSubcategory")).isEmpty()) con.setSubSubcategory(str(b.get("subSubcategory")));
        if (!str(b.get("country")).isEmpty()) con.setCountry(str(b.get("country")));
        if (!str(b.get("location")).isEmpty()) con.setLocation(str(b.get("location")));
        if (!str(b.get("availability")).isEmpty()) con.setAvailability(str(b.get("availability")));
        if (b.get("hourlyRateUsd") != null) {
            int rate = parseInt(b.get("hourlyRateUsd"), con.getHourlyRateUsd());
            con.setHourlyRateUsd(rate);
            con.setBudgetBracket(rules.determineBudgetBracket(rate));
        }
        if (b.get("completedProjects") != null) {
            con.setCompletedProjects(Math.max(0, parseInt(b.get("completedProjects"), con.getCompletedProjects())));
        }
        if (!str(b.get("tier")).isEmpty() && BusinessRulesService.CONSULTANT_PLANS.containsKey(str(b.get("tier")))) {
            con.setTier(str(b.get("tier")));
        }
        if (b.get("featuredAddon") instanceof Boolean fa) {
            con.setFeaturedAddon(fa);
        }

        consultantRepository.save(con);
        return Map.of("consultant", rules.enrichConsultant(con));
    }

    @DeleteMapping("/consultants/{id}")
    public Map<String, String> deleteConsultant(@PathVariable String id) {
        if (!consultantRepository.existsById(id)) {
            throw new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found.");
        }
        consultantRepository.deleteById(id);
        return Map.of("deletedId", id);
    }

    // -----------------------------
    // Admin CRUD: Users / Clients
    // -----------------------------
    @PutMapping("/users/{id}")
    public Map<String, Object> updateUser(@PathVariable String id, @RequestBody Map<String, Object> b) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        if (!str(b.get("name")).isEmpty()) user.setName(str(b.get("name")));
        if (b.containsKey("companyName") && b.get("companyName") != null) user.setCompanyName(str(b.get("companyName")));
        if (!str(b.get("country")).isEmpty()) user.setCountry(str(b.get("country")));
        if (!str(b.get("clientPlan")).isEmpty() && BusinessRulesService.CLIENT_PLANS.containsKey(str(b.get("clientPlan")))) {
            user.setClientPlan(str(b.get("clientPlan")));
        }
        if (b.get("companyVerified") instanceof Boolean verified) {
            user.setCompanyVerified(verified);
        }
        userRepository.save(user);
        return Map.of("user", rules.toUserDto(user));
    }

    @DeleteMapping("/users/{id}")
    public Map<String, String> deleteUser(@PathVariable String id) {
        if (!userRepository.existsById(id)) {
            throw new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found.");
        }
        consultantRepository.findByUserId(id).ifPresent(consultantRepository::delete);
        userRepository.deleteById(id);
        return Map.of("deletedId", id);
    }

    // -----------------------------
    // Admin Step 3: Approve Completed Project
    // -----------------------------
    @PostMapping("/projects/{id}/approve")
    public Map<String, Object> approveProject(@PathVariable String id) {
        ProjectEntity prj = projectRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found."));
        if (!"CLIENT_CONFIRMED".equals(prj.getCompletionStatus())) {
            throw new BusinessRuleException(HttpStatus.CONFLICT, "INVALID_STATE",
                    "Project must be confirmed by the client before admin approval.");
        }
        prj.setCompletionStatus("ADMIN_APPROVED");
        projectRepository.save(prj);

        if (prj.getAssignedConsultantId() != null) {
            consultantRepository.findById(prj.getAssignedConsultantId()).ifPresent(con -> {
                con.setCompletedProjects(con.getCompletedProjects() + 1);
                consultantRepository.save(con);
            });
        }
        return Map.of("project", rules.toProjectDto(prj));
    }

    @DeleteMapping("/projects/{id}")
    public Map<String, String> deleteProject(@PathVariable String id) {
        if (!projectRepository.existsById(id)) {
            throw new BusinessRuleException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found.");
        }
        projectRepository.deleteById(id);
        return Map.of("deletedId", id);
    }

    // -----------------------------
    // Admin CRUD: Categories
    // -----------------------------
    @PostMapping("/categories")
    public ResponseEntity<Map<String, Object>> createCategory(@RequestBody Map<String, Object> b) {
        String name = str(b.get("name"));
        String subsCsv = rules.joinCsv(b.get("subSubcategories"));
        List<String> subs = rules.splitCsv(subsCsv);
        if (name.isEmpty() || subs.size() < 3) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Subcategory requires a name and at least 3 sub-subcategories.");
        }
        CategoryEntity cat = new CategoryEntity();
        cat.setId("cat_" + UUID.randomUUID().toString().substring(0, 6));
        cat.setName(name);
        cat.setSubSubcategoriesCsv(subsCsv);
        categoryRepository.save(cat);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("category", rules.toCategoryDto(cat)));
    }

    @DeleteMapping("/categories/{id}")
    public Map<String, String> deleteCategory(@PathVariable String id) {
        if (!categoryRepository.existsById(id)) {
            throw new BusinessRuleException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found.");
        }
        categoryRepository.deleteById(id);
        return Map.of("deletedId", id);
    }

    // -----------------------------
    // Admin CRUD: Banner Ads
    // -----------------------------
    @PostMapping("/banners")
    public ResponseEntity<Map<String, Object>> createBanner(@RequestBody Map<String, Object> b) {
        String title = str(b.get("title"));
        String ctaLabel = str(b.get("ctaLabel"));
        if (title.isEmpty() || ctaLabel.isEmpty()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Banner title and CTA label are required.");
        }
        BannerEntity banner = new BannerEntity();
        banner.setId("ban_" + UUID.randomUUID().toString().substring(0, 6));
        banner.setSlot(str(b.get("slot")).isEmpty() ? "HOMEPAGE_MID" : str(b.get("slot")));
        banner.setTitle(title);
        banner.setSubtitle(str(b.get("subtitle")));
        banner.setCtaLabel(ctaLabel);
        banner.setTargetUrl(str(b.get("targetUrl")).isEmpty() ? "/directory" : str(b.get("targetUrl")));
        banner.setActive(b.get("active") == null || Boolean.TRUE.equals(b.get("active")));
        bannerRepository.save(banner);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("banner", banner));
    }

    @PutMapping("/banners/{id}")
    public Map<String, Object> updateBanner(@PathVariable String id, @RequestBody Map<String, Object> b) {
        BannerEntity banner = bannerRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "BANNER_NOT_FOUND", "Banner not found."));
        if (!str(b.get("title")).isEmpty()) banner.setTitle(str(b.get("title")));
        if (b.containsKey("subtitle") && b.get("subtitle") != null) banner.setSubtitle(str(b.get("subtitle")));
        if (b.get("active") instanceof Boolean active) banner.setActive(active);
        bannerRepository.save(banner);
        return Map.of("banner", banner);
    }

    @DeleteMapping("/banners/{id}")
    public Map<String, String> deleteBanner(@PathVariable String id) {
        if (!bannerRepository.existsById(id)) {
            throw new BusinessRuleException(HttpStatus.NOT_FOUND, "BANNER_NOT_FOUND", "Banner not found.");
        }
        bannerRepository.deleteById(id);
        return Map.of("deletedId", id);
    }

    // -----------------------------
    // Admin Renewal Reminders (7-day & 1-day) & Auto-Downgrades
    // -----------------------------
    @PostMapping("/renewals/run")
    public Map<String, Object> runRenewals() {
        LocalDateTime now = LocalDateTime.now();
        int sentCount = 0;
        List<String> downgraded = new ArrayList<>();

        for (ConsultantEntity c : consultantRepository.findAll()) {
            if ("STANDARD".equals(c.getTier()) || c.getPlanExpiresAt() == null) continue;
            long hoursLeft = Duration.between(now, c.getPlanExpiresAt()).toHours();
            UserEntity u = userRepository.findById(c.getUserId()).orElse(null);
            String recipient = u != null ? u.getEmail() : c.getName();
            String label = BusinessRulesService.CONSULTANT_PLANS.getOrDefault(c.getTier(),
                    BusinessRulesService.CONSULTANT_PLANS.get("STANDARD")).label();

            if (hoursLeft <= 0) {
                c.setTier("STANDARD");
                c.setFeaturedAddon(false);
                consultantRepository.save(c);
                downgraded.add(c.getName() + " -> Standard Member (data preserved)");
            } else if (hoursLeft <= 25) {
                rules.addEmailLog(recipient, "1_DAY_RENEWAL_REMINDER",
                        "Action required: Your " + label + " plan renews in 1 day",
                        "Hi " + c.getName() + ", renew within 24 hours to retain " + label + " access.");
                sentCount++;
            } else if (hoursLeft <= 169) {
                rules.addEmailLog(recipient, "7_DAY_RENEWAL_REMINDER",
                        "Reminder: Your " + label + " plan ends in 7 days",
                        "Hi " + c.getName() + ", your billing cycle ends soon. Renew anytime from your Consultant Dashboard.");
                sentCount++;
            }
        }

        for (UserEntity u : userRepository.findByRole("CLIENT")) {
            if (u.getClientPlan() == null || "CLIENT_FREE".equals(u.getClientPlan()) || u.getPlanExpiresAt() == null) continue;
            long hoursLeft = Duration.between(now, u.getPlanExpiresAt()).toHours();
            String label = BusinessRulesService.CLIENT_PLANS.getOrDefault(u.getClientPlan(),
                    BusinessRulesService.CLIENT_PLANS.get("CLIENT_FREE")).label();

            if (hoursLeft <= 0) {
                u.setClientPlan("CLIENT_FREE");
                userRepository.save(u);
                downgraded.add(u.getName() + " -> Client Free (data preserved)");
            } else if (hoursLeft <= 25) {
                rules.addEmailLog(u.getEmail(), "1_DAY_RENEWAL_REMINDER",
                        "1 day remaining on your " + label + " subscription",
                        "Hi " + u.getName() + ", renew to retain direct chat and elevated project post limits.");
                sentCount++;
            } else if (hoursLeft <= 169) {
                rules.addEmailLog(u.getEmail(), "7_DAY_RENEWAL_REMINDER",
                        "7-day notice: " + label + " renewal",
                        "Hi " + u.getName() + ", your paid client plan renews in 7 days.");
                sentCount++;
            }
        }

        return Map.of(
                "remindersSent", sentCount,
                "downgraded", downgraded,
                "emailLogs", rules.getEmailLogs()
        );
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private int parseInt(Object o, int fallback) {
        if (o == null) return fallback;
        try {
            return Integer.parseInt(String.valueOf(o));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}
